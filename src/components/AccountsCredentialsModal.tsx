import React, { useState } from 'react';
import { 
  X, 
  Copy, 
  Check, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  Building2, 
  HeartHandshake, 
  ArrowRight, 
  Key, 
  ExternalLink,
  Sparkles,
  Lock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AccountsCredentialsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: string) => void;
}

export const DEMO_CREDENTIALS = [
  // 1. Corporate Accounts
  {
    role: 'corporate' as const,
    roleLabel: 'Corporate Donor',
    name: 'Anita Deshmukh',
    designation: 'Head of Corporate Social Responsibility',
    orgName: 'Tata Motors CSR Foundation',
    email: 'csr@tatamotors.com',
    password: 'Tata@Corp2025',
    budgetBadge: '₹2.5 Cr CSR Budget',
    focus: 'Eradicating hunger & nutrition, affirmative action',
    features: [
      'Manage ₹2.5 Cr CSR budget under Companies Act Section 135',
      'Track active pledges for Mid-day meals with Akshaya Patra',
      'Download Form CSR-2 / Section 135 audit report & 80G tax receipts'
    ]
  },
  {
    role: 'corporate' as const,
    roleLabel: 'Corporate Donor',
    name: 'Rajesh Ramaswamy',
    designation: 'CSR Program Lead - Education & Healthcare',
    orgName: 'Infosys Foundation',
    email: 'foundation@infosys.com',
    password: 'Infosys@CSR2025',
    budgetBadge: '₹5.0 Cr CSR Budget',
    focus: 'Digital smart classrooms, STEM education & healthcare',
    features: [
      'Manage ₹5.0 Cr annual statutory CSR pool',
      'Pledge funds to Read India digital tablets program',
      'Review milestone fund utilization and vendor invoices'
    ]
  },
  {
    role: 'corporate' as const,
    roleLabel: 'Corporate Donor',
    name: 'Meera Ambani-Kapoor',
    designation: 'EVP Rural Transformation & CSR',
    orgName: 'Reliance CSR Foundation',
    email: 'csr@reliancefoundation.org',
    password: 'Reliance@CSR2025',
    budgetBadge: '₹10.0 Cr CSR Budget',
    focus: 'Rural infrastructure revival, flood disaster relief',
    features: [
      'High-capacity corporate CSR portfolio',
      'Pledged ₹80 Lakhs to Goonj for Bihar flood reconstruction',
      'Authorize Bank RTGS disbursements against signed MoUs'
    ]
  },
  {
    role: 'corporate' as const,
    roleLabel: 'Corporate Donor',
    name: 'Arunabh Sen',
    designation: 'CSR Director - Livelihoods & Health',
    orgName: 'HDFC Bank Parivartan Foundation',
    email: 'parivartan@hdfcbank.com',
    password: 'Hdfc@Parivartan2025',
    budgetBadge: '₹7.5 Cr CSR Budget',
    focus: 'Mobile health clinics, tribal maternal wellness',
    features: [
      'Financial inclusion & public health mandate',
      'Pledged ₹60 Lakhs for Smile on Wheels mobile clinics in Odisha',
      'Audit unspent CSR balances under Section 135(5)'
    ]
  },
  {
    role: 'corporate' as const,
    roleLabel: 'Corporate (Awaiting Head Admin)',
    name: 'Sanya Malhotra',
    designation: 'Head of CSR & Compliance',
    orgName: 'Apex Telecommunications Infrastructure Ltd',
    email: 'csr@apextelecominfra.in',
    password: 'Apex@Telecom2025',
    budgetBadge: 'Recommended by Corp Admin • Awaiting Head Acceptance',
    focus: 'Telecom connectivity for rural education & primary health clinics',
    features: [
      'Vetted by Corporate Admin Harish Vardhan with verified CIN & CSR Committee',
      'Queued in Head Admin final preview dashboard for statutory acceptance',
      'Experience how vetted corporates transition to verified status upon Head Admin approval'
    ]
  },
  {
    role: 'corporate' as const,
    roleLabel: 'Corporate (Pending Corporate Admin)',
    name: 'Kunal Singhania',
    designation: 'Director CSR & Sustainability',
    orgName: 'Bharat Renewables & Green Energy Ltd',
    email: 'csr@bharatrenewables.com',
    password: 'Bharat@Renew2025',
    budgetBadge: 'Pending Corporate Admin Review',
    focus: 'Distributed rooftop solar microgrids for rural primary schools',
    features: [
      'Fresh registration awaiting Stage-1 Corporate Admin Harish Vardhan review',
      'CIN and RoC filings pending regulatory audit',
      'Test the Corporate Admin vetting and escalation workflow'
    ]
  },

  // 2. NGO Accounts
  {
    role: 'ngo' as const,
    roleLabel: 'NGO Partner (Verified)',
    name: 'Sridhar Venkat',
    designation: 'Chief Development Officer',
    orgName: 'The Akshaya Patra Foundation',
    email: 'contact@akshayapatra.org',
    password: 'Akshaya@Meal2025',
    budgetBadge: 'CSR-1 Verified • 12A/80G',
    focus: 'Mid-day meal automated kitchens for 50,000 students',
    features: [
      'List large-scale nutrition initiatives aligned to Schedule VII Item (i)',
      'Receive and accept corporate pledges from Tata & Infosys',
      'Submit milestone proofs (kitchen equipment procurement invoices)'
    ]
  },
  {
    role: 'ngo' as const,
    roleLabel: 'NGO Partner (Verified)',
    name: 'Dr. Rukmini Banerji',
    designation: 'Chief Executive Officer',
    orgName: 'Pratham Education Foundation',
    email: 'programs@pratham.org',
    password: 'Pratham@Edu2025',
    budgetBadge: 'CSR-1 Verified • 12A/80G',
    focus: 'Foundational literacy & digital smart classrooms',
    features: [
      'Showcase Read India learning outcomes and annual surveys',
      'Disbursed ₹50 Lakhs grant management with Infosys Foundation',
      'File audited beneficiary impact reports'
    ]
  },
  {
    role: 'ngo' as const,
    roleLabel: 'NGO Partner (Verified)',
    name: 'Anshu Gupta',
    designation: 'Founder Director (Magsaysay Awardee)',
    orgName: 'Goonj Social Welfare Organization',
    email: 'info@goonj.org',
    password: 'Goonj@Welfare2025',
    budgetBadge: 'CSR-1 Verified • 12A/80G',
    focus: 'Cloth for Work, village embankments & disaster aid',
    features: [
      'Post rural regeneration projects aligned to Schedule VII Item (x) & (xii)',
      'Track Reliance Foundation ₹80L relief grant',
      'Upload village council community completion certificates'
    ]
  },
  {
    role: 'ngo' as const,
    roleLabel: 'NGO Partner (Verified)',
    name: 'Sanjeev Dham',
    designation: 'Chief Operating Officer',
    orgName: 'Smile Foundation India',
    email: 'reach@smilefoundation.org',
    password: 'Smile@Health2025',
    budgetBadge: 'CSR-1 Verified • 12A/80G',
    focus: 'Mobile medical clinics (Smile on Wheels) in tribal hamlets',
    features: [
      'Publish healthcare projects for underserved tribal blocks',
      'Accept HDFC Parivartan healthcare allocation',
      'Report on patient footfalls and medicine disbursement'
    ]
  },
  {
    role: 'ngo' as const,
    roleLabel: 'NGO Partner (Awaiting Head Admin)',
    name: 'Bhaskar Roy',
    designation: 'General Secretary',
    orgName: 'Seva Sankalp Bharat Foundation',
    email: 'contact@sevasankalp.org',
    password: 'Seva@Bharat2025',
    budgetBadge: 'Recommended by NGO Admin • Awaiting Head Acceptance',
    focus: 'Vocational upskilling & clean drinking water plants',
    features: [
      'Pre-vetted and recommended by NGO Admin Pooja Sengupta',
      'Currently visible in Head Admin queue for final preview & acceptance',
      'Once Head Admin approves, automatically transitions to Verified status'
    ]
  },
  {
    role: 'ngo' as const,
    roleLabel: 'NGO Partner (Pending NGO Admin)',
    name: 'Mahaveer Singh Rathore',
    designation: 'Managing Trustee',
    orgName: 'Gramin Jal & Urja Suraksha Trust',
    email: 'director@graminjalsuraksha.org',
    password: 'Gramin@Jal2025',
    budgetBadge: 'Pending Stage-1 NGO Admin Review',
    focus: 'Solar water purification in fluorosis-affected Rajasthan',
    features: [
      'Pending review by NGO Approver Pooja Sengupta',
      'Upload Section 12A/80G certificates & NITI Aayog documents',
      'Experience how unverified NGOs cannot receive funds until 2-tier approval completes'
    ]
  },

  // 3. Admin Accounts (3-Tier Multi-Department Approval Workflow)
  {
    role: 'admin' as const,
    adminSubRole: 'head_admin' as const,
    roleLabel: '1. Head Admin (Overall Head)',
    name: 'Dr. Vikramaditya Sharma',
    designation: 'Director General & Head of Overall CSR Regulatory Council',
    orgName: 'Ministry of Corporate Affairs (MCA) & Apex Council, Govt. of India',
    email: 'head.admin@csrconnect.gov.in',
    password: 'HeadAdmin@CSR2025',
    budgetBadge: 'Apex Final Acceptance Authority',
    focus: 'Final preview & statutory acceptance of NGOs & Corporates after Stage-1 approvals',
    features: [
      'Reviews the unified "Final Acceptance Queue" of organizations vetted by NGO & Corporate admins',
      'Inspects Stage-1 reviewer audit notes, compliance certificates, and corporate resolutions',
      'Grants official final acceptance to activate NGOs & Corporates on the platform',
      'Overall governance across platform projects, pledges, user directory, and moderation'
    ]
  },
  {
    role: 'admin' as const,
    adminSubRole: 'ngo_admin' as const,
    roleLabel: '2. NGO Approving Admin',
    name: 'Pooja Sengupta',
    designation: 'Joint Director & NGO Verification Officer (NITI Aayog / MCA)',
    orgName: 'NITI Aayog Voluntary Sector & NGO Darpan Division',
    email: 'ngo.admin@csrconnect.gov.in',
    password: 'NgoAdmin@CSR2025',
    budgetBadge: 'Stage-1 NGO Approver',
    focus: 'Vetting NGO registration dossiers, NITI Darpan codes, Form CSR-1, and 80G tax clearance',
    features: [
      'Dedicated NGO verification queue with Darpan ID and Form CSR-1 audit tools',
      'Authenticates 12A/80G tax orders and registration deeds against regulatory registries',
      'Approves validated NGOs, which automatically forwards them to Head Admin for final review',
      'Rejects fraudulent or incomplete NGO applications with mandatory audit remarks'
    ]
  },
  {
    role: 'admin' as const,
    adminSubRole: 'corporate_admin' as const,
    roleLabel: '3. Corporate Approving Admin',
    name: 'Harish Vardhan',
    designation: 'Corporate Registrar & Section 135 Compliance Officer (MCA)',
    orgName: 'Ministry of Corporate Affairs (MCA), Govt. of India',
    email: 'corp.admin@csrconnect.gov.in',
    password: 'CorpAdmin@CSR2025',
    budgetBadge: 'Stage-1 Corporate Approver',
    focus: 'Vetting Corporate registrations, CIN, RoC filings, and Sec 135 CSR Committee constitution',
    features: [
      'Dedicated Corporate company verification queue under Companies Act Section 135',
      'Audits Corporate Identity Numbers (CIN), RoC incorporation certificates, and CSR committees',
      'Approves compliant corporate companies, forwarding them to Head Admin for final review',
      'Monitors corporate statutory thresholds (Net worth ₹500Cr+, Turnover ₹1000Cr+, Net Profit ₹5Cr+)'
    ]
  }
];

