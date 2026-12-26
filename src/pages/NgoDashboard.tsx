import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  HeartHandshake, 
  Plus, 
  ShieldCheck, 
  Clock, 
  AlertCircle, 
  CheckCircle2, 
  FileText, 
  Building2, 
  Upload, 
  DollarSign, 
  Calendar,
  Layers,
  Check,
  X as CloseIcon,
  Eye
} from 'lucide-react';
import { Project, Pledge, DocumentRecord, Category } from '../types';
import { api } from '../api';
import { CreateProjectModal } from '../components/CreateProjectModal';
import { AddMilestoneModal } from '../components/AddMilestoneModal';
import { AddImpactReportModal } from '../components/AddImpactReportModal';
import { VerificationDocModal } from '../components/VerificationDocModal';
import { useToast } from '../context/ToastContext';

interface NgoDashboardProps {
  onNavigate: (view: string, id?: string) => void;
  categories: Category[];
}

export const NgoDashboard: React.FC<NgoDashboardProps> = ({ onNavigate, categories }) => {
  const { user, organization, refreshProfile, quickLogin } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();

  const [activeTab, setActiveTab] = useState<'projects' | 'pledges' | 'compliance'>('projects');
  const [projects, setProjects] = useState<Project[]>([]);
  const [pledges, setPledges] = useState<Pledge[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDocOpen, setIsDocOpen] = useState(false);
  const [activeMilestoneProjectId, setActiveMilestoneProjectId] = useState<string | null>(null);
  const [activeImpactProjectId, setActiveImpactProjectId] = useState<string | null>(null);

  // Action state for pledge response
  const [pledgeActionLoading, setPledgeActionLoading] = useState<string | null>(null);
  const [ngoNoteInput, setNgoNoteInput] = useState<Record<string, string>>({});

  const loadData = async () => {
    if (!organization?.id) return;
    setLoading(true);
    try {
      const [projRes, pledgeRes, orgRes] = await Promise.all([
        api.projects.list({ ngoId: organization.id, status: 'all' }),
        api.pledges.list(),
        api.organizations.get(organization.id)
      ]);
      setProjects(projRes.projects);
      setPledges(pledgeRes.pledges);
      setDocuments(orgRes.documents || []);
    } catch (err) {
      console.error('Error loading NGO dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [organization?.id]);

  const handlePledgeStatus = async (pledgeId: string, status: 'accepted' | 'rejected') => {
    setPledgeActionLoading(pledgeId);
    try {
      const note = ngoNoteInput[pledgeId] || (status === 'accepted' ? 'MoU acknowledged. Ready for disbursement.' : 'Pledge declined.');
      await api.pledges.updateStatus(pledgeId, status, note);
      toastSuccess(
        status === 'accepted' ? 'Pledge Accepted' : 'Pledge Declined',
        status === 'accepted' ? 'Corporate donor can now disburse funds into escrow.' : 'The commitment has been marked as declined.'
      );
      await loadData();
    } catch (err: any) {
      toastError('Update Failed', err.message || 'Failed to update pledge status');
    } finally {
      setPledgeActionLoading(null);
    }
  };

  const totalTarget = projects.reduce((s, p) => s + p.targetBudget, 0);
  const totalRaised = projects.reduce((s, p) => s + p.raisedAmount, 0);

  if (user?.role !== 'ngo') {
    return (
      <div className="min-h-screen bg-transparent py-16">
        <div className="max-w-xl mx-auto px-4 text-center">
          <div className="bg-white rounded-3xl border border-stone-200 shadow-xs p-8">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-stone-900">NGO Partner Portal</h2>
            <p className="text-sm text-stone-600 mt-2 leading-relaxed">
              This portal is designed for registered NGOs and Non-Profits to list developmental projects, submit Form CSR-1 & 12A/80G documents, and receive corporate CSR disbursements.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
              <button
                onClick={() => quickLogin?.('contact@akshayapatra.org')}
                className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
              >
                Sign In as Verified NGO (Akshaya Patra)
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

  return (
    <div className="min-h-screen bg-stone-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Verification Status Banner */}
        {organization?.verificationStatus === 'verified' ? (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="font-bold text-emerald-950 text-sm">{organization.name}</h2>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-200 text-emerald-900">
                    Verified NGO
                  </span>
                </div>
                <div className="text-xs text-emerald-800 flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5">
                  <span>Darpan ID: <strong>{organization.darpanId || 'Verified'}</strong></span>
                  <span>•</span>
                  <span>Form CSR-1: <strong>{organization.csr1Number || 'Registered'}</strong></span>
                  <span>•</span>
                  <span>80G / 12A: <strong>Active</strong></span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsDocOpen(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-emerald-800 border border-emerald-300 hover:bg-emerald-100 transition-colors shrink-0 flex items-center space-x-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Add Documents</span>
            </button>
          </div>
        ) : organization?.verificationStatus === 'pending' ? (
          <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="font-bold text-amber-950 text-sm">{organization?.name}</h2>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-200 text-amber-900">
                    Verification In Progress
                  </span>
                </div>
                <p className="text-xs text-amber-800 mt-0.5">
                  Your regulatory documents are currently being inspected by our CSR compliance administration.
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsDocOpen(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors shrink-0 flex items-center space-x-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Proofs</span>
            </button>
          </div>
        ) : (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <AlertCircle className="w-6 h-6 text-rose-600" />
              <div>
                <h4 className="text-xs font-bold text-rose-950">Verification Action Required</h4>
                <p className="text-xs text-rose-700">{organization?.rejectionReason || 'Please resubmit your valid MCA CSR-1 or Darpan credentials.'}</p>
              </div>
            </div>
            <button
              onClick={() => setIsDocOpen(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700"
            >
              Re-upload Proof
            </button>
          </div>
        )}

        {/* Dashboard Top Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs">
            <div className="text-xs text-stone-500 font-medium">Published Initiatives</div>
            <div className="text-2xl font-bold text-stone-900 mt-1">{projects.length}</div>
            <div className="text-[11px] text-stone-400 mt-0.5">Under Schedule VII</div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs">
            <div className="text-xs text-stone-500 font-medium">CSR Capital Raised</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">
              ₹{(totalRaised / 100000).toFixed(1)}L
            </div>
            <div className="text-[11px] text-stone-400 mt-0.5">Goal: ₹{(totalTarget / 100000).toFixed(1)}L</div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs">
            <div className="text-xs text-stone-500 font-medium">Corporate Pledges</div>
            <div className="text-2xl font-bold text-blue-700 mt-1">{pledges.length}</div>
            <div className="text-[11px] text-stone-400 mt-0.5">
              {pledges.filter(p => p.status === 'disbursed').length} Disbursed
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs">
            <div className="text-xs text-stone-500 font-medium">Beneficiaries Targeted</div>
            <div className="text-2xl font-bold text-amber-700 mt-1">
              {projects.reduce((s, p) => s + (p.expectedBeneficiaries || 0), 0).toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-stone-400 mt-0.5">On-ground capacity</div>
          </div>
        </div>

        {/* Navigation Tabs and Header Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-stone-200 pb-4 mb-6 gap-4">
          <div className="flex space-x-2">
            <button
              onClick={() => setActiveTab('projects')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'projects'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
              }`}
            >
              My Initiatives ({projects.length})
            </button>

            <button
              onClick={() => setActiveTab('pledges')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors relative ${
                activeTab === 'pledges'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
              }`}
            >
              Incoming Pledges ({pledges.length})
              {pledges.some(p => p.status === 'pledged') && (
                <span className="ml-1.5 w-2 h-2 rounded-full bg-amber-400 inline-block animate-ping"></span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('compliance')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'compliance'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
              }`}
            >
              Compliance & Audit ({documents.length})
            </button>
          </div>

          <div className="flex items-center space-x-3">
            <button
              id="ngo-create-project-btn"
              onClick={() => setIsCreateOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs transition-colors flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Initiative</span>
            </button>
          </div>
        </div>

        {/* Tab 1: My Initiatives */}
        {activeTab === 'projects' && (
          <div>
            {projects.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-stone-200">
                <HeartHandshake className="w-12 h-12 text-stone-300 mx-auto mb-3" />
                <h3 className="font-bold text-stone-800 text-base">No CSR initiatives listed yet</h3>
                <p className="text-xs text-stone-500 max-w-md mx-auto mt-1 mb-5">
                  Publish an initiative aligned with India Schedule VII to make it discoverable by corporates seeking to fulfill their statutory spending.
                </p>
                <button
                  onClick={() => setIsCreateOpen(true)}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800"
                >
                  Create Your First Project
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map((p) => {
                  const pct = p.targetBudget > 0 ? Math.min(100, Math.round((p.raisedAmount / p.targetBudget) * 100)) : 0;
                  return (
                    <div
                      key={p.id}
                      className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs hover:border-emerald-500 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="h-36 w-full bg-stone-100 relative overflow-hidden">
                          <img src={p.coverImage} alt={p.title} className="w-full h-full object-cover" />
                          <div className="absolute top-2.5 left-2.5">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/95 text-stone-900 shadow-xs">
                              {p.state}
                            </span>
                          </div>
                          <div className="absolute top-2.5 right-2.5">
                            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              p.status === 'active' ? 'bg-emerald-600 text-white' :
                              p.status === 'funded' ? 'bg-blue-600 text-white' :
                              p.status === 'pending_approval' ? 'bg-amber-500 text-white' :
                              'bg-stone-600 text-white'
                            }`}>
                              {p.status.replace('_', ' ')}
                            </span>
                          </div>
                        </div>

                        <div className="p-5">
                          <h3 className="font-bold text-stone-900 text-sm leading-snug line-clamp-2">
                            {p.title}
                          </h3>
                          <p className="text-xs text-stone-500 line-clamp-2 mt-1.5">
                            {p.summary}
                          </p>

                          <div className="mt-4 pt-3 border-t border-stone-100 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-stone-900">₹{(p.raisedAmount / 100000).toFixed(1)}L Raised</span>
                              <span className="text-stone-500">Goal: ₹{(p.targetBudget / 100000).toFixed(1)}L</span>
                            </div>
                            <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 bg-stone-50 border-t border-stone-100 flex items-center justify-between gap-2">
                        <button
                          onClick={() => onNavigate('project-detail', p.id)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-700 hover:bg-white border border-transparent hover:border-stone-200 transition-colors flex items-center space-x-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>

                        <div className="flex items-center space-x-1.5">
                          <button
                            onClick={() => setActiveMilestoneProjectId(p.id)}
                            className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 transition-colors"
                            title="Add execution milestone"
                          >
                            + Milestone
                          </button>
                          <button
                            onClick={() => setActiveImpactProjectId(p.id)}
                            className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 transition-colors"
                            title="Submit quarterly report"
                          >
                            + Report
                          </button>
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Incoming Pledges */}
        {activeTab === 'pledges' && (
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-5 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-sm">Corporate Sponsorship Pledges</h3>
              <p className="text-xs text-stone-500">Manage connections and confirm formal CSR commitments</p>
            </div>

            {pledges.length === 0 ? (
              <div className="p-8 text-center text-xs text-stone-500">
                No corporate fund pledges received yet. Ensure your initiative listings highlight clear milestone outcomes.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {pledges.map((pl) => (
                  <div key={pl.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-stone-900">{pl.corporateName}</span>
                        <span className="text-[10px] text-stone-400">•</span>
                        <span className="text-xs text-stone-500">{pl.csrCycle || 'FY 2025-26'}</span>
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          pl.status === 'disbursed' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                          pl.status === 'accepted' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                          pl.status === 'pledged' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                          'bg-stone-100 text-stone-600'
                        }`}>
                          {pl.status}
                        </span>
                      </div>

                      <div className="text-xs text-stone-700 font-medium">
                        Target Initiative: <strong className="text-stone-900">{pl.projectTitle}</strong>
                      </div>

                      {pl.corporateNotes && (
                        <p className="text-xs text-stone-500 italic bg-stone-50 p-2 rounded-lg border border-stone-100">
                          &quot;{pl.corporateNotes}&quot;
                        </p>
                      )}

                      <div className="text-[11px] text-stone-400">
                        Agreement Ref: {pl.agreementReference || 'Pending MoU'} • Pledged on {new Date(pl.createdAt).toLocaleDateString('en-IN')}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-end sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 shrink-0">
                      <div className="text-right sm:mr-2">
                        <div className="text-xs text-stone-400 uppercase tracking-wider font-semibold">Pledge Amount</div>
                        <div className="text-base font-extrabold text-stone-900">
                          ₹{pl.amount.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[10px] text-emerald-700 font-medium">
                          {(pl.amount / 100000).toFixed(1)} Lakhs
                        </div>
                      </div>

                      {pl.status === 'pledged' && (
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handlePledgeStatus(pl.id, 'accepted')}
                            disabled={pledgeActionLoading === pl.id}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors flex items-center space-x-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Accept</span>
                          </button>
                          <button
                            onClick={() => handlePledgeStatus(pl.id, 'rejected')}
                            disabled={pledgeActionLoading === pl.id}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-rose-600 transition-colors"
                          >
                            Decline
                          </button>
                        </div>
                      )}

                      {pl.status === 'accepted' && (
                        <span className="text-xs text-blue-700 font-semibold bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                          Awaiting Corporate Remittance
                        </span>
                      )}

                      {pl.status === 'disbursed' && (
                        <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Funds Disbursed</span>
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Compliance Documents */}
        {activeTab === 'compliance' && (
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-5 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-stone-900 text-sm">Regulatory Compliance Certificates</h3>
                <p className="text-xs text-stone-500">Government approvals required for Schedule VII eligibility</p>
              </div>
              <button
                onClick={() => setIsDocOpen(true)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white flex items-center space-x-1"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Certificate</span>
              </button>
            </div>

            <div className="divide-y divide-stone-100">
              {documents.map((doc) => (
                <div key={doc.id} className="p-4 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-lg bg-stone-100 text-stone-600 flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-semibold text-stone-900">{doc.fileName}</div>
                      <div className="text-[11px] text-stone-500">
                        Type: <span className="font-medium text-stone-700 uppercase">{doc.documentType.replace('_', ' ')}</span> • Uploaded {new Date(doc.createdAt).toLocaleDateString('en-IN')}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      doc.verificationStatus === 'verified' ? 'bg-emerald-100 text-emerald-800' :
                      doc.verificationStatus === 'rejected' ? 'bg-rose-100 text-rose-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {doc.verificationStatus}
                    </span>
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 rounded border border-stone-200"
                    >
                      View File
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* Modals */}
      <CreateProjectModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        categories={categories}
        onProjectCreated={(newP) => {
          setProjects([newP, ...projects]);
        }}
      />

      <VerificationDocModal
        isOpen={isDocOpen}
        onClose={() => setIsDocOpen(false)}
        organizationId={organization?.id || ''}
        onDocUploaded={(newDoc) => {
          setDocuments([...documents, newDoc]);
        }}
      />

      {activeMilestoneProjectId && (
        <AddMilestoneModal
          isOpen={true}
          onClose={() => setActiveMilestoneProjectId(null)}
          projectId={activeMilestoneProjectId}
          onMilestoneAdded={() => {
            toastSuccess('Milestone Added', 'Project roadmap updated successfully.');
          }}
        />
      )}

      {activeImpactProjectId && (
        <AddImpactReportModal
          isOpen={true}
          onClose={() => setActiveImpactProjectId(null)}
          projectId={activeImpactProjectId}
          onReportSubmitted={() => {
            toastSuccess('Impact Report Submitted', 'Quarterly impact metrics are now published.');
          }}
        />
      )}

    </div>
  );
};
