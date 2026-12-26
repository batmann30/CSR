import { Router } from 'express';
import { store } from '../store';
import { Milestone, MilestoneStatus } from '../types';
import { authenticateToken, requireRole, AuthenticatedRequest } from '../auth';

const router = Router();

// GET /api/milestones?projectId=...
router.get('/', (req, res) => {
  const { projectId } = req.query;
  let list = store.milestones;
  if (projectId) {
    list = list.filter(m => m.projectId === projectId);
  }
  res.json({ success: true, count: list.length, milestones: list });
});

// POST /api/milestones - Add milestone (NGO only)
router.post('/', authenticateToken, requireRole('ngo', 'admin'), (req: AuthenticatedRequest, res) => {
  const { projectId, title, description, targetDate, weightPercentage, fundsAllocated, proofDescription } = req.body;

  if (!projectId || !title || !targetDate || weightPercentage === undefined) {
    return res.status(400).json({ success: false, error: 'projectId, title, targetDate, and weightPercentage are required' });
  }

  const project = store.projects.find(p => p.id === projectId);
  if (!project) {
    return res.status(404).json({ success: false, error: 'Project not found' });
  }

  if (req.user?.role !== 'admin' && req.user?.organizationId !== project.ngoId) {
    return res.status(403).json({ success: false, error: 'Unauthorized to add milestones to this project' });
  }

  const newMilestone: Milestone = {
    id: `mls-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    projectId,
    title,
    description: description || '',
    targetDate,
    weightPercentage: Number(weightPercentage),
    fundsAllocated: fundsAllocated ? Number(fundsAllocated) : 0,
    status: 'pending',
    proofDescription: proofDescription || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  store.milestones.push(newMilestone);

  res.status(201).json({ success: true, message: 'Milestone created successfully', milestone: newMilestone });
});

// PATCH /api/milestones/:id - Update milestone status & evidence
router.patch('/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const milestone = store.milestones.find(m => m.id === id);

  if (!milestone) {
    return res.status(404).json({ success: false, error: 'Milestone not found' });
  }

  const project = store.projects.find(p => p.id === milestone.projectId);
  const userOrgId = req.user?.organizationId;
  const userRole = req.user?.role;

  const isNgoOwner = project && userOrgId === project.ngoId;
  const isAdmin = userRole === 'admin';

  if (!isNgoOwner && !isAdmin) {
    return res.status(403).json({ success: false, error: 'Unauthorized to update this milestone' });
  }

  const { status, title, description, targetDate, completionDate, proofDescription, fundsAllocated } = req.body;

  if (title) milestone.title = title;
  if (description !== undefined) milestone.description = description;
  if (targetDate) milestone.targetDate = targetDate;
  if (fundsAllocated !== undefined) milestone.fundsAllocated = Number(fundsAllocated);
  if (proofDescription !== undefined) milestone.proofDescription = proofDescription;

  if (status && ['pending', 'in_progress', 'completed', 'verified'].includes(status)) {
    milestone.status = status as MilestoneStatus;
    if (status === 'completed' && !milestone.completionDate) {
      milestone.completionDate = completionDate || new Date().toISOString().split('T')[0];
    }
  }

  milestone.updatedAt = new Date().toISOString();

  res.json({ success: true, message: 'Milestone updated', milestone });
});

export default router;
