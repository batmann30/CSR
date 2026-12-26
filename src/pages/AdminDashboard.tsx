import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  Building2, 
  HeartHandshake, 
  FileText, 
  Clock, 
  AlertCircle,
  Eye,
  Star,
  Layers,
  BarChart3,
  ExternalLink,
  ArrowRight,
  UserCheck,
  Search,
  Users,
  Award,
  Sparkles,
  Lock,
  Briefcase
} from 'lucide-react';
import { Project, Category } from '../types';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

interface AdminDashboardProps {
  onNavigate: (view: string, id?: string) => void;
  categories: Category[];
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate, categories }) => {
  const { user, quickLogin } = useAuth();
  const { success: toastSuccess, error: toastError, requestInput } = useToast();

  const [stats, setStats] = useState<any>(null);
  const [pendingNgos, setPendingNgos] = useState<any[]>([]);
  const [pendingCorporates, setPendingCorporates] = useState<any[]>([]);
  const [pendingHeadApprovals, setPendingHeadApprovals] = useState<any[]>([]);
  const [allOrganizations, setAllOrganizations] = useState<any[]>([]);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const currentAdminSubRole = user?.adminSubRole || 'head_admin';
  const isHeadAdmin = currentAdminSubRole === 'head_admin';
  const isNgoAdmin = currentAdminSubRole === 'ngo_admin';
  const isCorpAdmin = currentAdminSubRole === 'corporate_admin';

  // Active tab depends on role
  const [activeTab, setActiveTab] = useState<string>(
    isCorpAdmin ? 'corporate_queue' : isNgoAdmin ? 'ngo_queue' : 'head_acceptance'
  );

  // Preview modal for Head Admin final acceptance
  const [previewOrg, setPreviewOrg] = useState<any | null>(null);
  const [headNotes, setHeadNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [isRejectMode, setIsRejectMode] = useState(false);

  // Search & filter in directory
  const [searchQuery, setSearchQuery] = useState('');

  // Synchronize active tab on role switch
  useEffect(() => {
    if (isCorpAdmin) {
      setActiveTab('corporate_queue');
    } else if (isNgoAdmin) {
      setActiveTab('ngo_queue');
    } else {
      setActiveTab('head_acceptance');
    }
  }, [user?.adminSubRole, isCorpAdmin, isNgoAdmin]);

  const loadData = async () => {
    if (user?.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      // General stats
      const statsRes = await api.admin.getStats();
      setStats(statsRes.stats);

      // Organizations list (backend automatically filters to Corporate only for corp_admin, NGO only for ngo_admin)
      const allOrgsRes = await api.admin.getAllOrganizations();
      setAllOrganizations(allOrgsRes.organizations || []);

      // Role-specific queue loading to avoid requesting forbidden resources
      if (isHeadAdmin) {
        const [ngosRes, corpsRes, headRes, projRes] = await Promise.all([
          api.admin.getPendingNgos(),
          api.admin.getPendingCorporates(),
          api.admin.getPendingHeadApproval(),
          api.projects.list({ status: 'all' })
        ]);
        setPendingNgos(ngosRes.ngos || []);
        setPendingCorporates(corpsRes.corporates || []);
        setPendingHeadApprovals(headRes.organizations || []);
        setAllProjects(projRes.projects || []);
      } else if (isNgoAdmin) {
        // NGO Admin ONLY fetches NGO queues & initiatives
        const [ngosRes, projRes] = await Promise.all([
          api.admin.getPendingNgos(),
          api.projects.list({ status: 'all' })
        ]);
        setPendingNgos(ngosRes.ngos || []);
        setPendingCorporates([]);
        setPendingHeadApprovals([]);
        setAllProjects(projRes.projects || []);
      } else if (isCorpAdmin) {
        // Corporate Admin ONLY fetches Corporate queue (no NGOs, no projects, no head approvals)
        const corpsRes = await api.admin.getPendingCorporates();
        setPendingCorporates(corpsRes.corporates || []);
        setPendingNgos([]);
        setPendingHeadApprovals([]);
        setAllProjects([]);
      }
    } catch (err) {
      console.error('Error loading role-specific admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.role, user?.adminSubRole]);

  // Stage-1 NGO Verification (NGO Admin or Head Admin ONLY)
  const handleVerifyNgoStage1 = async (ngoId: string, ngoName: string) => {
    if (isCorpAdmin) {
      toastError('Access Denied', 'Corporate Admin cannot verify NGOs.');
      return;
    }
    const notes = await requestInput({
      title: `Approve NGO: ${ngoName}`,
      message: 'This authenticates their NITI Darpan & Form CSR-1 records and escalates the dossier to Head Admin for final acceptance.',
      defaultValue: 'NITI Aayog Darpan registration, Form CSR-1, and 80G tax clearance authenticated. Recommended for Head Admin final acceptance.',
      confirmLabel: 'Approve & Forward',
      tone: 'emerald'
    });
    if (notes === null) return;

    setActionLoading(ngoId);
    try {
      const res = await api.admin.verifyNgo(ngoId, 'approve', undefined, notes);
      toastSuccess('NGO Approved', res.message || `"${ngoName}" forwarded to Head Admin.`);
      await loadData();
    } catch (err: any) {
      toastError('Verification Failed', err.message || 'Failed to verify NGO');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectNgoStage1 = async (ngoId: string, ngoName: string) => {
    if (isCorpAdmin) {
      toastError('Access Denied', 'Corporate Admin cannot reject NGOs.');
      return;
    }
    const reason = await requestInput({
      title: `Reject NGO: ${ngoName}`,
      message: 'Specify the statutory rejection reason for this NGO application.',
      defaultValue: 'Discrepancy in NITI Aayog Darpan registration or incomplete Form CSR-1 filing.',
      confirmLabel: 'Confirm Rejection',
      required: true,
      tone: 'rose'
    });
    if (!reason) return;

    setActionLoading(ngoId);
    try {
      const res = await api.admin.verifyNgo(ngoId, 'reject', reason);
      toastSuccess('NGO Rejected', res.message || `"${ngoName}" rejected.`);
      await loadData();
    } catch (err: any) {
      toastError('Rejection Failed', err.message || 'Failed to reject NGO');
    } finally {
      setActionLoading(null);
    }
  };

  // Stage-1 Corporate Verification (Corporate Admin or Head Admin ONLY)
  const handleVerifyCorpStage1 = async (corpId: string, corpName: string) => {
    if (isNgoAdmin) {
      toastError('Access Denied', 'NGO Admin cannot verify Corporate companies.');
      return;
    }
    const notes = await requestInput({
      title: `Approve Corporate: ${corpName}`,
      message: 'This authenticates their Corporate Identity Number (CIN) and Section 135 CSR Committee constitution, then escalates to Head Admin.',
      defaultValue: 'Corporate CIN, RoC incorporation filings, and statutory CSR Committee constitution verified under Section 135. Recommended for Head Admin final acceptance.',
      confirmLabel: 'Approve & Forward',
      tone: 'blue'
    });
    if (notes === null) return;

    setActionLoading(corpId);
    try {
      const res = await api.admin.verifyCorporate(corpId, 'approve', undefined, notes);
      toastSuccess('Corporate Approved', res.message || `"${corpName}" forwarded to Head Admin.`);
      await loadData();
    } catch (err: any) {
      toastError('Verification Failed', err.message || 'Failed to verify Corporate');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectCorpStage1 = async (corpId: string, corpName: string) => {
    if (isNgoAdmin) {
      toastError('Access Denied', 'NGO Admin cannot reject Corporate companies.');
      return;
    }
    const reason = await requestInput({
      title: `Reject Corporate: ${corpName}`,
      message: 'Specify the statutory rejection reason for this corporate entity.',
      defaultValue: 'Corporate Identity Number (CIN) or statutory Section 135 committee mandate verification failure.',
      confirmLabel: 'Confirm Rejection',
      required: true,
      tone: 'rose'
    });
    if (!reason) return;

    setActionLoading(corpId);
    try {
      const res = await api.admin.verifyCorporate(corpId, 'reject', reason);
      toastSuccess('Corporate Rejected', res.message || `"${corpName}" rejected.`);
      await loadData();
    } catch (err: any) {
      toastError('Rejection Failed', err.message || 'Failed to reject Corporate');
    } finally {
      setActionLoading(null);
    }
  };

  // Stage-2 Head Admin Final Acceptance (Head Admin ONLY)
  const handleHeadFinalAccept = async (orgId: string, orgName: string) => {
    if (!isHeadAdmin) {
      toastError('Access Denied', 'Only Head Admin can grant final statutory acceptance.');
      return;
    }
    setActionLoading(orgId);
    try {
      const res = await api.admin.finalAccept(
        orgId,
        'accept',
        headNotes || 'Apex statutory review completed. Final acceptance granted for CSR Connect platform operations.'
      );
      toastSuccess('Final Acceptance Granted', res.message || `"${orgName}" is now fully verified.`);
      setPreviewOrg(null);
      setHeadNotes('');
      await loadData();
    } catch (err: any) {
      toastError('Approval Failed', err.message || 'Failed to grant final acceptance');
    } finally {
      setActionLoading(null);
    }
  };

  const handleHeadFinalReject = async (orgId: string, orgName: string) => {
    if (!isHeadAdmin) {
      toastError('Access Denied', 'Only Head Admin can reject final acceptance.');
      return;
    }
    if (!rejectionReason.trim()) {
      toastError('Reason Required', 'Please state the statutory rejection reason.');
      return;
    }

    setActionLoading(orgId);
    try {
      const res = await api.admin.finalAccept(orgId, 'reject', undefined, rejectionReason.trim());
      toastSuccess('Application Rejected', res.message || `Final acceptance rejected for "${orgName}".`);
      setPreviewOrg(null);
      setRejectionReason('');
      setIsRejectMode(false);
      await loadData();
    } catch (err: any) {
      toastError('Rejection Failed', err.message || 'Failed to reject organization');
    } finally {
      setActionLoading(null);
    }
  };

  // Moderate initiatives (NGO Admin & Head Admin ONLY)
  const handleToggleFeatured = async (project: Project) => {
    if (isCorpAdmin) {
      toastError('Access Denied', 'Corporate Admin cannot moderate NGO projects.');
      return;
    }
    try {
      await api.admin.moderateProject(project.id, { isFeatured: !project.isFeatured });
      toastSuccess('Updated', project.isFeatured ? 'Removed from featured listings.' : 'Pinned as a featured initiative.');
      await loadData();
    } catch (err: any) {
      toastError('Update Failed', err.message || 'Failed to update project');
    }
  };

  const handleModerateStatus = async (projectId: string, newStatus: string) => {
    if (isCorpAdmin) {
      toastError('Access Denied', 'Corporate Admin cannot moderate NGO projects.');
      return;
    }
    try {
      await api.admin.moderateProject(projectId, { status: newStatus });
      toastSuccess('Status Updated', `Project status changed to ${newStatus}.`);
      await loadData();
    } catch (err: any) {
      toastError('Update Failed', err.message || 'Failed to update status');
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-transparent py-16">
        <div className="max-w-xl mx-auto px-4 text-center">
          <div className="bg-white rounded-3xl border border-stone-200 shadow-xs p-8">
            <div className="w-14 h-14 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-stone-900">Regulatory Auditor Access Required</h2>
            <p className="text-sm text-stone-600 mt-2 leading-relaxed">
              The Administration Console is designated for MCA and NITI Aayog compliance officers. Please sign in with an official admin key.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
              <button
                onClick={() => quickLogin?.('head.admin@csrconnect.gov.in')}
                className="w-full sm:w-auto px-5 py-2.5 bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
              >
                Sign In as Head Admin
              </button>
              <button
                onClick={() => onNavigate('home')}
                className="w-full sm:w-auto px-5 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs rounded-xl transition-colors"
              >
                Return to Home
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Filtered organizations list
  const filteredOrgs = allOrganizations.filter(org => {
    const matchesSearch = org.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (org.state && org.state.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (org.darpanId && org.darpanId.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (org.cin && org.cin.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-stone-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Top Header Card */}
        <div className={`rounded-3xl p-6 sm:p-8 mb-8 border shadow-md text-white ${
          isHeadAdmin 
            ? 'bg-stone-900 border-stone-800' 
            : isNgoAdmin 
            ? 'bg-emerald-950 border-emerald-900' 
            : 'bg-slate-950 border-slate-900'
        }`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10">
            
            <div className="flex items-start sm:items-center space-x-3.5">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-white shadow-sm shrink-0 ${
                isHeadAdmin
                  ? 'bg-gradient-to-br from-purple-600 to-indigo-800'
                  : isNgoAdmin
                  ? 'bg-gradient-to-br from-emerald-600 to-teal-800'
                  : 'bg-gradient-to-br from-blue-600 to-indigo-800'
              }`}>
                {isHeadAdmin ? <Award className="w-7 h-7 text-amber-300" /> : isNgoAdmin ? <HeartHandshake className="w-7 h-7" /> : <Building2 className="w-7 h-7" />}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold text-white">
                    {isHeadAdmin 
                      ? 'Apex CSR Regulatory Council (Overall Head)' 
                      : isNgoAdmin 
                      ? 'NITI Aayog & MCA NGO Darpan Desk' 
                      : 'MCA Corporate Registrar & Section 135 Desk'}
                  </h1>
                  <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                    isHeadAdmin 
                      ? 'bg-purple-900/80 text-purple-200 border-purple-500'
                      : isNgoAdmin
                      ? 'bg-emerald-900/80 text-emerald-200 border-emerald-500'
                      : 'bg-blue-900/80 text-blue-200 border-blue-500'
                  }`}>
                    {isHeadAdmin ? 'Head Admin • Apex Jurisdiction' : isNgoAdmin ? 'NGO Admin • NGO Jurisdiction Only' : 'Corporate Admin • Corporate Jurisdiction Only'}
                  </span>
                </div>
                <p className="text-xs text-stone-300 mt-1">
                  Logged in as: <strong>{user?.fullName}</strong> ({user?.email})
                </p>
              </div>
            </div>

            {/* Admin Desk Switcher */}
            <div className="bg-black/30 backdrop-blur-xs p-2.5 rounded-2xl border border-white/10 flex flex-col sm:flex-row items-start sm:items-center gap-2">
              <span className="text-[11px] font-semibold text-stone-300 px-2 flex items-center space-x-1">
                <Users className="w-3.5 h-3.5 text-stone-300" />
                <span>Switch Desk:</span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => quickLogin?.('head.admin@csrconnect.gov.in')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                    isHeadAdmin 
                      ? 'bg-purple-600 text-white shadow-xs' 
                      : 'bg-white/10 text-stone-300 hover:bg-white/20'
                  }`}
                  title="Dr. Vikramaditya Sharma (Head of Overall CSR Regulatory Council)"
                >
                  <Award className="w-3.5 h-3.5 text-amber-300" />
                  <span>1. Head Admin</span>
                </button>

                <button
                  onClick={() => quickLogin?.('ngo.admin@csrconnect.gov.in')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                    isNgoAdmin 
                      ? 'bg-emerald-600 text-white shadow-xs' 
                      : 'bg-white/10 text-stone-300 hover:bg-white/20'
                  }`}
                  title="Pooja Sengupta (Joint Director, NGO Darpan Division)"
                >
                  <HeartHandshake className="w-3.5 h-3.5 text-emerald-300" />
                  <span>2. NGO Admin</span>
                </button>

                <button
                  onClick={() => quickLogin?.('corp.admin@csrconnect.gov.in')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                    isCorpAdmin 
                      ? 'bg-blue-600 text-white shadow-xs' 
                      : 'bg-white/10 text-stone-300 hover:bg-white/20'
                  }`}
                  title="Harish Vardhan (Corporate Registrar, Section 135)"
                >
                  <Building2 className="w-3.5 h-3.5 text-blue-300" />
                  <span>3. Corporate Admin</span>
                </button>
              </div>
            </div>

          </div>

          {/* Strict Role Jurisdiction Banner */}
          <div className="py-4 my-2 border-b border-white/10 text-xs">
            <div className={`p-3.5 rounded-2xl border flex items-start space-x-3 ${
              isCorpAdmin 
                ? 'bg-blue-950/60 border-blue-800 text-blue-100'
                : isNgoAdmin
                ? 'bg-emerald-900/40 border-emerald-700 text-emerald-100'
                : 'bg-purple-950/60 border-purple-800 text-purple-100'
            }`}>
              <Lock className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block mb-0.5">
                  {isCorpAdmin 
                    ? 'Strict Corporate-Only Boundary Enforced:' 
                    : isNgoAdmin 
                    ? 'Strict NGO-Only Boundary Enforced:' 
                    : 'Apex Supervisory Council Oversight:'}
                </span>
                <span className="text-[11px] leading-relaxed opacity-90">
                  {isCorpAdmin 
                    ? 'As Corporate Admin, your administrative scope is strictly isolated to Corporate entities, Corporate Identity Numbers (CIN), RoC filings, and Section 135 CSR Committee mandates. NGO dossiers, grassroots initiatives, and Head Admin final acceptance are strictly restricted.'
                    : isNgoAdmin
                    ? 'As NGO Admin, your administrative scope is strictly isolated to non-profit entities, NITI Aayog Darpan credentials, MCA Form CSR-1 filings, and NGO developmental initiatives. Corporate company dossiers and Head Admin final acceptance are strictly restricted.'
                    : 'As Head of Overall, Dr. Vikramaditya Sharma reviews all stage-1 recommendations from both the NGO and Corporate departments and grants official Final Statutory Acceptance.'}
                </span>
              </div>
            </div>
          </div>

          {/* Role-Specific Metric KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-4 text-stone-100">
            {isCorpAdmin ? (
              <>
                <div className="p-3.5 bg-white/5 rounded-xl border border-white/10">
                  <div className="text-[10px] text-sky-300 uppercase font-semibold">Verified Corporates</div>
                  <div className="text-xl font-extrabold text-white mt-1">
                    {stats?.verifiedCorporates || 4}
                  </div>
                </div>

                <div className="p-3.5 bg-blue-950/70 border border-blue-700/80 rounded-xl">
                  <div className="text-[10px] text-sky-300 uppercase font-semibold">Pending Corp Stage 1</div>
                  <div className="text-xl font-extrabold text-sky-400 mt-1">
                    {pendingCorporates.length}
                  </div>
                </div>

                <div className="p-3.5 bg-white/5 rounded-xl border border-white/10">
                  <div className="text-[10px] text-stone-300 uppercase font-semibold">Total Pledged by Corporates</div>
                  <div className="text-xl font-extrabold text-emerald-400 mt-1">
                    ₹{((stats?.totalPledged || 0) / 10000000).toFixed(2)} Cr
                  </div>
                </div>

                <div className="p-3.5 bg-white/5 rounded-xl border border-white/10">
                  <div className="text-[10px] text-stone-300 uppercase font-semibold">Jurisdictions Audited</div>
                  <div className="text-xl font-extrabold text-white mt-1">
                    MCA RoC (All India)
                  </div>
                </div>
              </>
            ) : isNgoAdmin ? (
              <>
                <div className="p-3.5 bg-white/5 rounded-xl border border-white/10">
                  <div className="text-[10px] text-emerald-300 uppercase font-semibold">Verified NGOs</div>
                  <div className="text-xl font-extrabold text-white mt-1">
                    {stats?.verifiedNgos || 0}
                  </div>
                </div>

                <div className="p-3.5 bg-emerald-950/80 border border-emerald-700 rounded-xl">
                  <div className="text-[10px] text-amber-300 uppercase font-semibold">Pending NGO Stage 1</div>
                  <div className="text-xl font-extrabold text-amber-400 mt-1">
                    {pendingNgos.length}
                  </div>
                </div>

                <div className="p-3.5 bg-white/5 rounded-xl border border-white/10">
                  <div className="text-[10px] text-stone-300 uppercase font-semibold">Active NGO Initiatives</div>
                  <div className="text-xl font-extrabold text-emerald-300 mt-1">
                    {allProjects.length}
                  </div>
                </div>

                <div className="p-3.5 bg-white/5 rounded-xl border border-white/10">
                  <div className="text-[10px] text-stone-300 uppercase font-semibold">Beneficiaries Targeted</div>
                  <div className="text-xl font-extrabold text-white mt-1">
                    {(stats?.totalBeneficiaries || 0).toLocaleString()}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="p-3.5 bg-purple-950/80 border border-purple-500 rounded-xl">
                  <div className="text-[10px] text-purple-300 uppercase font-semibold">Head Final Acceptance</div>
                  <div className="text-xl font-extrabold text-purple-300 mt-1">
                    {pendingHeadApprovals.length}
                  </div>
                </div>

                <div className="p-3.5 bg-white/5 rounded-xl border border-white/10">
                  <div className="text-[10px] text-stone-300 uppercase font-semibold">Total CSR Capital</div>
                  <div className="text-xl font-extrabold text-emerald-400 mt-1">
                    ₹{((stats?.totalPledged || 0) / 10000000).toFixed(2)} Cr
                  </div>
                </div>

                <div className="p-3.5 bg-white/5 rounded-xl border border-white/10">
                  <div className="text-[10px] text-stone-300 uppercase font-semibold">Verified NGOs</div>
                  <div className="text-xl font-extrabold text-white mt-1">
                    {stats?.verifiedNgos || 0}
                  </div>
                </div>

                <div className="p-3.5 bg-white/5 rounded-xl border border-white/10">
                  <div className="text-[10px] text-stone-300 uppercase font-semibold">Verified Corporates</div>
                  <div className="text-xl font-extrabold text-white mt-1">
                    {stats?.verifiedCorporates || 4}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Tab Controls - Strictly Rendered by Role */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          
          {/* Head Admin: Final Acceptance Queue */}
          {isHeadAdmin && (
            <button
              id="tab-head-acceptance"
              onClick={() => setActiveTab('head_acceptance')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
                activeTab === 'head_acceptance'
                  ? 'bg-purple-700 text-white shadow-xs'
                  : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
              }`}
            >
              <Award className="w-4 h-4 text-amber-300" />
              <span>Head Admin Final Acceptance Queue</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'head_acceptance' ? 'bg-purple-900 text-purple-200' : 'bg-purple-100 text-purple-800'
              }`}>
                {pendingHeadApprovals.length}
              </span>
            </button>
          )}

          {/* NGO Verification Desk (NGO Admin & Head Admin ONLY) */}
          {(isNgoAdmin || isHeadAdmin) && (
            <button
              id="tab-ngo-queue"
              onClick={() => setActiveTab('ngo_queue')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
                activeTab === 'ngo_queue'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
              }`}
            >
              <HeartHandshake className="w-4 h-4" />
              <span>NGO Verification Desk</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'ngo_queue' ? 'bg-emerald-900 text-emerald-200' : 'bg-emerald-100 text-emerald-800'
              }`}>
                {pendingNgos.length}
              </span>
            </button>
          )}

          {/* Corporate Verification Desk (Corporate Admin & Head Admin ONLY) */}
          {(isCorpAdmin || isHeadAdmin) && (
            <button
              id="tab-corp-queue"
              onClick={() => setActiveTab('corporate_queue')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
                activeTab === 'corporate_queue'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Corporate Verification Desk</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'corporate_queue' ? 'bg-blue-900 text-blue-200' : 'bg-blue-100 text-blue-800'
              }`}>
                {pendingCorporates.length}
              </span>
            </button>
          )}

          {/* Directory Tab */}
          <button
            id="tab-all-orgs"
            onClick={() => setActiveTab('all_orgs')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
              activeTab === 'all_orgs'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>
              {isCorpAdmin 
                ? `Corporate Directory (${allOrganizations.length})` 
                : isNgoAdmin 
                ? `NGO Directory (${allOrganizations.length})` 
                : `All Organizations Directory (${allOrganizations.length})`}
            </span>
          </button>

          {/* NGO Initiatives Moderation (NGO Admin & Head Admin ONLY - Corporate Admin NEVER sees this) */}
          {(isNgoAdmin || isHeadAdmin) && (
            <button
              id="tab-initiatives"
              onClick={() => setActiveTab('initiatives')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
                activeTab === 'initiatives'
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
              }`}
            >
              <Star className="w-4 h-4" />
              <span>Initiatives Moderation ({allProjects.length})</span>
            </button>
          )}

          {/* Analytics Tab */}
          <button
            id="tab-analytics"
            onClick={() => setActiveTab('analytics')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
              activeTab === 'analytics'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>{isCorpAdmin ? 'Corporate CSR Allocations' : 'Statutory Analytics'}</span>
          </button>

        </div>

        {/* TAB: HEAD ADMIN FINAL ACCEPTANCE QUEUE (Head Admin ONLY) */}
        {isHeadAdmin && activeTab === 'head_acceptance' && (
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-6 border-b border-stone-100 bg-stone-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2">
                  <Award className="w-5 h-5 text-purple-700" />
                  <h3 className="font-bold text-stone-900 text-base">
                    Head Admin Final Preview & Acceptance Queue
                  </h3>
                </div>
                <p className="text-xs text-stone-500 mt-1">
                  Organizations pre-vetted by NGO Admin (Pooja Sengupta) and Corporate Admin (Harish Vardhan) awaiting final regulatory acceptance by Dr. Vikramaditya Sharma.
                </p>
              </div>
            </div>

            {pendingHeadApprovals.length === 0 ? (
              <div className="p-16 text-center">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="font-bold text-stone-900 text-sm">Final Acceptance Queue is Clear</h4>
                <p className="text-xs text-stone-500 max-w-md mx-auto mt-1">
                  All organizations vetted by the NGO and Corporate departments have received apex statutory acceptance.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {pendingHeadApprovals.map((org) => (
                  <div key={org.id} className="p-6 hover:bg-stone-50/50 transition-colors">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                      
                      <div className="space-y-3 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-md ${
                            org.type === 'ngo' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            {org.type === 'ngo' ? 'NGO Partner' : 'Corporate Company'}
                          </span>
                          <h4 className="font-bold text-stone-900 text-lg">{org.name}</h4>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-200 flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-purple-600" />
                            <span>Awaiting Head Acceptance</span>
                          </span>
                        </div>

                        {/* Departmental Vetting Recommendation */}
                        <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200/80 text-xs">
                          <div className="flex items-center space-x-2 text-purple-900 font-bold mb-1">
                            <UserCheck className="w-4 h-4 text-purple-700" />
                            <span>Stage-1 Departmental Endorsement</span>
                          </div>
                          <p className="text-purple-950 leading-relaxed font-medium">
                            &ldquo;{org.stage1Notes || 'Verified statutory credentials and recommended for Head Admin final acceptance.'}&rdquo;
                          </p>
                          <div className="mt-2 text-[11px] text-purple-700 flex flex-wrap items-center gap-3">
                            <span>Vetted by: <strong>{org.stage1ApprovedByName || (org.type === 'ngo' ? 'Pooja Sengupta (NGO Approving Admin)' : 'Harish Vardhan (Corporate Approving Admin)')}</strong></span>
                            <span>•</span>
                            <span>Date: {org.stage1ApprovedAt ? new Date(org.stage1ApprovedAt).toLocaleDateString() : 'Recent'}</span>
                          </div>
                        </div>

                        <p className="text-xs text-stone-600 leading-relaxed">
                          {org.description || 'Statutory applicant under Ministry of Corporate Affairs CSR Connect platform.'}
                        </p>

                        {/* Credentials Data Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                          {org.type === 'ngo' ? (
                            <>
                              <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                                <span className="text-[10px] text-stone-400 block font-medium">NITI Darpan ID</span>
                                <span className="font-bold text-stone-800">{org.darpanId || 'Verified'}</span>
                              </div>
                              <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                                <span className="text-[10px] text-stone-400 block font-medium">MCA Form CSR-1</span>
                                <span className="font-bold text-stone-800">{org.csr1Number || 'CSR00012984'}</span>
                              </div>
                              <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                                <span className="text-[10px] text-stone-400 block font-medium">Section 80G Order</span>
                                <span className="font-bold text-stone-800">{org.taxExemption80g || 'Active'}</span>
                              </div>
                              <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                                <span className="text-[10px] text-stone-400 block font-medium">State / Region</span>
                                <span className="font-bold text-stone-800">{org.state}</span>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                                <span className="text-[10px] text-stone-400 block font-medium">Corporate CIN</span>
                                <span className="font-bold text-stone-800">{org.cin || 'U64200DL2018PLC339841'}</span>
                              </div>
                              <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                                <span className="text-[10px] text-stone-400 block font-medium">RoC Jurisdiction</span>
                                <span className="font-bold text-stone-800">{org.rocLocation || 'RoC New Delhi'}</span>
                              </div>
                              <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                                <span className="text-[10px] text-stone-400 block font-medium">CSR Committee</span>
                                <span className="font-bold text-stone-800">Constituted under Sec 135</span>
                              </div>
                              <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                                <span className="text-[10px] text-stone-400 block font-medium">Headquarters</span>
                                <span className="font-bold text-stone-800">{org.state}</span>
                              </div>
                            </>
                          )}
                        </div>

                        {/* Uploaded Documents */}
                        {org.documents && org.documents.length > 0 && (
                          <div className="pt-1">
                            <span className="text-[11px] font-semibold text-stone-500 block mb-1">Attached Verification Records:</span>
                            <div className="flex flex-wrap gap-2">
                              {org.documents.map((d: any) => (
                                <a
                                  key={d.id}
                                  href={d.fileUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-2.5 py-1 text-[11px] font-medium bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg border border-stone-200 flex items-center space-x-1 transition-colors"
                                >
                                  <FileText className="w-3 h-3 text-stone-500" />
                                  <span>{d.fileName}</span>
                                  <ExternalLink className="w-2.5 h-2.5 ml-1 text-stone-400" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Action Controls */}
                      <div className="flex flex-col sm:flex-row lg:flex-col items-stretch lg:items-end space-y-2.5 shrink-0">
                        <button
                          onClick={() => {
                            setPreviewOrg(org);
                            setHeadNotes('');
                            setIsRejectMode(false);
                          }}
                          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-purple-700 hover:bg-purple-800 text-white shadow-xs transition-colors flex items-center justify-center space-x-1.5"
                        >
                          <Eye className="w-4 h-4" />
                          <span>Final Preview & Accept</span>
                        </button>

                        <button
                          onClick={() => handleHeadFinalAccept(org.id, org.name)}
                          disabled={actionLoading === org.id}
                          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs transition-colors flex items-center justify-center space-x-1.5"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Quick Grant Acceptance</span>
                        </button>
                      </div>

                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: NGO VERIFICATION DESK (NGO Admin & Head Admin ONLY) */}
        {(isNgoAdmin || isHeadAdmin) && activeTab === 'ngo_queue' && (
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-6 border-b border-stone-100 bg-stone-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2">
                  <HeartHandshake className="w-5 h-5 text-emerald-700" />
                  <h3 className="font-bold text-stone-900 text-base">NGO Verification Desk (Stage 1)</h3>
                </div>
                <p className="text-xs text-stone-500 mt-1">
                  NITI Aayog Darpan Division • Approvals here authenticate Darpan ID & Form CSR-1, then escalate to Head Admin for Final Acceptance.
                </p>
              </div>

              <div className="flex items-center space-x-2 bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>NGO Officer: Pooja Sengupta</span>
              </div>
            </div>

            {pendingNgos.length === 0 ? (
              <div className="p-16 text-center">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="font-bold text-stone-900 text-sm">No Pending Stage-1 NGOs</h4>
                <p className="text-xs text-stone-500 max-w-md mx-auto mt-1">
                  All NGO registration applications have been audited and forwarded to Head Admin.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {pendingNgos.map((ngo) => (
                  <div key={ngo.id} className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="space-y-2.5 max-w-2xl">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-bold text-stone-900 text-base">{ngo.name}</h4>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                          Pending Stage 1 Audit
                        </span>
                      </div>

                      <p className="text-xs text-stone-600 leading-relaxed">
                        {ngo.description || 'Grassroots non-profit organization requesting official NGO accreditation.'}
                      </p>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs pt-1">
                        <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100">
                          <span className="text-[10px] text-stone-400 block font-medium">NITI Aayog Darpan ID</span>
                          <span className="font-bold text-stone-800">{ngo.darpanId || 'Submitted for Audit'}</span>
                        </div>

                        <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100">
                          <span className="text-[10px] text-stone-400 block font-medium">MCA Form CSR-1 No.</span>
                          <span className="font-bold text-stone-800">{ngo.csr1Number || 'Submitted for Audit'}</span>
                        </div>

                        <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100">
                          <span className="text-[10px] text-stone-400 block font-medium">State / Region</span>
                          <span className="font-bold text-stone-800">{ngo.state}</span>
                        </div>
                      </div>

                      {ngo.documents && ngo.documents.length > 0 && (
                        <div className="pt-1">
                          <span className="text-[11px] font-semibold text-stone-500 block mb-1">Uploaded Proofs:</span>
                          <div className="flex flex-wrap gap-2">
                            {ngo.documents.map((d: any) => (
                              <a
                                key={d.id}
                                href={d.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1 text-[11px] font-medium bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg border border-stone-200 flex items-center space-x-1"
                              >
                                <FileText className="w-3 h-3 text-stone-500" />
                                <span>{d.fileName}</span>
                                <ExternalLink className="w-2.5 h-2.5 ml-1 text-stone-400" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-3 shrink-0">
                      <button
                        onClick={() => handleRejectNgoStage1(ngo.id, ngo.name)}
                        disabled={actionLoading === ngo.id}
                        className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-rose-50 text-rose-600 border border-stone-200 transition-colors"
                      >
                        Reject
                      </button>

                      <button
                        onClick={() => handleVerifyNgoStage1(ngo.id, ngo.name)}
                        disabled={actionLoading === ngo.id}
                        className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs transition-colors flex items-center space-x-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approve & Forward to Head Admin</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: CORPORATE VERIFICATION DESK (Corporate Admin & Head Admin ONLY) */}
        {(isCorpAdmin || isHeadAdmin) && activeTab === 'corporate_queue' && (
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-6 border-b border-stone-100 bg-stone-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2">
                  <Building2 className="w-5 h-5 text-blue-700" />
                  <h3 className="font-bold text-stone-900 text-base">Corporate Verification Desk (Stage 1)</h3>
                </div>
                <p className="text-xs text-stone-500 mt-1">
                  MCA Corporate Registrar Division • Approvals here authenticate Corporate CIN & Section 135 compliance, then escalate to Head Admin for Final Acceptance.
                </p>
              </div>

              <div className="flex items-center space-x-2 bg-blue-50 text-blue-800 border border-blue-200 px-3 py-1.5 rounded-xl text-xs font-semibold">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>Corporate Officer: Harish Vardhan</span>
              </div>
            </div>

            {pendingCorporates.length === 0 ? (
              <div className="p-16 text-center">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="font-bold text-stone-900 text-sm">No Pending Stage-1 Corporates</h4>
                <p className="text-xs text-stone-500 max-w-md mx-auto mt-1">
                  All corporate registration applications have been audited and forwarded to Head Admin.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {pendingCorporates.map((corp) => (
                  <div key={corp.id} className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="space-y-2.5 max-w-2xl">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-bold text-stone-900 text-base">{corp.name}</h4>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-800">
                          Pending Corporate Audit
                        </span>
                      </div>

                      <p className="text-xs text-stone-600 leading-relaxed">
                        {corp.description || 'Statutory Section 135 corporate CSR contributor entity.'}
                      </p>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs pt-1">
                        <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100">
                          <span className="text-[10px] text-stone-400 block font-medium">Corporate CIN</span>
                          <span className="font-bold text-stone-800">{corp.cin || 'L28920MH1945PLC004520'}</span>
                        </div>

                        <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100">
                          <span className="text-[10px] text-stone-400 block font-medium">RoC Jurisdiction</span>
                          <span className="font-bold text-stone-800">{corp.rocLocation || 'RoC Mumbai'}</span>
                        </div>

                        <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100">
                          <span className="text-[10px] text-stone-400 block font-medium">State / Region</span>
                          <span className="font-bold text-stone-800">{corp.state}</span>
                        </div>
                      </div>

                      {corp.documents && corp.documents.length > 0 && (
                        <div className="pt-1">
                          <span className="text-[11px] font-semibold text-stone-500 block mb-1">Attached Filings:</span>
                          <div className="flex flex-wrap gap-2">
                            {corp.documents.map((d: any) => (
                              <a
                                key={d.id}
                                href={d.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1 text-[11px] font-medium bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg border border-stone-200 flex items-center space-x-1"
                              >
                                <FileText className="w-3 h-3 text-stone-500" />
                                <span>{d.fileName}</span>
                                <ExternalLink className="w-2.5 h-2.5 ml-1 text-stone-400" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-3 shrink-0">
                      <button
                        onClick={() => handleRejectCorpStage1(corp.id, corp.name)}
                        disabled={actionLoading === corp.id}
                        className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-rose-50 text-rose-600 border border-stone-200 transition-colors"
                      >
                        Reject
                      </button>

                      <button
                        onClick={() => handleVerifyCorpStage1(corp.id, corp.name)}
                        disabled={actionLoading === corp.id}
                        className="px-5 py-2.5 rounded-xl text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white shadow-xs transition-colors flex items-center space-x-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approve & Forward to Head Admin</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: DIRECTORY (Filtered strictly to Corporate only for Corp Admin, NGO only for NGO Admin, or All for Head Admin) */}
        {activeTab === 'all_orgs' && (
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-6 border-b border-stone-100 bg-stone-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-stone-900 text-base">
                  {isCorpAdmin 
                    ? 'Registered Corporate Entities Register' 
                    : isNgoAdmin 
                    ? 'Registered NGO Entities Register' 
                    : 'All Organizations Directory'}
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  {isCorpAdmin
                    ? 'Exclusively displays corporate companies under Section 135 jurisdiction with audit trails.'
                    : isNgoAdmin
                    ? 'Exclusively displays non-profit organizations under NITI Darpan jurisdiction with audit trails.'
                    : 'Complete register of all NGOs and Corporates across India.'}
                </p>
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search by name, state, ${isCorpAdmin ? 'CIN...' : 'Darpan ID...'}`}
                  className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>

            <div className="divide-y divide-stone-100">
              {filteredOrgs.length === 0 ? (
                <div className="p-12 text-center text-xs text-stone-500">
                  No organizations found matching search criteria.
                </div>
              ) : (
                filteredOrgs.map((org) => (
                  <div key={org.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                          org.type === 'ngo' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {org.type === 'ngo' ? 'NGO' : 'Corporate'}
                        </span>
                        <span className="font-bold text-stone-900 text-sm">{org.name}</span>
                        
                        {org.verificationStatus === 'verified' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center space-x-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Fully Verified & Active</span>
                          </span>
                        )}

                        {org.verificationStatus === 'pending_head_approval' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200 flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-purple-600" />
                            <span>Vetted • Awaiting Head Acceptance</span>
                          </span>
                        )}

                        {org.verificationStatus === 'pending' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-amber-600" />
                            <span>Pending Stage 1</span>
                          </span>
                        )}

                        {org.verificationStatus === 'rejected' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 flex items-center space-x-1">
                            <XCircle className="w-3 h-3 text-rose-600" />
                            <span>Rejected</span>
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-stone-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>State: <strong>{org.state}</strong></span>
                        <span>•</span>
                        <span>{org.type === 'ngo' ? `Darpan ID: ${org.darpanId || 'N/A'}` : `CIN: ${org.cin || 'N/A'}`}</span>
                        {org.stage1ApprovedByName && (
                          <>
                            <span>•</span>
                            <span className="text-stone-700">Stage 1 Vetted by: <strong>{org.stage1ApprovedByName}</strong></span>
                          </>
                        )}
                        {org.headApprovedByName && (
                          <>
                            <span>•</span>
                            <span className="text-purple-700 font-semibold">Head Accepted by: <strong>{org.headApprovedByName}</strong></span>
                          </>
                        )}
                      </div>
                    </div>

                    {org.verificationStatus === 'pending_head_approval' && isHeadAdmin && (
                      <button
                        onClick={() => {
                          setPreviewOrg(org);
                          setHeadNotes('');
                          setIsRejectMode(false);
                        }}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-700 hover:bg-purple-800 text-white transition-colors shrink-0"
                      >
                        Final Preview & Accept
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB: INITIATIVES MODERATION (NGO Admin & Head Admin ONLY - Corporate Admin NEVER sees this) */}
        {(isNgoAdmin || isHeadAdmin) && activeTab === 'initiatives' && (
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-5 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-base">NGO Developmental Initiatives Register</h3>
              <p className="text-xs text-stone-500">Feature compliant NGO initiatives on the platform or suspend fraudulent listings</p>
            </div>

            <div className="divide-y divide-stone-100">
              {allProjects.map((proj) => (
                <div key={proj.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1 max-w-xl">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-stone-900 text-sm">{proj.title}</span>
                      {proj.isFeatured && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200 flex items-center space-x-1">
                          <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                          <span>Featured</span>
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-stone-600 flex items-center space-x-3">
                      <span>NGO: <strong>{proj.ngoName}</strong></span>
                      <span>•</span>
                      <span>Target: ₹{(proj.targetBudget / 100000).toFixed(1)}L</span>
                      <span>•</span>
                      <span>State: {proj.state}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => handleToggleFeatured(proj)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1 ${
                        proj.isFeatured
                          ? 'bg-amber-100 text-amber-900 border border-amber-200'
                          : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                      <span>{proj.isFeatured ? 'Unfeature' : 'Feature on Home'}</span>
                    </button>

                    <button
                      onClick={() => onNavigate('project-detail', proj.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-stone-700 hover:bg-stone-100 border border-stone-200"
                    >
                      Inspect
                    </button>

                    {proj.status === 'active' ? (
                      <button
                        onClick={() => handleModerateStatus(proj.id, 'suspended')}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200"
                      >
                        Suspend
                      </button>
                    ) : (
                      <button
                        onClick={() => handleModerateStatus(proj.id, 'active')}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200"
                      >
                        Activate
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: STATUTORY / CORPORATE ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs">
            <h3 className="font-bold text-stone-900 text-base mb-1">
              {isCorpAdmin ? 'Corporate CSR Capital Allocations by Pillar' : 'Schedule VII Developmental Pillars Analytics'}
            </h3>
            <p className="text-xs text-stone-500 mb-6">
              {isCorpAdmin 
                ? 'Corporate Section 135 capital commitments mapped to Schedule VII priorities across India' 
                : 'Aggregate CSR disbursements across developmental pillars'}
            </p>

            <div className="space-y-4">
              {categories.map((cat) => {
                const catProjects = allProjects.filter(p => p.categoryId === cat.id);
                const catPledged = catProjects.reduce((s, p) => s + p.raisedAmount, 0);
                const maxPledged = 10000000;
                const pct = Math.min(100, Math.round((catPledged / maxPledged) * 100));

                return (
                  <div key={cat.id} className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <div className="font-semibold text-stone-900">
                        <span className="text-emerald-700 font-bold mr-1.5">{cat.scheduleItem}</span>
                        <span>{cat.name}</span>
                      </div>
                      <div className="text-stone-600 font-bold">
                        ₹{(catPledged / 100000).toFixed(1)} Lakhs ({catProjects.length} initiatives)
                      </div>
                    </div>
                    
                    <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all"
                        style={{ width: `${Math.max(5, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>

      {/* HEAD ADMIN FINAL PREVIEW & ACCEPTANCE MODAL (Head Admin ONLY) */}
      {previewOrg && isHeadAdmin && (
        <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-stone-200 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-stone-100 pb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-stone-900 text-lg">Final Statutory Acceptance Review</h3>
                  <p className="text-xs text-stone-500">
                    Dr. Vikramaditya Sharma • Director General & Head of Regulatory Council
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPreviewOrg(null)}
                className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-100"
              >
                ✕
              </button>
            </div>

            {/* Entity Snapshot */}
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-stone-900">{previewOrg.name}</span>
                <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded ${
                  previewOrg.type === 'ngo' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                }`}>
                  {previewOrg.type === 'ngo' ? 'NGO Partner' : 'Corporate Company'}
                </span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">{previewOrg.description}</p>
            </div>

            {/* Stage-1 Audit Rationale Display */}
            <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-purple-950 flex items-center space-x-1.5">
                  <UserCheck className="w-4 h-4 text-purple-700" />
                  <span>Stage-1 Departmental Endorsement</span>
                </span>
                <span className="text-[10px] font-semibold text-purple-700">
                  {previewOrg.stage1ApprovedByName || (previewOrg.type === 'ngo' ? 'Pooja Sengupta (NGO Approver)' : 'Harish Vardhan (Corp Approver)')}
                </span>
              </div>
              <p className="text-purple-900 italic leading-relaxed">
                &ldquo;{previewOrg.stage1Notes || 'Verified statutory registration credentials and recommended for Head Admin final acceptance.'}&rdquo;
              </p>
            </div>

            {/* Attached Statutory Proofs */}
            {previewOrg.documents && previewOrg.documents.length > 0 && (
              <div>
                <span className="text-xs font-bold text-stone-700 block mb-2">Compliance Dossier Files:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {previewOrg.documents.map((d: any) => (
                    <a
                      key={d.id}
                      href={d.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3 rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200 text-xs flex items-center justify-between transition-colors"
                    >
                      <div className="flex items-center space-x-2 truncate">
                        <FileText className="w-4 h-4 text-stone-500 shrink-0" />
                        <span className="font-medium text-stone-800 truncate">{d.fileName}</span>
                      </div>
                      <ExternalLink className="w-3 h-3 text-stone-400 shrink-0 ml-1" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Head Admin Acceptance Notes Field */}
            {!isRejectMode ? (
              <div className="space-y-2">
                <label className="text-xs font-bold text-stone-700 block">
                  Apex Regulatory Council Acceptance Notes (Optional):
                </label>
                <textarea
                  value={headNotes}
                  onChange={(e) => setHeadNotes(e.target.value)}
                  placeholder="e.g. Apex statutory review completed. Final acceptance granted for CSR Connect platform operations."
                  rows={2}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <label className="text-xs font-bold text-rose-700 block">
                  Statutory Rejection Rationale (Required):
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Specify statutory discrepancy or compliance violation..."
                  rows={2}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-rose-50/40"
                />
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-stone-100">
              {!isRejectMode ? (
                <>
                  <button
                    onClick={() => setIsRejectMode(true)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-stone-200 transition-colors"
                  >
                    Reject with Objections
                  </button>

                  <div className="flex items-center space-x-2 w-full sm:w-auto">
                    <button
                      onClick={() => setPreviewOrg(null)}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleHeadFinalAccept(previewOrg.id, previewOrg.name)}
                      disabled={actionLoading === previewOrg.id}
                      className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold bg-purple-700 hover:bg-purple-800 text-white shadow-xs transition-colors flex items-center justify-center space-x-1.5"
                    >
                      <Award className="w-4 h-4 text-amber-300" />
                      <span>Grant Final Acceptance</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setIsRejectMode(false)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    onClick={() => handleHeadFinalReject(previewOrg.id, previewOrg.name)}
                    disabled={actionLoading === previewOrg.id}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors"
                  >
                    Confirm Rejection
                  </button>
                </>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