export const AccountsCredentialsModal: React.FC<AccountsCredentialsModalProps> = ({
  isOpen,
  onClose,
  onNavigate
}) => {
  const { quickLogin } = useAuth();
  const [filterRole, setFilterRole] = useState<'all' | 'corporate' | 'ngo' | 'admin'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedPassword, setCopiedPassword] = useState<string | null>(null);
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [switchingEmail, setSwitchingEmail] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (text: string, type: 'id' | 'password', email: string) => {
    navigator.clipboard.writeText(text);
    if (type === 'id') {
      setCopiedId(email);
      setTimeout(() => setCopiedId(null), 2000);
    } else {
      setCopiedPassword(email);
      setTimeout(() => setCopiedPassword(null), 2000);
    }
  };

  const toggleReveal = (email: string) => {
    setRevealedPasswords(prev => ({ ...prev, [email]: !prev[email] }));
  };

  const handleSwitch = async (account: typeof DEMO_CREDENTIALS[0]) => {
    setSwitchingEmail(account.email);
    try {
      await quickLogin(account.email, account.password);
      onClose();
      if (account.role === 'admin') onNavigate('admin-dashboard');
      else if (account.role === 'corporate') onNavigate('corporate-dashboard');
      else onNavigate('ngo-dashboard');
    } catch (err) {
      console.error(err);
    } finally {
      setSwitchingEmail(null);
    }
  };

  const filteredAccounts = DEMO_CREDENTIALS.filter(a => filterRole === 'all' || a.role === filterRole);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div 
        className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[90vh] csr-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-stone-900 via-stone-800 to-emerald-950 text-white flex items-center justify-between border-b border-stone-700">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                <Key className="w-4 h-4" />
              </span>
              <h3 className="text-lg font-bold tracking-tight">Official Platform IDs & Passwords Directory</h3>
            </div>
            <p className="text-xs text-stone-300 mt-1">
              Distinct test credentials for <strong>Admin</strong>, <strong>Corporate Donors</strong>, and <strong>NGO Partners</strong>. Each account logs into a tailored view with real data.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="px-6 py-3 bg-stone-50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => setFilterRole('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterRole === 'all' 
                  ? 'bg-stone-900 text-white shadow-xs' 
                  : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
              }`}
            >
              All Credentials ({DEMO_CREDENTIALS.length})
            </button>
            <button
              onClick={() => setFilterRole('corporate')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1.5 ${
                filterRole === 'corporate' 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'bg-white text-blue-800 hover:bg-blue-50 border border-blue-200'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Corporate Donors (4)</span>
            </button>
            <button
              onClick={() => setFilterRole('ngo')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1.5 ${
                filterRole === 'ngo' 
                  ? 'bg-emerald-600 text-white shadow-xs' 
                  : 'bg-white text-emerald-800 hover:bg-emerald-50 border border-emerald-200'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>NGO Partners (5)</span>
            </button>
            <button
              onClick={() => setFilterRole('admin')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1.5 ${
                filterRole === 'admin' 
                  ? 'bg-purple-600 text-white shadow-xs' 
                  : 'bg-white text-purple-800 hover:bg-purple-50 border border-purple-200'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Regulatory Admins (3)</span>
            </button>
          </div>

          <div className="text-[11px] text-stone-500 font-medium">
            Click <span className="font-semibold text-stone-700">"1-Click Sign In"</span> or copy credentials manually
          </div>
        </div>

        {/* Credentials Grid */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAccounts.map((account) => {
              const isRevealed = revealedPasswords[account.email];
              const isIdCopied = copiedId === account.email;
              const isPwCopied = copiedPassword === account.email;
              const isSwitching = switchingEmail === account.email;

              const roleColors = {
                admin: {
                  bg: 'bg-purple-50/50',
                  border: 'border-purple-200',
                  badge: 'bg-purple-100 text-purple-800 border-purple-200',
                  icon: ShieldCheck,
                  iconColor: 'text-purple-600',
                  btn: 'bg-purple-700 hover:bg-purple-800'
                },
                corporate: {
                  bg: 'bg-blue-50/40',
                  border: 'border-blue-200',
                  badge: 'bg-blue-100 text-blue-800 border-blue-200',
                  icon: Building2,
                  iconColor: 'text-blue-600',
                  btn: 'bg-blue-700 hover:bg-blue-800'
                },
                ngo: {
                  bg: 'bg-emerald-50/40',
                  border: 'border-emerald-200',
                  badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
                  icon: HeartHandshake,
                  iconColor: 'text-emerald-600',
                  btn: 'bg-emerald-700 hover:bg-emerald-800'
                }
              }[account.role];

              const RoleIcon = roleColors.icon;

              return (
                <div 
                  key={account.email} 
                  className={`p-4 rounded-xl border ${roleColors.border} ${roleColors.bg} flex flex-col justify-between hover:shadow-md transition-all duration-200`}
                >
                  <div>
                    {/* Top Row: Role + Budget/Status */}
                    <div className="flex items-center justify-between mb-2">
                      <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${roleColors.badge}`}>
                        <RoleIcon className="w-3 h-3" />
                        <span>{account.roleLabel}</span>
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 border border-stone-200">
                        {account.budgetBadge}
                      </span>
                    </div>

                    {/* Org & Person Name */}
                    <div className="mb-3">
                      <h4 className="font-bold text-sm text-stone-900 leading-tight">
                        {account.orgName}
                      </h4>
                      <p className="text-xs text-stone-600 font-medium">
                        {account.name} • <span className="text-stone-500">{account.designation}</span>
                      </p>
                    </div>

                    {/* ID & Password Box */}
                    <div className="bg-white rounded-lg p-2.5 border border-stone-200 space-y-2 mb-3 shadow-xs">
                      {/* Email/ID */}
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-1.5 text-stone-500 font-medium">
                          <span className="text-[10px] uppercase font-bold text-stone-400">User ID:</span>
                          <code className="text-stone-900 font-mono font-semibold select-all text-[11px]">{account.email}</code>
                        </div>
                        <button
                          onClick={() => handleCopy(account.email, 'id', account.email)}
                          className="px-2 py-0.5 rounded text-[10px] font-medium bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center space-x-1 transition-colors"
                          title="Copy User ID"
                        >
                          {isIdCopied ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-700 font-semibold">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3 text-stone-500" />
                              <span>Copy ID</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Password */}
                      <div className="flex items-center justify-between text-xs pt-1.5 border-t border-stone-100">
                        <div className="flex items-center space-x-1.5 text-stone-500 font-medium">
                          <span className="text-[10px] uppercase font-bold text-stone-400">Password:</span>
                          <code className="text-stone-900 font-mono font-semibold select-all text-[11px]">
                            {isRevealed ? account.password : '••••••••••••'}
                          </code>
                          <button
                            onClick={() => toggleReveal(account.email)}
                            className="text-stone-400 hover:text-stone-700 ml-1"
                            title={isRevealed ? 'Hide' : 'Show'}
                          >
                            {isRevealed ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          </button>
                        </div>
                        <button
                          onClick={() => handleCopy(account.password, 'password', account.email)}
                          className="px-2 py-0.5 rounded text-[10px] font-medium bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center space-x-1 transition-colors"
                          title="Copy Password"
                        >
                          {isPwCopied ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-700 font-semibold">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3 text-stone-500" />
                              <span>Copy Password</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Features list */}
                    <div className="text-[11px] text-stone-600 space-y-1 mb-3">
                      <div className="font-semibold text-stone-700 text-[10px] uppercase tracking-wider">What this account sees:</div>
                      {account.features.map((feat, i) => (
                        <div key={i} className="flex items-start space-x-1.5">
                          <span className="text-emerald-600 font-bold leading-none">•</span>
                          <span className="leading-tight">{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Sign In CTA */}
                  <button
                    onClick={() => handleSwitch(account)}
                    disabled={isSwitching}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-bold text-white transition-all shadow-xs flex items-center justify-center space-x-1.5 ${roleColors.btn} disabled:opacity-50`}
                  >
                    {isSwitching ? (
                      <span>Signing in...</span>
                    ) : (
                      <>
                        <span>1-Click Sign In as {account.name.split(' ')[0]}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-stone-100 border-t border-stone-200 flex items-center justify-between text-xs text-stone-600">
          <div className="flex items-center space-x-1.5">
            <Lock className="w-3.5 h-3.5 text-stone-500" />
            <span>Universal fallback password: <code className="bg-stone-200/80 px-1 py-0.5 rounded text-stone-800 font-mono text-[11px]">password123</code> is also accepted for all demo accounts.</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 font-medium text-xs transition-colors"
          >
            Close Directory
          </button>
        </div>
      </div>
    </div>
  );
};
