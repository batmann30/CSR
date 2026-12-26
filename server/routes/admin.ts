import { Router } from 'express';
import { store, SCHEDULE_VII_CATEGORIES } from '../store';
import { authenticateToken, requireRole, AuthenticatedRequest } from '../auth';
import { AdminSubRole, User } from '../types';

const router = Router();

// All admin routes require 'admin' role
router.use(authenticateToken, requireRole('admin'));

// GET /api/admin/stats - Platform-wide statistics
router.get('/stats', (req, res) => {
  const totalPledged = store.pledges.reduce((sum, p) => sum + p.amount, 0);
  const totalDisbursed = store.pledges
    .filter(p => p.status === 'disbursed' || p.status === 'completed')
    .reduce((sum, p) => sum + p.amount, 0);

  const verifiedNgos = store.organizations.filter(o => o.type === 'ngo' && o.verificationStatus === 'verified').length;
  const pendingNgos = store.organizations.filter(o => o.type === 'ngo' && o.verificationStatus === 'pending').length;
  const pendingHeadNgos = store.organizations.filter(o => o.type === 'ngo' && o.verificationStatus === 'pending_head_approval').length;

  const verifiedCorporates = store.organizations.filter(o => o.type === 'corporate' && o.verificationStatus === 'verified').length;
  const pendingCorporates = store.organizations.filter(o => o.type === 'corporate' && o.verificationStatus === 'pending').length;
  const pendingHeadCorporates = store.organizations.filter(o => o.type === 'corporate' && o.verificationStatus === 'pending_head_approval').length;

  const corporates = store.organizations.filter(o => o.type === 'corporate').length;
  const totalProjects = store.projects.length;
  const activeProjects = store.projects.filter(p => p.status === 'active' || p.status === 'funded').length;
  const flaggedProjects = store.projects.filter(p => p.status === 'flagged').length;

  const totalBeneficiaries = store.projects.reduce((sum, p) => sum + (p.expectedBeneficiaries || 0), 0);
  const verifiedBeneficiariesReached = store.impactReports.reduce((sum, r) => sum + (r.beneficiariesReached || 0), 0);

  // Category distribution
  const categoryStats = SCHEDULE_VII_CATEGORIES.map(cat => {
    const projects = store.projects.filter(p => p.categoryId === cat.id);
    const targetBudget = projects.reduce((sum, p) => sum + p.targetBudget, 0);
    const raised = projects.reduce((sum, p) => sum + p.raisedAmount, 0);
    return {
      id: cat.id,
      name: cat.name,
      scheduleItem: cat.scheduleItem,
      projectCount: projects.length,
      targetBudget,
      raised
    };
  });

  // State distribution
  const stateCounts: Record<string, number> = {};
  store.projects.forEach(p => {
    stateCounts[p.state] = (stateCounts[p.state] || 0) + 1;
  });

  res.json({
    success: true,
    stats: {
      totalPledged,
      totalDisbursed,
      verifiedNgos,
      pendingNgos,
      pendingHeadNgos,
      verifiedCorporates,
      pendingCorporates,
      pendingHeadCorporates,
      pendingHeadTotal: pendingHeadNgos + pendingHeadCorporates,
      corporates,
      totalProjects,
      activeProjects,
      flaggedProjects,
      totalBeneficiaries,
      verifiedBeneficiariesReached,
      categoryStats,
      stateDistribution: stateCounts
    }
  });
});

// GET /api/admin/pending-ngos - Pending NGO Stage-1 verifications
router.get('/pending-ngos', (req: AuthenticatedRequest, res) => {
  const subRole = req.user?.adminSubRole || 'head_admin';
  if (subRole === 'corporate_admin') {
    return res.status(403).json({
      success: false,
      error: 'Access restricted: Corporate Admin only has access to corporate entities and cannot view NGO verification dossiers.'
    });
  }

  const ngos = store.organizations
    .filter(o => o.type === 'ngo' && o.verificationStatus === 'pending')
    .map(ngo => {
      const docs = store.documents.filter(d => d.organizationId === ngo.id);
      const user = store.users.find(u => u.organizationId === ngo.id);
      return {
        ...ngo,
        documents: docs,
        contactPerson: user ? { name: user.fullName, email: user.email, phone: user.phone, designation: user.designation } : null
      };
    });

  res.json({ success: true, count: ngos.length, ngos });
});

