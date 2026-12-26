import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Building2, 
  Search, 
  Filter, 
  ShieldCheck, 
  MapPin, 
  DollarSign, 
  ArrowRight, 
  FileText, 
  CheckCircle2, 
  Send,
  PieChart,
  Calendar,
  Sparkles,
  ExternalLink,
  Download,
  CreditCard
} from 'lucide-react';
import { Project, Pledge, Category, PaymentTransaction } from '../types';
import { api } from '../api';
import { PledgeModal } from '../components/PledgeModal';
import { PaymentCheckoutModal } from '../components/PaymentCheckoutModal';
import { resolveMediaUrl } from '../utils/media';
import { formatINR, downloadReceiptFile } from '../utils/format';
import { useToast } from '../context/ToastContext';

interface CorporateDashboardProps {
  onNavigate: (view: string, id?: string) => void;
  categories: Category[];
  initialCategoryId?: string;
}

const INDIAN_STATES = [
  'All States', 'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Gujarat', 
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 
  'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 
  'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
];

export const CorporateDashboard: React.FC<CorporateDashboardProps> = ({
  onNavigate,
  categories,
  initialCategoryId
}) => {
  const { organization, user, quickLogin } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();

  const [activeTab, setActiveTab] = useState<'discover' | 'pledges' | 'history'>('discover');
  const [projects, setProjects] = useState<Project[]>([]);
  const [myPledges, setMyPledges] = useState<Pledge[]>([]);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategoryId || 'all');
  const [selectedState, setSelectedState] = useState<string>('All States');
  
  // Pledging and Checkout modals
  const [pledgeProject, setPledgeProject] = useState<Project | null>(null);
  const [checkoutProject, setCheckoutProject] = useState<Project | null>(null);
  const [disbursementPledge, setDisbursementPledge] = useState<Pledge | null>(null);
  const [checkoutDefaultAmount, setCheckoutDefaultAmount] = useState<number>(500000);

  // Audit modal
  const [showAuditReport, setShowAuditReport] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const projPromise = api.projects.list({
        search: searchQuery || undefined,
        categoryId: selectedCategory !== 'all' ? selectedCategory : undefined,
        state: selectedState !== 'All States' ? selectedState : undefined
      });

      const pledgePromise = api.pledges.list().catch(() => ({
        success: true,
        count: 0,
        pledges: [] as Pledge[]
      }));

      const historyPromise = api.payments.getHistory().catch(() => ({
        success: true,
        count: 0,
        transactions: [] as PaymentTransaction[]
      }));

      const [projRes, pledgeRes, histRes] = await Promise.all([projPromise, pledgePromise, historyPromise]);
      setProjects(projRes.projects || []);
      setMyPledges(pledgeRes.pledges || []);
      setTransactions(histRes.transactions || []);
    } catch (err) {
      console.error('Error loading corporate dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReceipt = async (txnId: string) => {
    setDownloadingReceiptId(txnId);
    try {
      const res = await api.payments.getReceipt(txnId);
      downloadReceiptFile(res.receipt);
      toastSuccess('Receipt Downloaded', `${res.receipt.receiptNumber}.html saved.`);
    } catch (err: any) {
      toastError('Download Failed', err.message || 'Could not fetch receipt.');
    } finally {
      setDownloadingReceiptId(null);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCategory, selectedState, user?.id]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleDisburse = (pledgeId: string) => {
    const targetPledge = myPledges.find((p) => p.id === pledgeId);
    if (!targetPledge) return;

    // Find project from loaded list or construct representative project object
    const matchedProject = projects.find((pr) => pr.id === targetPledge.projectId) || ({
      id: targetPledge.projectId,
      title: targetPledge.projectTitle || 'Target CSR Initiative',
      ngoName: targetPledge.ngoName || 'Partner NGO',
      targetBudget: targetPledge.amount * 2,
      raisedAmount: targetPledge.amount,
      ngoId: targetPledge.ngoId || 'ngo-1',
      summary: 'Verified CSR Initiative',
      description: 'Schedule VII CSR program',
      categoryId: targetPledge.projectCategory || 'hunger-health',
      currency: 'INR',
      state: targetPledge.projectState || 'Maharashtra',
      expectedBeneficiaries: 10000,
      startDate: '2025-04-01',
      endDate: '2026-03-31',
      status: 'active',
      isFeatured: false,
      createdAt: targetPledge.createdAt,
      updatedAt: targetPledge.updatedAt
    } as Project);

    setDisbursementPledge(targetPledge);
    setCheckoutProject(matchedProject);
  };

  // CSR Budget Calculations
  const annualBudget = organization?.annualCsrBudget || 20000000; // Default 2 Cr
  const totalPledged = myPledges.reduce((sum, p) => sum + p.amount, 0);
  const totalDisbursed = myPledges
    .filter((p) => p.status === 'disbursed')
    .reduce((sum, p) => sum + p.amount, 0);
  const remainingBudget = Math.max(0, annualBudget - totalPledged);
  const budgetUtilizationRate = Math.min(100, Math.round((totalPledged / annualBudget) * 100));

  return (
    <div className="min-h-screen bg-transparent py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header: Corporate CSR Committee vs Initiatives Explorer */}
        {user?.role === 'corporate' ? (
          <div className="bg-white/95 backdrop-blur-xs rounded-3xl border border-stone-200 shadow-xs p-6 sm:p-8 mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-stone-100">
              <div>
                <div className="flex items-center space-x-2.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center font-bold">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-stone-900">{organization?.name || 'Corporate Entity'}</h1>
                    <p className="text-xs text-stone-500">
                      CSR Committee Portal • Section 135 Mandate • FY 2025-26
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <button
                  onClick={() => setShowAuditReport(true)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors flex items-center space-x-1.5"
                >
                  <FileText className="w-4 h-4 text-stone-600" />
                  <span>MCA Form CSR-2 Summary</span>
                </button>

                <button
                  onClick={() => setActiveTab('discover')}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors flex items-center space-x-1.5"
                >
                  <Search className="w-4 h-4" />
                  <span>Explore Initiatives</span>
                </button>
              </div>
            </div>

            {/* Metric Blocks */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6">
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-100">
                <span className="text-xs text-stone-500 font-medium">Annual Statutory 2% Budget</span>
                <div className="text-xl sm:text-2xl font-extrabold text-stone-900 mt-1">
                  ₹{(annualBudget / 10000000).toFixed(2)} Cr
                </div>
                <span className="text-[11px] text-stone-400">Board CSR Allocation</span>
              </div>

              <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100">
                <span className="text-xs text-blue-700 font-medium">Committed / Pledged</span>
                <div className="text-xl sm:text-2xl font-extrabold text-blue-900 mt-1">
                  ₹{(totalPledged / 100000).toFixed(1)}L
                </div>
                <span className="text-[11px] text-blue-600">{myPledges.length} Initiatives Supported</span>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
                <span className="text-xs text-emerald-700 font-medium">Funds Disbursed</span>
                <div className="text-xl sm:text-2xl font-extrabold text-emerald-900 mt-1">
                  ₹{(totalDisbursed / 100000).toFixed(1)}L
                </div>
                <span className="text-[11px] text-emerald-600">On-ground implementation</span>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100">
                <span className="text-xs text-amber-700 font-medium">Balance to Deploy</span>
                <div className="text-xl sm:text-2xl font-extrabold text-amber-900 mt-1">
                  ₹{(remainingBudget / 100000).toFixed(1)}L
                </div>
                <span className="text-[11px] text-amber-600">{budgetUtilizationRate}% budget utilized</span>
              </div>
            </div>

            {/* Budget Utilization Bar */}
            <div className="mt-5 space-y-1.5">
              <div className="flex justify-between text-xs text-stone-600 font-medium">
                <span>CSR Budget Allocation Progress</span>
                <span>{budgetUtilizationRate}% committed</span>
              </div>
              <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all duration-500"
                  style={{ width: `${budgetUtilizationRate}%` }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-stone-200 shadow-xs p-6 sm:p-8 mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-stone-100">
              <div>
                <div className="flex items-center space-x-2.5">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 text-white flex items-center justify-center font-bold">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-stone-900">CSR Initiatives Directory</h1>
                    <p className="text-xs text-stone-500">
                      Section 135 & Schedule VII Eligible Developmental Projects Across India
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <button
                  onClick={() => onNavigate('explore')}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors flex items-center space-x-1.5 shadow-xs"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Explore Initiatives</span>
                </button>
              </div>
            </div>

            {/* Overview Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6">
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-100">
                <span className="text-xs text-stone-500 font-medium">Verified Initiatives</span>
                <div className="text-xl sm:text-2xl font-extrabold text-stone-900 mt-1">
                  {projects.length} Projects
                </div>
                <span className="text-[11px] text-emerald-700">MCA CSR-1 Registered</span>
              </div>

              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-100">
                <span className="text-xs text-stone-500 font-medium">Schedule VII Pillars</span>
                <div className="text-xl sm:text-2xl font-extrabold text-stone-900 mt-1">
                  {categories.length} Areas
                </div>
                <span className="text-[11px] text-stone-500">Statutory Eligibility</span>
              </div>

              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-100">
                <span className="text-xs text-stone-500 font-medium">Total Beneficiaries</span>
                <div className="text-xl sm:text-2xl font-extrabold text-stone-900 mt-1">
                  {projects.reduce((s, p) => s + (p.expectedBeneficiaries || 0), 0).toLocaleString('en-IN')}
                </div>
                <span className="text-[11px] text-blue-700">Projected Reach</span>
              </div>

              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-100">
                <span className="text-xs text-stone-500 font-medium">Regulatory Audit</span>
                <div className="text-xl sm:text-2xl font-extrabold text-stone-900 mt-1">
                  100%
                </div>
                <span className="text-[11px] text-emerald-700">NITI Aayog Darpan Vetted</span>
              </div>
            </div>
          </div>
        )}

        {/* Tab Controls */}
        <div className="flex flex-wrap gap-2.5 mb-6">
          <button
            onClick={() => setActiveTab('discover')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'discover'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white/95 text-stone-700 hover:bg-stone-100 border border-stone-200'
            }`}
          >
            Discover & Sponsor Initiatives ({projects.length})
          </button>

          <button
            onClick={() => setActiveTab('pledges')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'pledges'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white/95 text-stone-700 hover:bg-stone-100 border border-stone-200'
            }`}
          >
            My CSR Commitments ({myPledges.length})
          </button>

          {user?.role === 'corporate' && (
            <button
              onClick={() => setActiveTab('history')}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'history'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white/95 text-stone-700 hover:bg-stone-100 border border-stone-200'
              }`}
            >
              Payment History & Receipts ({transactions.length})
            </button>
          )}
        </div>

        {/* Tab 1: Discover Initiatives */}
        {activeTab === 'discover' && (
          <div className="space-y-6">
            
            {/* Search & Filter Bar */}
            <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-xs flex flex-col md:flex-row gap-3">
              <form onSubmit={handleSearchSubmit} className="flex-1 relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by keywords, NGO name, education, water..."
                  className="w-full pl-10 pr-4 py-2 border border-stone-300 rounded-xl text-xs text-stone-900 focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                />
              </form>

              <div className="flex items-center space-x-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-800 bg-white max-w-[220px]"
                >
                  <option value="all">All Schedule VII Pillars</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.scheduleItem}: {c.name}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value)}
                  className="px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-800 bg-white"
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Projects Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((p) => {
                const pct = p.targetBudget > 0 ? Math.min(100, Math.round((p.raisedAmount / p.targetBudget) * 100)) : 0;
                const remaining = Math.max(0, p.targetBudget - p.raisedAmount);

                return (
                  <div
                    key={p.id}
                    className="bg-white/95 backdrop-blur-xs rounded-2xl border border-stone-200 overflow-hidden hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-44 w-full bg-stone-100 relative overflow-hidden">
                        <img
                          src={resolveMediaUrl(p.coverImage, p.categoryId)}
                          alt={p.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        
                        <div className="absolute top-2.5 left-2.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/95 text-stone-900 shadow-xs">
                            {p.categoryName || 'CSR Pillar'}
                          </span>
                        </div>

                        <div className="absolute top-2.5 right-2.5 flex items-center space-x-1 bg-emerald-600/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-xs">
                          <ShieldCheck className="w-3 h-3" />
                          <span>Verified NGO</span>
                        </div>
                      </div>

                      <div className="p-5">
                        <div className="flex items-center space-x-2 text-xs text-stone-500 mb-1.5">
                          <MapPin className="w-3.5 h-3.5 text-stone-400" />
                          <span>{p.district ? `${p.district}, ` : ''}{p.state}</span>
                          <span>•</span>
                          <span className="font-semibold text-stone-700">{p.ngoName}</span>
                        </div>

                        <h3 className="font-bold text-stone-900 text-sm leading-snug line-clamp-2">
                          {p.title}
                        </h3>

                        <p className="text-xs text-stone-600 line-clamp-2 mt-2 leading-relaxed">
                          {p.summary}
                        </p>

                        <div className="mt-4 pt-3 border-t border-stone-100 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-stone-900">₹{(p.raisedAmount / 100000).toFixed(1)}L raised</span>
                            <span className="text-stone-500">Target: ₹{(p.targetBudget / 100000).toFixed(1)}L</span>
                          </div>
                          
                          <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }} />
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-stone-500">
                            <span>{pct}% funded</span>
                            <span>{p.expectedBeneficiaries.toLocaleString('en-IN')} beneficiaries</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-stone-50 border-t border-stone-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => onNavigate('project-detail', p.id)}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold text-stone-700 hover:bg-white border border-stone-200 transition-colors"
                      >
                        Details
                      </button>

                      <div className="flex items-center space-x-1.5">
                        <button
                          onClick={() => {
                            setCheckoutDefaultAmount(500000);
                            setDisbursementPledge(null);
                            setCheckoutProject(p);
                          }}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-colors flex items-center space-x-1"
                          title="Instant Section 135 Escrow Payment Checkout"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Checkout</span>
                        </button>

                        <button
                          onClick={() => setPledgeProject(p)}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-2xs transition-colors flex items-center space-x-1"
                        >
                          <span>Pledge</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: My CSR Commitments */}
        {activeTab === 'pledges' && (
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-5 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-stone-900 text-base">Corporate CSR Pledges & Pipeline</h3>
                <p className="text-xs text-stone-500">Section 135 audit records & milestone fund releases</p>
              </div>
              <button
                onClick={() => setShowAuditReport(true)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors flex items-center space-x-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSR Statement</span>
              </button>
            </div>

            {user?.role !== 'corporate' ? (
              <div className="p-12 text-center max-w-lg mx-auto space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-stone-900">Corporate Account Required</h4>
                  <p className="text-xs text-stone-500 mt-1">
                    Sign in with a Corporate Donor account to manage committed pledges, execute tranche disbursements, and review Form CSR-2 compliance records.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    onClick={() => onNavigate('auth')}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold transition-colors"
                  >
                    Go to Corporate Sign In
                  </button>
                </div>
              </div>
            ) : myPledges.length === 0 ? (
              <div className="p-12 text-center text-xs text-stone-500">
                You haven&apos;t pledged to any CSR initiatives yet. Browse the approved listings to commit funds.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {myPledges.map((pl) => (
                  <div key={pl.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5 max-w-xl">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-stone-900 text-sm">{pl.projectTitle}</span>
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          pl.status === 'disbursed' ? 'bg-emerald-100 text-emerald-800' :
                          pl.status === 'accepted' ? 'bg-blue-100 text-blue-800' :
                          pl.status === 'pledged' ? 'bg-amber-100 text-amber-800' :
                          'bg-stone-100 text-stone-600'
                        }`}>
                          {pl.status}
                        </span>
                      </div>

                      <div className="text-xs text-stone-600 flex items-center space-x-3">
                        <span>Partner NGO: <strong className="text-stone-800">{pl.ngoName}</strong></span>
                        <span>•</span>
                        <span>Cycle: <strong className="text-stone-800">{pl.csrCycle || 'FY 2025-26'}</strong></span>
                        <span>•</span>
                        <span>Date: {new Date(pl.createdAt).toLocaleDateString('en-IN')}</span>
                      </div>

                      {pl.corporateNotes && (
                        <p className="text-xs text-stone-500 bg-stone-50 p-2 rounded-lg border border-stone-100">
                          {pl.corporateNotes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-end sm:items-center space-y-2 sm:space-y-0 sm:space-x-4 shrink-0">
                      <div className="text-right">
                        <div className="text-xs text-stone-400 font-semibold uppercase tracking-wider">Committed CSR Sum</div>
                        <div className="text-lg font-black text-stone-900">₹{pl.amount.toLocaleString('en-IN')}</div>
                        <div className="text-[11px] text-emerald-700 font-medium">₹{(pl.amount / 100000).toFixed(1)} Lakhs</div>
                      </div>

                      {pl.status === 'accepted' && (
                        <button
                          onClick={() => handleDisburse(pl.id)}
                          className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors flex items-center space-x-1"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Disburse Tranche</span>
                        </button>
                      )}

                      {pl.status === 'pledged' && (
                        <span className="text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
                          Awaiting NGO Acceptance
                        </span>
                      )}

                      {pl.status === 'disbursed' && (
                        <div className="flex items-center space-x-1 text-xs text-emerald-700 font-semibold bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Fully Disbursed</span>
                        </div>
                      )}

                      <button
                        onClick={() => onNavigate('project-detail', pl.projectId)}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 border border-stone-200"
                      >
                        Audit View
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Payment History & 80G Receipts */}
        {activeTab === 'history' && user?.role === 'corporate' && (
          <div className="bg-white/95 backdrop-blur-xs rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-5 border-b border-stone-100 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-stone-900 text-base">Disbursement Ledger &amp; 80G Receipts</h3>
                <p className="text-xs text-stone-500">Every escrow grant executed across Net Banking, RTGS / Escrow, Corporate Card, and CSR Wallet</p>
              </div>
              <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg tabular-nums whitespace-nowrap">
                Total: {formatINR(transactions.reduce((s, t) => s + t.amount, 0))}
              </span>
            </div>

            {transactions.length === 0 ? (
              <div className="p-12 text-center text-xs text-stone-500">
                No completed escrow payments recorded yet. Use Instant Checkout on any initiative to generate an 80G receipt.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200">
                    <tr>
                      <th className="py-3 px-4">Receipt &amp; Date</th>
                      <th className="py-3 px-4">Initiative</th>
                      <th className="py-3 px-4">Channel</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {transactions.map((txn) => (
                      <tr key={txn.id} className="hover:bg-stone-50/70">
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-emerald-800">{txn.receiptNumber}</div>
                          <div className="text-[11px] text-stone-500">
                            {new Date(txn.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-stone-900 line-clamp-1">{txn.projectTitle || txn.projectId}</div>
                          <div className="text-[11px] text-stone-500">{txn.ngoName || 'Verified NGO'}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="uppercase font-semibold text-stone-700 text-[11px]">
                            {txn.paymentMethod === 'csr_wallet' ? 'CSR Wallet' : txn.paymentMethod.replace('_', ' ')}
                          </span>
                          <div className="text-[10px] font-mono text-stone-400">{txn.paymentRef}</div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-stone-900 tabular-nums">
                          {formatINR(txn.amount)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={downloadingReceiptId === txn.id}
                            onClick={() => handleDownloadReceipt(txn.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors disabled:opacity-50 whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{downloadingReceiptId === txn.id ? 'Fetching...' : '80G Receipt'}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </div>

      {/* Pledging Modal */}
      {pledgeProject && (
        <PledgeModal
          isOpen={true}
          onClose={() => setPledgeProject(null)}
          project={pledgeProject}
          onOpenCheckout={(amt) => {
            const pr = pledgeProject;
            setPledgeProject(null);
            setCheckoutDefaultAmount(amt);
            setDisbursementPledge(null);
            setCheckoutProject(pr);
          }}
          onPledgeSuccess={() => {
            loadData();
          }}
        />
      )}

      {/* Payment Checkout Modal (Direct contribution or tranche disbursement) */}
      {checkoutProject && (
        <PaymentCheckoutModal
          isOpen={true}
          onClose={() => {
            setCheckoutProject(null);
            setDisbursementPledge(null);
          }}
          project={checkoutProject}
          pledge={disbursementPledge}
          defaultAmount={checkoutDefaultAmount}
          availableBudget={remainingBudget}
          onPaymentSuccess={() => {
            loadData();
          }}
        />
      )}

      {/* Audit Report Modal (MCA Form CSR-2 / Section 135 summary) */}
      {showAuditReport && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="csr-modal-enter csr-printable bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-blue-700" />
                <h3 className="font-bold text-stone-900 text-base">Statutory CSR Transparency Certificate (Form CSR-2)</h3>
              </div>
              <button onClick={() => setShowAuditReport(false)} className="text-stone-400 hover:text-stone-700">✕</button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs text-stone-800">
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-900">
                <div className="font-bold text-sm">{organization?.name}</div>
                <div>Corporate CIN / Reg: {organization?.registrationNumber || 'U72200MH2000PLC128912'}</div>
                <div>Financial Year: FY 2025-26 • Schedule VII Audit Compliance</div>
              </div>

              <table className="w-full border-collapse border border-stone-200 text-left">
                <thead className="bg-stone-100 text-stone-600 font-semibold">
                  <tr>
                    <th className="p-2 border border-stone-200">Initiative / Program</th>
                    <th className="p-2 border border-stone-200">Executing NGO</th>
                    <th className="p-2 border border-stone-200">Committed (₹)</th>
                    <th className="p-2 border border-stone-200">Disbursed Status</th>
                  </tr>
                </thead>
                <tbody>
                  {myPledges.map((pl) => (
                    <tr key={pl.id} className="hover:bg-stone-50">
                      <td className="p-2 border border-stone-200 font-medium">{pl.projectTitle}</td>
                      <td className="p-2 border border-stone-200">{pl.ngoName}</td>
                      <td className="p-2 border border-stone-200 font-bold">₹{pl.amount.toLocaleString('en-IN')}</td>
                      <td className="p-2 border border-stone-200 capitalize">{pl.status}</td>
                    </tr>
                  ))}
                  <tr className="bg-stone-50 font-bold">
                    <td colSpan={2} className="p-2 border border-stone-200 text-right">Total Committed:</td>
                    <td colSpan={2} className="p-2 border border-stone-200 text-emerald-800">₹{totalPledged.toLocaleString('en-IN')}</td>
                  </tr>
                </tbody>
              </table>

              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-[11px] text-stone-500">
                This automated summary provides continuous statutory verification. All recipient organizations are certified under MCA CSR-1, Section 80G, and Section 12A of the Income Tax Act.
              </div>
            </div>

            <div className="px-6 py-3 border-t border-stone-100 bg-stone-50 flex items-center justify-end space-x-2">
              <button
                onClick={() => setShowAuditReport(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-200"
              >
                Close
              </button>
              <button
                onClick={() => {
                  window.print();
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700"
              >
                Print Official Statement
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
