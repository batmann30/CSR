import { Router } from 'express';
import { store, SCHEDULE_VII_CATEGORIES } from '../store';
import { Project, ProjectStatus } from '../types';
import { authenticateToken, requireRole, optionalToken, AuthenticatedRequest } from '../auth';

const router = Router();

// GET /api/projects/categories - List Schedule VII categories
router.get('/categories', (req, res) => {
  res.json({ success: true, categories: SCHEDULE_VII_CATEGORIES });
});

// GET /api/projects/stats - Public live platform metrics for Landing Page
router.get('/stats', (req, res) => {
  const activeOrFunded = store.projects.filter(
    (p) => p.status === 'active' || p.status === 'funded' || p.status === 'completed'
  );
  const totalPledged = activeOrFunded.reduce((sum, p) => sum + Number(p.raisedAmount || 0), 0);
  const totalDisbursed = store.transactions
    .filter((t) => t.status === 'completed')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const verifiedNgos = store.organizations.filter(
    (o) => o.type === 'ngo' && o.verificationStatus === 'verified'
  ).length;
  const verifiedCorporates = store.organizations.filter(
    (o) => o.type === 'corporate' && o.verificationStatus === 'verified'
  ).length;
  const statesCovered = new Set(activeOrFunded.map((p) => p.state)).size;
  const beneficiaries = activeOrFunded.reduce(
    (sum, p) => sum + Number(p.expectedBeneficiaries || 0),
    0
  );

  res.json({
    success: true,
    stats: {
      totalPledged,
      totalDisbursed,
      verifiedNgos,
      verifiedCorporates,
      activeProjects: activeOrFunded.length,
      statesCovered,
      beneficiaries
    }
  });
});