// GET /api/admin/pending-corporates - Pending Corporate Stage-1 verifications
router.get('/pending-corporates', (req: AuthenticatedRequest, res) => {
  const subRole = req.user?.adminSubRole || 'head_admin';
  if (subRole === 'ngo_admin') {
    return res.status(403).json({
      success: false,
      error: 'Access restricted: NGO Admin only has access to NGO entities and cannot view Corporate verification dossiers.'
    });
  }

  const corporates = store.organizations
    .filter(o => o.type === 'corporate' && o.verificationStatus === 'pending')
    .map(corp => {
      const docs = store.documents.filter(d => d.organizationId === corp.id);
      const user = store.users.find(u => u.organizationId === corp.id);
      return {
        ...corp,
        documents: docs,
        contactPerson: user ? { name: user.fullName, email: user.email, phone: user.phone, designation: user.designation } : null
      };
    });

  res.json({ success: true, count: corporates.length, corporates });
});

// GET /api/admin/pending-head-approval - Organizations awaiting Final Head Admin preview & acceptance
router.get('/pending-head-approval', (req: AuthenticatedRequest, res) => {
  const subRole = req.user?.adminSubRole || 'head_admin';
  if (subRole !== 'head_admin') {
    return res.status(403).json({
      success: false,
      error: 'Access restricted: Only the Head Admin (Overall Head) can access the Final Preview & Acceptance queue.'
    });
  }

  const organizations = store.organizations
    .filter(o => o.verificationStatus === 'pending_head_approval')
    .map(org => {
      const docs = store.documents.filter(d => d.organizationId === org.id);
      const user = store.users.find(u => u.organizationId === org.id);
      return {
        ...org,
        documents: docs,
        contactPerson: user ? { name: user.fullName, email: user.email, phone: user.phone, designation: user.designation } : null
      };
    });

  res.json({ success: true, count: organizations.length, organizations });
});

// GET /api/admin/all-organizations - Organizations directory filtered strictly by role jurisdiction
router.get('/all-organizations', (req: AuthenticatedRequest, res) => {
  const subRole = req.user?.adminSubRole || 'head_admin';
  let filtered = store.organizations;
  if (subRole === 'corporate_admin') {
    filtered = filtered.filter(o => o.type === 'corporate');
  } else if (subRole === 'ngo_admin') {
    filtered = filtered.filter(o => o.type === 'ngo');
  }

  const organizations = filtered.map(org => {
    const docs = store.documents.filter(d => d.organizationId === org.id);
    const user = store.users.find(u => u.organizationId === org.id);
    return {
      ...org,
      documents: docs,
      contactPerson: user ? { name: user.fullName, email: user.email, phone: user.phone, designation: user.designation } : null
    };
  });

  res.json({ success: true, count: organizations.length, organizations });
});

