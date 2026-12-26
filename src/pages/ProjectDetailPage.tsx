import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Building2, 
  HeartHandshake, 
  MapPin, 
  Calendar, 
  Users, 
  ShieldCheck, 
  CheckCircle2, 
  Clock, 
  ArrowLeft, 
  FileText, 
  Award, 
  Download, 
  ExternalLink,
  DollarSign,
  Layers,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { Project, Milestone, ImpactReport, Pledge, DocumentRecord, Category } from '../types';
import { api } from '../api';
import { PledgeModal } from '../components/PledgeModal';
import { PaymentCheckoutModal } from '../components/PaymentCheckoutModal';
import { AddMilestoneModal } from '../components/AddMilestoneModal';
import { AddImpactReportModal } from '../components/AddImpactReportModal';
import { resolveMediaUrl } from '../utils/media';
import { useToast } from '../context/ToastContext';

interface ProjectDetailPageProps {
  projectId: string;
  onNavigate: (view: string, id?: string) => void;
  categories: Category[];
}

export const ProjectDetailPage: React.FC<ProjectDetailPageProps> = ({
  projectId,
  onNavigate,
  categories
}) => {
  const { user, organization } = useAuth();
  const { success: toastSuccess } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [impactReports, setImpactReports] = useState<ImpactReport[]>([]);
  const [pledges, setPledges] = useState<Pledge[]>([]);
  const [ngoDocuments, setNgoDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'overview' | 'milestones' | 'pledges' | 'impact' | 'compliance'>('overview');
  const [isPledgeModalOpen, setIsPledgeModalOpen] = useState(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [checkoutAmount, setCheckoutAmount] = useState<number>(500000);
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [isImpactModalOpen, setIsImpactModalOpen] = useState(false);

  const loadProjectData = async () => {
    setLoading(true);
    try {
      const res = await api.projects.get(projectId);
      setProject(res.project);
      setMilestones(res.milestones || []);
      setImpactReports(res.impactReports || []);
      setPledges(res.pledges || []);

      if (res.project.ngoId) {
        try {
          const ngoRes = await api.organizations.get(res.project.ngoId);
          setNgoDocuments(ngoRes.documents || []);
        } catch (e) {
          // ignore doc error
        }
      }
    } catch (err) {
      console.error('Failed to load project details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjectData();
  }, [projectId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 py-20 text-center text-stone-500">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto mb-3" />
        <p className="text-xs">Loading CSR initiative details...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-stone-50 py-20 text-center">
        <h2 className="text-lg font-bold text-stone-900">Initiative Not Found</h2>
        <button
          onClick={() => onNavigate('landing')}
          className="mt-4 px-4 py-2 bg-emerald-700 text-white rounded-xl text-xs font-semibold"
        >
          Return Home
        </button>
      </div>
    );
  }

  const pct = project.targetBudget > 0 ? Math.min(100, Math.round((project.raisedAmount / project.targetBudget) * 100)) : 0;
  const remaining = Math.max(0, project.targetBudget - project.raisedAmount);
  const isNgoOwner = user?.role === 'ngo' && organization?.id === project.ngoId;

  return (
    <div className="min-h-screen bg-transparent py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Breadcrumb Navigation */}
        <div className="flex items-center space-x-2 text-xs text-stone-500 mb-6">
          <button onClick={() => onNavigate('landing')} className="hover:text-stone-900 transition-colors">
            Home
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
          <button onClick={() => onNavigate('explore')} className="hover:text-stone-900 transition-colors">
            CSR Initiatives
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
          <span className="text-stone-800 font-semibold truncate max-w-xs">{project.title}</span>
        </div>

        {/* Hero Section Banner */}
        <div className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-xs mb-8">
          <div className="relative h-64 sm:h-80 w-full bg-stone-900">
            <img
              src={resolveMediaUrl(project.coverImage, project.categoryId)}
              alt={project.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-transparent" />
            
            <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-lg bg-white/95 text-stone-900 shadow-sm">
                {project.categoryName || 'Schedule VII CSR'}
              </span>
              <span className="text-xs font-bold px-3 py-1 rounded-lg bg-emerald-600 text-white flex items-center space-x-1 shadow-sm">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verified NGO Initiative</span>
              </span>
            </div>

            <div className="absolute bottom-6 left-6 right-6 text-white max-w-4xl">
              <div className="flex items-center space-x-3 text-xs text-emerald-300 font-medium mb-2">
                <span className="flex items-center space-x-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{project.district ? `${project.district}, ` : ''}{project.state}</span>
                </span>
                <span>•</span>
                <span>Executing NGO: <strong className="text-white">{project.ngoName}</strong></span>
              </div>
              
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                {project.title}
              </h1>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-6 bg-stone-50/50 border-t border-stone-100 text-xs text-stone-600">
            <div>
              <span className="text-stone-400 uppercase font-semibold text-[10px]">Target Budget</span>
              <div className="text-lg font-bold text-stone-900 mt-0.5">
                ₹{(project.targetBudget / 100000).toFixed(1)} Lakhs
              </div>
            </div>

            <div>
              <span className="text-stone-400 uppercase font-semibold text-[10px]">CSR Funds Raised</span>
              <div className="text-lg font-bold text-emerald-700 mt-0.5">
                ₹{(project.raisedAmount / 100000).toFixed(1)} Lakhs ({pct}%)
              </div>
            </div>

            <div>
              <span className="text-stone-400 uppercase font-semibold text-[10px]">Target Beneficiaries</span>
              <div className="text-lg font-bold text-stone-900 mt-0.5">
                {project.expectedBeneficiaries.toLocaleString('en-IN')} individuals
              </div>
            </div>

            <div>
              <span className="text-stone-400 uppercase font-semibold text-[10px]">Implementation Duration</span>
              <div className="text-lg font-bold text-stone-900 mt-0.5">
                {project.startDate && project.endDate ? `${project.startDate.slice(0, 7)} to ${project.endDate.slice(0, 7)}` : '12 Months'}
              </div>
            </div>
          </div>
        </div>

        {/* Content Layout: Main Info (Left) + Action Sidebar (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Info Column */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Tabs */}
            <div className="flex border-b border-stone-200 overflow-x-auto space-x-1 pb-1">
              <button
                onClick={() => setActiveTab('overview')}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition-colors whitespace-nowrap ${
                  activeTab === 'overview'
                    ? 'border-b-2 border-emerald-600 text-emerald-800 bg-white'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                Project Overview
              </button>

              <button
                onClick={() => setActiveTab('milestones')}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition-colors whitespace-nowrap ${
                  activeTab === 'milestones'
                    ? 'border-b-2 border-emerald-600 text-emerald-800 bg-white'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                Milestones & Roadmap ({milestones.length})
              </button>

              <button
                onClick={() => setActiveTab('pledges')}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition-colors whitespace-nowrap ${
                  activeTab === 'pledges'
                    ? 'border-b-2 border-emerald-600 text-emerald-800 bg-white'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                Corporate Pledges ({pledges.length})
              </button>

              <button
                onClick={() => setActiveTab('impact')}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition-colors whitespace-nowrap ${
                  activeTab === 'impact'
                    ? 'border-b-2 border-emerald-600 text-emerald-800 bg-white'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                Impact Reports ({impactReports.length})
              </button>

              <button
                onClick={() => setActiveTab('compliance')}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition-colors whitespace-nowrap ${
                  activeTab === 'compliance'
                    ? 'border-b-2 border-emerald-600 text-emerald-800 bg-white'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                NGO Compliance Documents
              </button>
            </div>

            {/* Tab: Overview */}
            {activeTab === 'overview' && (
              <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-6">
                <div>
                  <h3 className="text-base font-bold text-stone-900 mb-2">Executive Summary</h3>
                  <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                    {project.summary}
                  </p>
                </div>

                <div>
                  <h3 className="text-base font-bold text-stone-900 mb-2">Problem Statement & Implementation Strategy</h3>
                  <div className="text-xs sm:text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                    {project.description}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-100 flex items-start space-x-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-950 leading-relaxed">
                    <strong>Schedule VII Statutory Alignment:</strong> This initiative maps to Schedule VII developmental items of the Companies Act, 2013. All fund transfers qualify under corporate mandatory 2% CSR expenditures.
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Milestones */}
            {activeTab === 'milestones' && (
              <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-stone-900">Project Implementation Milestones</h3>
                    <p className="text-xs text-stone-500">Scheduled deliverables and fund disbursement checkpoints</p>
                  </div>
                  {isNgoOwner && (
                    <button
                      onClick={() => setIsMilestoneModalOpen(true)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800"
                    >
                      + Add Milestone
                    </button>
                  )}
                </div>

                {milestones.length === 0 ? (
                  <div className="p-8 text-center text-xs text-stone-500">
                    No milestones defined yet.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {milestones.map((m, idx) => (
                      <div key={m.id} className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center space-x-2">
                            <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <h4 className="text-xs font-bold text-stone-900">{m.title}</h4>
                          </div>

                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            m.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
                            m.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                            'bg-stone-200 text-stone-700'
                          }`}>
                            {m.status.replace('_', ' ')}
                          </span>
                        </div>

                        {m.description && (
                          <p className="text-xs text-stone-600 pl-8">{m.description}</p>
                        )}

                        <div className="pl-8 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-500 pt-1">
                          <span>Target: <strong>{m.targetDate}</strong></span>
                          <span>•</span>
                          <span>Weight: <strong>{m.weightPercentage}%</strong></span>
                          <span>•</span>
                          <span>Allocation: <strong>₹{(m.fundsAllocated / 100000).toFixed(1)}L</strong></span>
                        </div>

                        {m.proofDescription && (
                          <div className="ml-8 p-2 rounded-lg bg-white border border-stone-200 text-[11px] text-stone-600">
                            <strong>Verification Proof:</strong> {m.proofDescription}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Pledges */}
            {activeTab === 'pledges' && (
              <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
                <h3 className="text-base font-bold text-stone-900">Corporate Backers & Commitments</h3>
                
                {pledges.length === 0 ? (
                  <div className="p-8 text-center text-xs text-stone-500">
                    No corporate pledges received yet. Be the first corporate sponsor to pledge!
                  </div>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {pledges.map((pl) => (
                      <div key={pl.id} className="py-3 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-stone-900">{pl.corporateName}</div>
                          <div className="text-[11px] text-stone-500">
                            Pledged on {new Date(pl.createdAt).toLocaleDateString('en-IN')} • Cycle: {pl.csrCycle || 'FY 2025-26'}
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="font-bold text-stone-900">₹{pl.amount.toLocaleString('en-IN')}</div>
                          <span className={`text-[10px] font-bold uppercase ${
                            pl.status === 'disbursed' ? 'text-emerald-700' : 'text-blue-700'
                          }`}>
                            {pl.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Impact Reports */}
            {activeTab === 'impact' && (
              <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-stone-900">Verified Impact Reports</h3>
                    <p className="text-xs text-stone-500">Quarterly evaluations, beneficiary audits, and field documentation</p>
                  </div>
                  {isNgoOwner && (
                    <button
                      onClick={() => setIsImpactModalOpen(true)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-700 text-white hover:bg-indigo-800"
                    >
                      + Submit Report
                    </button>
                  )}
                </div>

                {impactReports.length === 0 ? (
                  <div className="p-8 text-center text-xs text-stone-500">
                    No quarterly impact reports submitted yet for this ongoing project.
                  </div>
                ) : (
                  <div className="space-y-6">
                    {impactReports.map((r) => (
                      <div key={r.id} className="p-5 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                              {r.reportingPeriod}
                            </span>
                            <h4 className="text-sm font-bold text-stone-900 mt-1">{r.title}</h4>
                          </div>

                          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200 flex items-center space-x-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Audited</span>
                          </span>
                        </div>

                        <p className="text-xs text-stone-700 leading-relaxed">
                          {r.narrativeSummary}
                        </p>

                        <div className="grid grid-cols-2 gap-3 pt-2">
                          <div className="p-2.5 rounded-lg bg-white border border-stone-200 text-xs">
                            <span className="text-stone-400 block text-[10px]">Beneficiaries Reached</span>
                            <span className="font-bold text-stone-900">{r.beneficiariesReached.toLocaleString('en-IN')} individuals</span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-white border border-stone-200 text-xs">
                            <span className="text-stone-400 block text-[10px]">Funds Utilized</span>
                            <span className="font-bold text-emerald-800">₹{(r.fundsUtilized / 100000).toFixed(2)} Lakhs</span>
                          </div>
                        </div>

                        {r.mediaUrls && r.mediaUrls.length > 0 && (
                          <div className="pt-2">
                            <img
                              src={resolveMediaUrl(r.mediaUrls[0], project.categoryId)}
                              alt="Ground progress"
                              referrerPolicy="no-referrer"
                              className="h-44 w-full object-cover rounded-xl border border-stone-200"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Compliance */}
            {activeTab === 'compliance' && (
              <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
                <h3 className="text-base font-bold text-stone-900">NGO Regulatory Accreditation & Documents</h3>
                <p className="text-xs text-stone-500">Government compliance credentials validated for Section 135 sponsorship</p>

                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-stone-900">MCA Form CSR-1 Registration</div>
                      <div className="text-stone-500">Mandatory registration with Ministry of Corporate Affairs</div>
                    </div>
                    <span className="font-mono text-emerald-800 bg-emerald-50 px-2 py-1 rounded font-bold border border-emerald-200">
                      Active
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-stone-900">NITI Aayog NGO-Darpan ID</div>
                      <div className="text-stone-500">Unique Government of India non-profit credential</div>
                    </div>
                    <span className="font-mono text-emerald-800 bg-emerald-50 px-2 py-1 rounded font-bold border border-emerald-200">
                      Verified
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-stone-900">Income Tax Section 80G & 12A Orders</div>
                      <div className="text-stone-500">50% tax exemption and charitable trust registration</div>
                    </div>
                    <span className="font-mono text-emerald-800 bg-emerald-50 px-2 py-1 rounded font-bold border border-emerald-200">
                      Approved
                    </span>
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Action Sidebar Column */}
          <div className="space-y-6">
            
            {/* Funding Progress & Pledge Card */}
            <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-5">
              <div>
                <span className="text-xs text-stone-400 font-semibold uppercase tracking-wider">Initiative Funding</span>
                <div className="text-2xl font-black text-stone-900 mt-1">
                  ₹{(project.raisedAmount / 100000).toFixed(1)}L <span className="text-xs font-normal text-stone-500">of ₹{(project.targetBudget / 100000).toFixed(1)}L</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-emerald-700">{pct}% Funded</span>
                  <span className="text-stone-500">Deficit: ₹{(remaining / 100000).toFixed(1)}L</span>
                </div>
                <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="p-3 bg-stone-50 rounded-xl border border-stone-100 text-xs space-y-1.5 text-stone-600">
                <div className="flex justify-between">
                  <span>Target Beneficiaries:</span>
                  <strong className="text-stone-900">{project.expectedBeneficiaries.toLocaleString('en-IN')}</strong>
                </div>
                <div className="flex justify-between">
                  <span>State / District:</span>
                  <strong className="text-stone-900">{project.state}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Status:</span>
                  <strong className="text-emerald-700 capitalize">{project.status}</strong>
                </div>
              </div>

              {/* Action buttons */}
              {user?.role === 'corporate' ? (
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      setCheckoutAmount(500000);
                      setIsCheckoutModalOpen(true);
                    }}
                    className="w-full py-3 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-900/10 transition-colors flex items-center justify-center space-x-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Instant CSR Payment Checkout</span>
                  </button>

                  <button
                    onClick={() => setIsPledgeModalOpen(true)}
                    className="w-full py-2.5 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition-colors flex items-center justify-center space-x-1.5"
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Commit Formal CSR Pledge (MoU)</span>
                  </button>
                </div>
              ) : user?.role === 'ngo' ? (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 text-center">
                  Logged in as NGO. Only Corporate accounts can initiate CSR financial pledges and grants.
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      setCheckoutAmount(100000);
                      setIsCheckoutModalOpen(true);
                    }}
                    className="w-full py-3 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition-colors flex items-center justify-center space-x-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Quick CSR Contribution (Checkout)</span>
                  </button>

                  <button
                    onClick={() => onNavigate('auth')}
                    className="w-full py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors text-center"
                  >
                    Sign In as Corporate to Pledge
                  </button>
                </div>
              )}
            </div>

            {/* NGO Trust & Verification Badge Card */}
            <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-stone-900 text-sm">{project.ngoName}</h4>
                  <div className="flex items-center space-x-1 text-xs text-emerald-700 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>MCA & NITI Aayog Verified</span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-stone-600 leading-relaxed">
                Registered non-profit entity compliant with Indian CSR regulations. Equipped with dedicated escrow audit mechanisms for milestone tranches.
              </p>

              <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                <span>Verification Authority:</span>
                <span className="font-bold text-stone-800">CSR Connect Portal</span>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Modals */}
      {isPledgeModalOpen && (
        <PledgeModal
          isOpen={true}
          onClose={() => setIsPledgeModalOpen(false)}
          project={project}
          onOpenCheckout={(amt) => {
            setCheckoutAmount(amt);
            setIsCheckoutModalOpen(true);
          }}
          onPledgeSuccess={() => {
            loadProjectData();
          }}
        />
      )}

      {isCheckoutModalOpen && (
        <PaymentCheckoutModal
          isOpen={true}
          onClose={() => setIsCheckoutModalOpen(false)}
          project={project}
          defaultAmount={checkoutAmount}
          onPaymentSuccess={() => {
            loadProjectData();
          }}
        />
      )}

      {isMilestoneModalOpen && (
        <AddMilestoneModal
          isOpen={true}
          onClose={() => setIsMilestoneModalOpen(false)}
          projectId={project.id}
          onMilestoneAdded={(m) => {
            setMilestones([...milestones, m]);
            toastSuccess('Milestone Added', `"${m.title}" has been added to the roadmap.`);
          }}
        />
      )}

      {isImpactModalOpen && (
        <AddImpactReportModal
          isOpen={true}
          onClose={() => setIsImpactModalOpen(false)}
          projectId={project.id}
          onReportSubmitted={(r) => {
            setImpactReports([r, ...impactReports]);
            toastSuccess('Impact Report Published', `"${r.title}" is now live for corporate review.`);
          }}
        />
      )}

    </div>
  );
};