// GET /api/projects - Browse & filter projects
router.get('/', optionalToken, (req: AuthenticatedRequest, res) => {
  const { 
    categoryId, 
    state, 
    budgetMin, 
    budgetMax, 
    status, 
    search, 
    ngoId, 
    isFeatured 
  } = req.query;

  let list = store.projects.map(p => {
    const ngo = store.organizations.find(o => o.id === p.ngoId);
    const category = SCHEDULE_VII_CATEGORIES.find(c => c.id === p.categoryId);
    return {
      ...p,
      ngoName: ngo ? ngo.name : p.ngoName || 'NGO Partner',
      ngoCity: ngo?.city,
      ngoState: ngo?.state,
      ngoVerificationStatus: ngo ? ngo.verificationStatus : 'pending',
      categoryName: category ? category.name : p.categoryId,
      scheduleItem: category?.scheduleItem,
      fundingProgressPct: p.targetBudget > 0 ? Math.min(100, Math.round((p.raisedAmount / p.targetBudget) * 100)) : 0
    };
  });

  // Filter by NGO
  if (ngoId) {
    list = list.filter(p => p.ngoId === ngoId);
  }

  // If public or corporate user, default to active projects unless explicit
  if (!status) {
    if (!req.user || req.user.role === 'corporate') {
      list = list.filter(p => p.status === 'active' || p.status === 'funded' || p.status === 'completed');
    }
  } else if (status !== 'all') {
    list = list.filter(p => p.status === status);
  }

  // Filter by category
  if (categoryId && categoryId !== 'all') {
    list = list.filter(p => p.categoryId === categoryId);
  }

  // Filter by state
  if (state && state !== 'all') {
    list = list.filter(p => p.state.toLowerCase() === String(state).toLowerCase());
  }

  // Filter by budget
  if (budgetMin) {
    list = list.filter(p => p.targetBudget >= Number(budgetMin));
  }
  if (budgetMax) {
    list = list.filter(p => p.targetBudget <= Number(budgetMax));
  }

  // Filter by featured
  if (isFeatured === 'true') {
    list = list.filter(p => p.isFeatured);
  }

  // Search filter
  if (search) {
    const q = String(search).toLowerCase();
    list = list.filter(p => 
      p.title.toLowerCase().includes(q) ||
      p.summary.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.state.toLowerCase().includes(q) ||
      p.ngoName?.toLowerCase().includes(q)
    );
  }

  // Sort: featured first, then newest
  list.sort((a, b) => {
    if (a.isFeatured && !b.isFeatured) return -1;
    if (!a.isFeatured && b.isFeatured) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  res.json({ success: true, count: list.length, projects: list });
});

// GET /api/projects/:id - Full details with milestones, impact reports, pledges
router.get('/:id', optionalToken, (req: AuthenticatedRequest, res) => {
  const project = store.projects.find(p => p.id === req.params.id);
  if (!project) {
    return res.status(404).json({ success: false, error: 'Project initiative not found' });
  }

  const ngo = store.organizations.find(o => o.id === project.ngoId);
  const category = SCHEDULE_VII_CATEGORIES.find(c => c.id === project.categoryId);
  const milestones = store.milestones.filter(m => m.projectId === project.id);
  const impactReports = store.impactReports.filter(i => i.projectId === project.id);
  
  // Pledges: public sees corporate names and amounts; sensitive notes only to owner NGO or donor corporate or admin
  const allProjectPledges = store.pledges.filter(p => p.projectId === project.id);
  const sanitizedPledges = allProjectPledges.map(pl => {
    const corp = store.organizations.find(o => o.id === pl.corporateId);
    const isParty = req.user && (
      req.user.role === 'admin' || 
      req.user.organizationId === project.ngoId || 
      req.user.organizationId === pl.corporateId
    );

    return {
      id: pl.id,
      amount: pl.amount,
      currency: pl.currency,
      status: pl.status,
      corporateName: corp ? corp.name : 'Corporate Partner',
      corporateCity: corp?.city,
      disbursedAt: pl.disbursedAt,
      createdAt: pl.createdAt,
      corporateNotes: isParty ? pl.corporateNotes : undefined,
      ngoNotes: isParty ? pl.ngoNotes : undefined
    };
  });

  const documents = store.documents.filter(d => d.projectId === project.id);

  res.json({
    success: true,
    project: {
      ...project,
      ngoName: ngo ? ngo.name : 'NGO Partner',
      ngoCity: ngo?.city,
      ngoState: ngo?.state,
      ngoWebsite: ngo?.website,
      ngoDarpanId: ngo?.darpanId,
      ngoCsr1Number: ngo?.csr1Number,
      ngo80gNumber: ngo?.section80gNumber,
      ngoVerificationStatus: ngo ? ngo.verificationStatus : 'pending',
      categoryName: category ? category.name : project.categoryId,
      scheduleItem: category?.scheduleItem,
      categoryIcon: category?.icon,
      fundingProgressPct: project.targetBudget > 0 ? Math.min(100, Math.round((project.raisedAmount / project.targetBudget) * 100)) : 0
    },
    ngo,
    milestones,
    impactReports,
    pledges: sanitizedPledges,
    documents
  });
});

// POST /api/projects - Create project (NGOs only)
router.post('/', authenticateToken, requireRole('ngo', 'admin'), (req: AuthenticatedRequest, res) => {
  try {
    const {
      title,
      summary,
      description,
      categoryId,
      targetBudget,
      state,
      district,
      expectedBeneficiaries,
      startDate,
      endDate,
      coverImage
    } = req.body;

    if (!title || !description || !categoryId || !targetBudget || !state || !expectedBeneficiaries || !startDate || !endDate) {
      return res.status(400).json({ 
        success: false, 
        error: 'Title, description, categoryId, targetBudget, state, beneficiaries, startDate, and endDate are required' 
      });
    }

    const orgId = req.user?.organizationId;
    if (!orgId) {
      return res.status(400).json({ success: false, error: 'User does not belong to an organization' });
    }

    const ngo = store.organizations.find(o => o.id === orgId);
    if (!ngo) {
      return res.status(404).json({ success: false, error: 'NGO organization not found' });
    }

    const category = SCHEDULE_VII_CATEGORIES.find(c => c.id === categoryId);
    if (!category) {
      return res.status(400).json({ success: false, error: 'Invalid Schedule VII category ID' });
    }

    const newProject: Project = {
      id: `proj-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      ngoId: orgId,
      title,
      summary: summary || description.slice(0, 200),
      description,
      categoryId,
      targetBudget: Number(targetBudget),
      raisedAmount: 0,
      currency: 'INR',
      state,
      district: district || '',
      expectedBeneficiaries: Number(expectedBeneficiaries),
      startDate,
      endDate,
      // If NGO is verified, active immediately, otherwise pending_approval
      status: ngo.verificationStatus === 'verified' ? 'active' : 'pending_approval',
      isFeatured: false,
      coverImage: coverImage || '/src/assets/images/proj_solar_water_1798293746123.jpg',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ngoName: ngo.name,
      ngoVerificationStatus: ngo.verificationStatus,
      categoryName: category.name
    };

    store.projects.unshift(newProject);

    res.status(201).json({
      success: true,
      message: ngo.verificationStatus === 'verified' ? 'Project published successfully!' : 'Project created! It will become visible once your NGO verification is approved.',
      project: newProject
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to create project' });
  }
});

// PUT /api/projects/:id - Edit project (NGO owner or Admin)
router.put('/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const project = store.projects.find(p => p.id === req.params.id);
  if (!project) {
    return res.status(404).json({ success: false, error: 'Project not found' });
  }

  if (req.user?.role !== 'admin' && req.user?.organizationId !== project.ngoId) {
    return res.status(403).json({ success: false, error: 'Unauthorized to edit this project' });
  }

  const {
    title,
    summary,
    description,
    categoryId,
    targetBudget,
    state,
    district,
    expectedBeneficiaries,
    startDate,
    endDate,
    coverImage,
    status
  } = req.body;

  if (title) project.title = title;
  if (summary) project.summary = summary;
  if (description) project.description = description;
  if (categoryId) {
    const cat = SCHEDULE_VII_CATEGORIES.find(c => c.id === categoryId);
    if (cat) {
      project.categoryId = categoryId;
      project.categoryName = cat.name;
    }
  }
  if (targetBudget !== undefined) project.targetBudget = Number(targetBudget);
  if (state) project.state = state;
  if (district !== undefined) project.district = district;
  if (expectedBeneficiaries !== undefined) project.expectedBeneficiaries = Number(expectedBeneficiaries);
  if (startDate) project.startDate = startDate;
  if (endDate) project.endDate = endDate;
  if (coverImage) project.coverImage = coverImage;
  if (status && ['draft', 'pending_approval', 'active', 'funded', 'completed', 'flagged'].includes(status)) {
    project.status = status as ProjectStatus;
  }

  project.updatedAt = new Date().toISOString();

  res.json({ success: true, message: 'Project updated', project });
});

// DELETE /api/projects/:id
router.delete('/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const index = store.projects.findIndex(p => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Project not found' });
  }

  const project = store.projects[index];
  if (req.user?.role !== 'admin' && req.user?.organizationId !== project.ngoId) {
    return res.status(403).json({ success: false, error: 'Unauthorized to delete this project' });
  }

  store.projects.splice(index, 1);
  res.json({ success: true, message: 'Project removed successfully' });
});

export default router;