// POST /api/admin/verify-ngo/:id - Stage-1 NGO approval by NGO Admin (or Head Admin)
router.post('/verify-ngo/:id', (req: AuthenticatedRequest, res) => {
  const subRole = req.user?.adminSubRole || 'head_admin';
  if (subRole === 'corporate_admin') {
    return res.status(403).json({
      success: false,
      error: 'Access restricted: Corporate Admin only has access to corporate entities and cannot audit or verify NGOs.'
    });
  }

  const { id } = req.params;
  const { action, reason, notes } = req.body; // action: 'approve' | 'reject'
  const currentAdmin = store.users.find(u => u.id === req.user?.userId);

  const ngo = store.organizations.find(o => o.id === id && o.type === 'ngo');
  if (!ngo) {
    return res.status(404).json({ success: false, error: 'NGO organization not found' });
  }

  if (action === 'approve') {
    // Escalate to Head Admin for Final Acceptance
    ngo.verificationStatus = 'pending_head_approval';
    ngo.stage1ApprovedBy = req.user?.userId || 'usr-admin-2';
    ngo.stage1ApprovedByName = currentAdmin ? `${currentAdmin.fullName} (NGO Approving Admin)` : 'Pooja Sengupta (NGO Registrar)';
    ngo.stage1ApprovedAt = new Date().toISOString();
    ngo.stage1Notes = notes || reason || 'NITI Aayog Darpan registration, Form CSR-1, and 80G tax clearance authenticated. Recommended for Head Admin final acceptance.';
    ngo.rejectionReason = undefined;
    ngo.updatedAt = new Date().toISOString();

    // Mark stage 1 documents as verified
    store.documents.filter(d => d.organizationId === ngo.id).forEach(d => {
      d.verificationStatus = 'verified';
    });

    return res.json({
      success: true,
      message: `NGO "${ngo.name}" approved by NGO Admin and escalated to Head Admin for final review!`,
      ngo
    });
  } else if (action === 'reject') {
    ngo.verificationStatus = 'rejected';
    ngo.rejectionReason = reason || notes || 'Documentation incomplete or Darpan/CSR-1 mismatch';
    ngo.updatedAt = new Date().toISOString();

    store.documents.filter(d => d.organizationId === ngo.id).forEach(d => {
      d.verificationStatus = 'rejected';
      d.rejectionReason = ngo.rejectionReason;
    });

    return res.json({
      success: true,
      message: `NGO "${ngo.name}" verification rejected.`,
      ngo
    });
  }

  res.status(400).json({ success: false, error: 'Action must be approve or reject' });
});

// POST /api/admin/verify-corporate/:id - Stage-1 Corporate approval by Corporate Admin (or Head Admin)
router.post('/verify-corporate/:id', (req: AuthenticatedRequest, res) => {
  const subRole = req.user?.adminSubRole || 'head_admin';
  if (subRole === 'ngo_admin') {
    return res.status(403).json({
      success: false,
      error: 'Access restricted: NGO Admin only has access to NGO entities and cannot audit or verify Corporate companies.'
    });
  }

  const { id } = req.params;
  const { action, reason, notes } = req.body; // action: 'approve' | 'reject'
  const currentAdmin = store.users.find(u => u.id === req.user?.userId);

  const corp = store.organizations.find(o => o.id === id && o.type === 'corporate');
  if (!corp) {
    return res.status(404).json({ success: false, error: 'Corporate organization not found' });
  }

  if (action === 'approve') {
    // Escalate to Head Admin for Final Acceptance
    corp.verificationStatus = 'pending_head_approval';
    corp.stage1ApprovedBy = req.user?.userId || 'usr-admin-3';
    corp.stage1ApprovedByName = currentAdmin ? `${currentAdmin.fullName} (Corporate Approving Admin)` : 'Harish Vardhan (Corporate Registrar)';
    corp.stage1ApprovedAt = new Date().toISOString();
    corp.stage1Notes = notes || reason || 'Corporate CIN, RoC incorporation filings, and statutory CSR Committee constitution verified under Sec 135. Recommended for Head Admin final acceptance.';
    corp.rejectionReason = undefined;
    corp.updatedAt = new Date().toISOString();

    // Mark stage 1 documents as verified
    store.documents.filter(d => d.organizationId === corp.id).forEach(d => {
      d.verificationStatus = 'verified';
    });

    return res.json({
      success: true,
      message: `Corporate "${corp.name}" approved by Corporate Admin and escalated to Head Admin for final review!`,
      corporate: corp
    });
  } else if (action === 'reject') {
    corp.verificationStatus = 'rejected';
    corp.rejectionReason = reason || notes || 'Corporate CIN or statutory Section 135 compliance discrepancy';
    corp.updatedAt = new Date().toISOString();

    store.documents.filter(d => d.organizationId === corp.id).forEach(d => {
      d.verificationStatus = 'rejected';
      d.rejectionReason = corp.rejectionReason;
    });

    return res.json({
      success: true,
      message: `Corporate "${corp.name}" registration rejected.`,
      corporate: corp
    });
  }

  res.status(400).json({ success: false, error: 'Action must be approve or reject' });
});

