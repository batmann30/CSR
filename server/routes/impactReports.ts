import { Router } from 'express';
import { store } from '../store';
import { ImpactReport } from '../types';
import { authenticateToken, requireRole, AuthenticatedRequest } from '../auth';

const router = Router();

// GET /api/impact-reports?projectId=...
router.get('/', (req, res) => {
  const { projectId } = req.query;
  let list = store.impactReports;
  if (projectId) {
    list = list.filter(r => r.projectId === projectId);
  }
  res.json({ success: true, count: list.length, impactReports: list });
});

// POST /api/impact-reports - Submit impact report (NGO only)
router.post('/', authenticateToken, requireRole('ngo', 'admin'), (req: AuthenticatedRequest, res) => {
  const {
    projectId,
    title,
    reportingPeriod,
    beneficiariesReached,
    fundsUtilized,
    narrativeSummary,
    metricsData,
    mediaUrls
  } = req.body;

  if (!projectId || !title || !reportingPeriod || beneficiariesReached === undefined || fundsUtilized === undefined || !narrativeSummary) {
    return res.status(400).json({ 
      success: false, 
      error: 'projectId, title, reportingPeriod, beneficiariesReached, fundsUtilized, and narrativeSummary are required' 
    });
  }

  const project = store.projects.find(p => p.id === projectId);
  if (!project) {
    return res.status(404).json({ success: false, error: 'Project not found' });
  }

  if (req.user?.role !== 'admin' && req.user?.organizationId !== project.ngoId) {
    return res.status(403).json({ success: false, error: 'Unauthorized to submit impact reports for this project' });
  }

  const newReport: ImpactReport = {
    id: `imp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    projectId,
    title,
    reportingPeriod,
    beneficiariesReached: Number(beneficiariesReached),
    fundsUtilized: Number(fundsUtilized),
    narrativeSummary,
    metricsData: metricsData || {},
    mediaUrls: Array.isArray(mediaUrls) ? mediaUrls : (mediaUrls ? [mediaUrls] : []),
    verifiedByAdmin: req.user?.role === 'admin',
    submittedByUserId: req.user?.userId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  store.impactReports.unshift(newReport);

  res.status(201).json({ success: true, message: 'Impact report submitted successfully', impactReport: newReport });
});

// PATCH /api/impact-reports/:id/verify (Admin only)
router.patch('/:id/verify', authenticateToken, requireRole('admin'), (req, res) => {
  const report = store.impactReports.find(r => r.id === req.params.id);
  if (!report) {
    return res.status(404).json({ success: false, error: 'Impact report not found' });
  }

  report.verifiedByAdmin = true;
  report.updatedAt = new Date().toISOString();

  res.json({ success: true, message: 'Impact report verified by Admin', impactReport: report });
});

export default router;
