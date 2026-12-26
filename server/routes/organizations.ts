import { Router } from 'express';
import { store } from '../store';
import { DocumentRecord, DocumentType } from '../types';
import { authenticateToken, AuthenticatedRequest } from '../auth';

const router = Router();

// GET /api/organizations
router.get('/', (req, res) => {
  const { type, verificationStatus, state } = req.query;

  let list = [...store.organizations];

  if (type) {
    list = list.filter(o => o.type === type);
  }
  if (verificationStatus) {
    list = list.filter(o => o.verificationStatus === verificationStatus);
  }
  if (state) {
    list = list.filter(o => o.state.toLowerCase() === String(state).toLowerCase());
  }

  res.json({ success: true, count: list.length, organizations: list });
});

// GET /api/organizations/:id
router.get('/:id', (req, res) => {
  const org = store.organizations.find(o => o.id === req.params.id);
  if (!org) {
    return res.status(404).json({ success: false, error: 'Organization not found' });
  }

  const docs = store.documents.filter(d => d.organizationId === org.id);
  const projects = store.projects.filter(p => p.ngoId === org.id);

  res.json({
    success: true,
    organization: org,
    documents: docs,
    projectsCount: projects.length,
    projects: projects.map(p => ({ id: p.id, title: p.title, status: p.status, targetBudget: p.targetBudget, raisedAmount: p.raisedAmount }))
  });
});

// PUT /api/organizations/:id (Org owner or admin)
router.put('/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const org = store.organizations.find(o => o.id === id);

  if (!org) {
    return res.status(404).json({ success: false, error: 'Organization not found' });
  }

  if (req.user?.role !== 'admin' && req.user?.organizationId !== id) {
    return res.status(403).json({ success: false, error: 'Unauthorized to edit this organization profile' });
  }

  const {
    name,
    registrationNumber,
    darpanId,
    csr1Number,
    panNumber,
    section80gNumber,
    section12aNumber,
    website,
    logoUrl,
    address,
    city,
    state,
    pincode,
    contactEmail,
    contactPhone,
    annualCsrBudget
  } = req.body;

  if (name) org.name = name;
  if (registrationNumber !== undefined) org.registrationNumber = registrationNumber;
  if (darpanId !== undefined) org.darpanId = darpanId;
  if (csr1Number !== undefined) org.csr1Number = csr1Number;
  if (panNumber !== undefined) org.panNumber = panNumber;
  if (section80gNumber !== undefined) org.section80gNumber = section80gNumber;
  if (section12aNumber !== undefined) org.section12aNumber = section12aNumber;
  if (website !== undefined) org.website = website;
  if (logoUrl !== undefined) org.logoUrl = logoUrl;
  if (address !== undefined) org.address = address;
  if (city !== undefined) org.city = city;
  if (state) org.state = state;
  if (pincode !== undefined) org.pincode = pincode;
  if (contactEmail) org.contactEmail = contactEmail;
  if (contactPhone !== undefined) org.contactPhone = contactPhone;
  if (annualCsrBudget !== undefined) org.annualCsrBudget = Number(annualCsrBudget);

  org.updatedAt = new Date().toISOString();

  res.json({ success: true, message: 'Organization profile updated', organization: org });
});

// GET /api/organizations/:id/documents
router.get('/:id/documents', (req, res) => {
  const docs = store.documents.filter(d => d.organizationId === req.params.id);
  res.json({ success: true, documents: docs });
});

// POST /api/organizations/:id/documents - Upload verification / compliance document
router.post('/:id/documents', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const org = store.organizations.find(o => o.id === id);

  if (!org) {
    return res.status(404).json({ success: false, error: 'Organization not found' });
  }

  if (req.user?.role !== 'admin' && req.user?.organizationId !== id) {
    return res.status(403).json({ success: false, error: 'Unauthorized to upload documents for this organization' });
  }

  const { documentType, fileName, fileUrl, fileSizeBytes } = req.body;

  if (!documentType || !fileName || !fileUrl) {
    return res.status(400).json({ success: false, error: 'documentType, fileName, and fileUrl are required' });
  }

  const newDoc: DocumentRecord = {
    id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    organizationId: id,
    documentType: documentType as DocumentType,
    fileName,
    fileUrl,
    fileSizeBytes: fileSizeBytes ? Number(fileSizeBytes) : 250000,
    verificationStatus: 'pending',
    uploadedByUserId: req.user?.userId,
    createdAt: new Date().toISOString()
  };

  store.documents.push(newDoc);

  // If NGO was rejected, switch status back to pending for re-review
  if (org.verificationStatus === 'rejected') {
    org.verificationStatus = 'pending';
    org.rejectionReason = undefined;
    org.updatedAt = new Date().toISOString();
  }

  res.status(201).json({ success: true, message: 'Document uploaded successfully', document: newDoc });
});

export default router;