// POST /api/admin/final-accept/:id - Stage-2 Head Admin Final Acceptance & Statutory Verification
router.post('/final-accept/:id', (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { action, notes, reason } = req.body; // action: 'accept' | 'reject'
  const currentAdmin = store.users.find(u => u.id === req.user?.userId);

  // Validate that user is head_admin or has apex authority
  const subRole = req.user?.adminSubRole || 'head_admin';
  if (subRole !== 'head_admin') {
    return res.status(403).json({
      success: false,
      error: 'Access restricted: Only the Head Admin (Director General / Overall Head) can grant Final Acceptance.'
    });
  }

  const org = store.organizations.find(o => o.id === id);
  if (!org) {
    return res.status(404).json({ success: false, error: 'Organization not found' });
  }

  if (action === 'accept' || action === 'approve') {
    org.verificationStatus = 'verified';
    org.headApprovedBy = req.user?.userId || 'usr-admin-1';
    org.headApprovedByName = currentAdmin ? `${currentAdmin.fullName} (Head Admin - Apex Authority)` : 'Dr. Vikramaditya Sharma (Head of Overall CSR Regulatory Council)';
    org.headApprovedAt = new Date().toISOString();
    org.headApprovalNotes = notes || reason || 'Apex statutory review completed. Final acceptance granted for CSR Connect platform operations.';
    org.rejectionReason = undefined;
    org.updatedAt = new Date().toISOString();

    // Verify all associated documents
    store.documents.filter(d => d.organizationId === org.id).forEach(d => {
      d.verificationStatus = 'verified';
    });

    // If NGO, activate its pending projects
    if (org.type === 'ngo') {
      store.projects.filter(p => p.ngoId === org.id && p.status === 'pending_approval').forEach(p => {
        p.status = 'active';
        p.ngoVerificationStatus = 'verified';
      });
    }

    return res.json({
      success: true,
      message: `Final statutory acceptance granted for ${org.type === 'ngo' ? 'NGO' : 'Corporate'} "${org.name}"! The organization is now fully verified.`,
      organization: org
    });
  } else if (action === 'reject') {
    org.verificationStatus = 'rejected';
    org.rejectionReason = reason || notes || 'Rejected during Head Admin final review';
    org.updatedAt = new Date().toISOString();

    store.documents.filter(d => d.organizationId === org.id).forEach(d => {
      d.verificationStatus = 'rejected';
      d.rejectionReason = org.rejectionReason;
    });

    return res.json({
      success: true,
      message: `Final acceptance rejected for "${org.name}".`,
      organization: org
    });
  }

  res.status(400).json({ success: false, error: 'Action must be accept or reject' });
});

// GET /api/admin/projects - All projects with status moderation info
router.get('/projects', (req: AuthenticatedRequest, res) => {
  const subRole = req.user?.adminSubRole || 'head_admin';
  if (subRole === 'corporate_admin') {
    // Corporate admin does not moderate NGO projects
    return res.json({ success: true, projects: [] });
  }

  const projects = store.projects.map(p => {
    const ngo = store.organizations.find(o => o.id === p.ngoId);
    return {
      ...p,
      ngoName: ngo?.name,
      ngoStatus: ngo?.verificationStatus
    };
  });

  res.json({ success: true, projects });
});

// PATCH /api/admin/projects/:id/moderate - Moderate project
router.patch('/projects/:id/moderate', (req: AuthenticatedRequest, res) => {
  const subRole = req.user?.adminSubRole || 'head_admin';
  if (subRole === 'corporate_admin') {
    return res.status(403).json({
      success: false,
      error: 'Access restricted: Corporate Admin only manages corporate entities and cannot moderate NGO projects.'
    });
  }

  const { id } = req.params;
  const { status, isFeatured } = req.body;

  const project = store.projects.find(p => p.id === id);
  if (!project) {
    return res.status(404).json({ success: false, error: 'Project not found' });
  }

  if (status) {
    project.status = status;
  }
  if (isFeatured !== undefined) {
    project.isFeatured = Boolean(isFeatured);
  }
  project.updatedAt = new Date().toISOString();

  res.json({ success: true, message: 'Project moderation status updated', project });
});

