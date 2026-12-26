import { Router } from 'express';
import { store } from '../store';
import { Pledge, PledgeStatus } from '../types';
import { authenticateToken, requireRole, optionalToken, AuthenticatedRequest } from '../auth';

const router = Router();

// GET /api/pledges - List pledges for authenticated user's organization, or empty for guests
router.get('/', optionalToken, (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    return res.json({ success: true, count: 0, pledges: [] });
  }

  const { role, organizationId } = req.user;

  let list = store.pledges.map(p => {
    const proj = store.projects.find(pr => pr.id === p.projectId);
    const corp = store.organizations.find(o => o.id === p.corporateId);
    const ngo = proj ? store.organizations.find(o => o.id === proj.ngoId) : undefined;

    return {
      ...p,
      projectTitle: proj ? proj.title : p.projectTitle || 'Project Initiative',
      projectCategory: proj?.categoryId,
      projectState: proj?.state,
      corporateName: corp ? corp.name : p.corporateName || 'Corporate Donor',
      corporateCity: corp?.city,
      ngoName: ngo ? ngo.name : p.ngoName || 'NGO Partner',
      ngoId: proj?.ngoId,
      ngoVerificationStatus: ngo?.verificationStatus
    };
  });

  if (role === 'corporate') {
    list = list.filter(p => p.corporateId === organizationId);
  } else if (role === 'ngo') {
    list = list.filter(p => p.ngoId === organizationId);
  }
  // Admin sees all

  // Sort by newest
  list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  res.json({ success: true, count: list.length, pledges: list });
});

// POST /api/pledges - Corporate pledges funds to a project
router.post('/', authenticateToken, requireRole('corporate', 'admin'), (req: AuthenticatedRequest, res) => {
  try {
    const { projectId, amount, corporateNotes, csrCycle, agreementReference } = req.body;

    const parsedAmount = Number(amount);
    if (!projectId || !Number.isFinite(parsedAmount) || parsedAmount < 100000) {
      return res.status(400).json({ success: false, error: 'Minimum CSR pledge amount is ₹1,00,000 (₹1 Lakh).' });
    }
    if (parsedAmount > 100000000) {
      return res.status(400).json({ success: false, error: 'Maximum CSR pledge amount is ₹10,00,00,000 (₹10 Crore).' });
    }

    const project = store.projects.find(p => p.id === projectId);
    if (!project) {
      return res.status(404).json({ success: false, error: 'Target project not found' });
    }

    if (project.status !== 'active') {
      return res.status(400).json({ success: false, error: `Cannot pledge to a project with status: ${project.status}` });
    }

    const corpOrgId = req.user?.organizationId;
    if (!corpOrgId) {
      return res.status(400).json({ success: false, error: 'User does not belong to a corporate organization' });
    }

    const corp = store.organizations.find(o => o.id === corpOrgId);
    const ngo = store.organizations.find(o => o.id === project.ngoId);

    const newPledge: Pledge = {
      id: `pld-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      projectId: project.id,
      corporateId: corpOrgId,
      pledgedByUserId: req.user!.userId,
      amount: Number(amount),
      currency: 'INR',
      status: 'pledged',
      corporateNotes: corporateNotes || '',
      csrCycle: csrCycle || 'FY 2025-26',
      agreementReference: agreementReference || `CSR/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      projectTitle: project.title,
      corporateName: corp ? corp.name : 'Corporate Partner',
      ngoName: ngo ? ngo.name : 'NGO Partner',
      ngoId: project.ngoId
    };

    store.pledges.unshift(newPledge);

    res.status(201).json({
      success: true,
      message: 'CSR fund pledge submitted successfully to the NGO!',
      pledge: newPledge
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to create pledge' });
  }
});

// PATCH /api/pledges/:id/status - NGO accepts/rejects, Corporate disburses
router.patch('/:id/status', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { status, ngoNotes } = req.body;

  const pledge = store.pledges.find(p => p.id === id);
  if (!pledge) {
    return res.status(404).json({ success: false, error: 'Pledge not found' });
  }

  const project = store.projects.find(p => p.id === pledge.projectId);
  const userOrgId = req.user?.organizationId;
  const userRole = req.user?.role;

  const isNgoOwner = project && userOrgId === project.ngoId;
  const isCorpDonor = userOrgId === pledge.corporateId;
  const isAdmin = userRole === 'admin';

  if (!isNgoOwner && !isCorpDonor && !isAdmin) {
    return res.status(403).json({ success: false, error: 'Unauthorized to update this pledge' });
  }

  const allowedTransitions: Record<string, string[]> = {
    pledged: ['accepted', 'rejected'],
    accepted: ['disbursed', 'rejected'],
    disbursed: ['completed'],
    rejected: ['pledged'], // Reopen if negotiated
    completed: []
  };

  if (!allowedTransitions[pledge.status]?.includes(status) && !isAdmin) {
    return res.status(400).json({ 
      success: false, 
      error: `Invalid status transition from ${pledge.status} to ${status}` 
    });
  }

  // Role permissions on actions
  if ((status === 'accepted' || status === 'rejected') && !isNgoOwner && !isAdmin) {
    return res.status(403).json({ success: false, error: 'Only the recipient NGO or Admin can accept/reject pledges' });
  }

  const oldStatus = pledge.status;
  pledge.status = status as PledgeStatus;
  if (ngoNotes) pledge.ngoNotes = ngoNotes;
  if (status === 'disbursed' && !pledge.disbursedAt) {
    pledge.disbursedAt = new Date().toISOString();
  }
  pledge.updatedAt = new Date().toISOString();

  // Recalculate project raisedAmount across valid pledges and direct payments
  if (project) {
    store.recalculateProjectRaised(project.id);
  }

  res.json({
    success: true,
    message: `Pledge status updated from ${oldStatus} to ${status}`,
    pledge,
    projectRaisedAmount: project?.raisedAmount
  });
});

export default router;