// GET /api/admin/users - Platform credentials & account directory
router.get('/users', (req, res) => {
  const userList = store.users.map(u => {
    const org = u.organizationId ? store.organizations.find(o => o.id === u.organizationId) : null;
    return {
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      role: u.role,
      adminSubRole: u.adminSubRole,
      designation: u.designation,
      phone: u.phone,
      organizationId: u.organizationId,
      organizationName: org ? org.name : (u.role === 'admin' ? (u.adminSubRole === 'head_admin' ? 'CSR Apex Regulatory Council (Head)' : u.adminSubRole === 'ngo_admin' ? 'NITI Aayog / MCA NGO Division' : 'MCA Corporate Registrar') : 'Independent'),
      orgVerificationStatus: org ? org.verificationStatus : undefined,
      defaultPassword: u.defaultPassword || 'password123',
      isActive: u.isActive,
      createdAt: u.createdAt
    };
  });

  res.json({ success: true, users: userList });
});

// POST /api/admin/create-user - Admin creates custom account for corporate, ngo, or admin
router.post('/create-user', async (req, res) => {
  try {
    const { email, password, fullName, role, adminSubRole, designation, phone, organizationName, organizationState } = req.body;

    if (!email || !password || !fullName || !role) {
      return res.status(400).json({ success: false, error: 'Email/ID, password, name, and role are required' });
    }

    const existing = store.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      return res.status(400).json({ success: false, error: 'User with this ID/email already exists' });
    }

    let orgId: string | undefined = undefined;
    if (organizationName && (role === 'corporate' || role === 'ngo')) {
      const newOrg = {
        id: `org-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: organizationName,
        type: role as 'corporate' | 'ngo',
        verificationStatus: 'pending' as const, // Multi-tier approval pipeline
        state: organizationState || 'Delhi',
        contactEmail: email,
        contactPhone: phone,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      store.organizations.push(newOrg);
      orgId = newOrg.id;
    }

    const bcrypt = await import('bcryptjs');
    const passwordHash = await bcrypt.default.hash(password, 8);

    const newUser = {
      id: `usr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      email: email.toLowerCase(),
      passwordHash,
      defaultPassword: password,
      fullName,
      role,
      adminSubRole: role === 'admin' ? (adminSubRole as AdminSubRole || 'head_admin') : undefined,
      organizationId: orgId,
      designation: designation || (role === 'admin' ? 'Compliance Auditor' : role === 'ngo' ? 'Trustee / Director' : 'CSR Executive'),
      phone: phone || '',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    store.users.push(newUser);

    res.status(201).json({
      success: true,
      message: `Account created for ${fullName} (${role.toUpperCase()})`,
      user: {
        id: newUser.id,
        email: newUser.email,
        fullName: newUser.fullName,
        role: newUser.role,
        adminSubRole: newUser.adminSubRole,
        designation: newUser.designation,
        defaultPassword: newUser.defaultPassword,
        organizationId: newUser.organizationId
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to create user' });
  }
});

// POST /api/admin/reset-password - Admin resets credentials for any user
router.post('/reset-password', async (req, res) => {
  try {
    const { userId, newPassword } = req.body;
    if (!userId || !newPassword) {
      return res.status(400).json({ success: false, error: 'User ID and new password are required' });
    }

    const user = store.users.find(u => u.id === userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const bcrypt = await import('bcryptjs');
    user.passwordHash = await bcrypt.default.hash(newPassword, 8);
    user.defaultPassword = newPassword;
    user.updatedAt = new Date().toISOString();

    res.json({
      success: true,
      message: `Password updated for ${user.fullName} (${user.email})`,
      user: {
        id: user.id,
        email: user.email,
        defaultPassword: user.defaultPassword
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to reset password' });
  }
});

export default router;
