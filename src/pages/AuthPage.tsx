import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Building2, 
  HeartHandshake, 
  ShieldCheck, 
  Lock, 
  Mail, 
  User as UserIcon, 
  MapPin, 
  AlertCircle, 
  CheckCircle2, 
  Zap,
  ArrowRight,
  Key,
  Copy,
  Check,
  Eye,
  EyeOff
} from 'lucide-react';
import { DEMO_CREDENTIALS } from '../components/AccountsCredentialsModal';

interface AuthPageProps {
  onSuccessNavigate: (role: string) => void;
}

const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Gujarat', 
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 
  'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 
  'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
];

export const AuthPage: React.FC<AuthPageProps> = ({ onSuccessNavigate }) => {
  const { login, signup, quickLogin } = useAuth();
  
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [role, setRole] = useState<'corporate' | 'ngo' | 'admin'>('corporate');
  
  // Login Form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Signup Form
  const [fullName, setFullName] = useState('');
  const [designation, setDesignation] = useState('');
  const [phone, setPhone] = useState('');
  const [orgName, setOrgName] = useState('');
  const [orgState, setOrgState] = useState('Maharashtra');
  const [orgCity, setOrgCity] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [darpanId, setDarpanId] = useState('');
  const [csr1Number, setCsr1Number] = useState('');
  const [annualCsrBudget, setAnnualCsrBudget] = useState<number>(20000000);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [quickTab, setQuickTab] = useState<'corporate' | 'ngo' | 'admin'>('corporate');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleFillCredentials = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setMode('login');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await login({ email, password });
      if (res.user.role === 'admin') onSuccessNavigate('admin-dashboard');
      else if (res.user.role === 'corporate') onSuccessNavigate('corporate-dashboard');
      else onSuccessNavigate('ngo-dashboard');
    } catch (err: any) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await signup({
        email,
        password,
        fullName,
        role,
        designation,
        phone,
        orgName,
        orgState,
        orgCity,
        registrationNumber,
        darpanId: role === 'ngo' ? darpanId : undefined,
        csr1Number: role === 'ngo' ? csr1Number : undefined,
        annualCsrBudget: role === 'corporate' ? annualCsrBudget : undefined
      });
      if (res.user.role === 'admin') onSuccessNavigate('admin-dashboard');
      else if (res.user.role === 'corporate') onSuccessNavigate('corporate-dashboard');
      else onSuccessNavigate('ngo-dashboard');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail: string, demoPassword?: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await quickLogin(demoEmail, demoPassword);
      if (res.user.role === 'admin') onSuccessNavigate('admin-dashboard');
      else if (res.user.role === 'corporate') onSuccessNavigate('corporate-dashboard');
      else onSuccessNavigate('ngo-dashboard');
    } catch (err: any) {
      setError(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] bg-stone-50 py-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
      <div className="max-w-xl mx-auto w-full">
        
        {/* Multi-Role Quick Credentials Showcase */}
        <div className="mb-8 bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-stone-900 via-stone-800 to-emerald-950 text-white flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="p-1 rounded-md bg-amber-400/20 text-amber-300">
                <Key className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-bold text-sm text-white leading-tight">Pre-Configured Platform Test Credentials</h3>
                <p className="text-[11px] text-stone-300">Choose a role to inspect credentials or 1-click test their dedicated portal:</p>
              </div>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full">
              12 Demo IDs
            </span>
          </div>

          {/* Role selector tabs */}
          <div className="grid grid-cols-3 bg-stone-100 border-b border-stone-200 text-xs font-bold">
            <button
              onClick={() => setQuickTab('corporate')}
              className={`py-2 px-3 flex items-center justify-center space-x-1.5 transition-colors border-b-2 ${
                quickTab === 'corporate'
                  ? 'bg-white text-blue-700 border-blue-600'
                  : 'text-stone-500 hover:text-stone-800 border-transparent'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Corporate (4)</span>
            </button>

            <button
              onClick={() => setQuickTab('ngo')}
              className={`py-2 px-3 flex items-center justify-center space-x-1.5 transition-colors border-b-2 ${
                quickTab === 'ngo'
                  ? 'bg-white text-emerald-700 border-emerald-600'
                  : 'text-stone-500 hover:text-stone-800 border-transparent'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>NGOs (5)</span>
            </button>

            <button
              onClick={() => setQuickTab('admin')}
              className={`py-2 px-3 flex items-center justify-center space-x-1.5 transition-colors border-b-2 ${
                quickTab === 'admin'
                  ? 'bg-white text-purple-700 border-purple-600'
                  : 'text-stone-500 hover:text-stone-800 border-transparent'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admins (3)</span>
            </button>
          </div>

          {/* Role account cards */}
          <div className="p-3 space-y-2.5 max-h-72 overflow-y-auto bg-stone-50/50">
            {DEMO_CREDENTIALS.filter(a => a.role === quickTab).map((acc) => (
              <div 
                key={acc.email}
                className="bg-white p-3 rounded-xl border border-stone-200 shadow-2xs hover:border-stone-300 transition-all text-xs"
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div>
                    <span className="font-bold text-stone-900 text-xs">{acc.orgName}</span>
                    <div className="text-[11px] text-stone-500">{acc.name} • {acc.designation}</div>
                  </div>
                  <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded bg-stone-100 text-stone-700 border border-stone-200">
                    {acc.budgetBadge}
                  </span>
                </div>

                {/* ID and Password info */}
                <div className="bg-stone-50 rounded-lg p-2 border border-stone-100 flex flex-wrap items-center justify-between gap-2 my-2">
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] uppercase font-bold text-stone-400">ID:</span>
                    <code className="text-[11px] font-mono font-semibold text-stone-900 select-all">{acc.email}</code>
                    <button
                      onClick={() => handleCopy(acc.email, `id-${acc.email}`)}
                      className="text-stone-400 hover:text-stone-700"
                      title="Copy ID"
                    >
                      {copiedField === `id-${acc.email}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] uppercase font-bold text-stone-400">PW:</span>
                    <code className="text-[11px] font-mono font-semibold text-stone-900 select-all">{acc.password}</code>
                    <button
                      onClick={() => handleCopy(acc.password, `pw-${acc.password}`)}
                      className="text-stone-400 hover:text-stone-700"
                      title="Copy Password"
                    >
                      {copiedField === `pw-${acc.password}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 pt-1">
                  <button
                    onClick={() => handleFillCredentials(acc.email, acc.password)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-stone-700 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 transition-colors"
                  >
                    Fill Form
                  </button>
                  <button
                    onClick={() => handleQuickLogin(acc.email, acc.password)}
                    disabled={loading}
                    className="flex-1 py-1 px-3 rounded-lg text-[11px] font-bold text-white bg-emerald-700 hover:bg-emerald-800 transition-colors flex items-center justify-center space-x-1 disabled:opacity-50"
                  >
                    <span>1-Click Sign In as {acc.name.split(' ')[0]}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="px-4 py-2 bg-stone-100 border-t border-stone-200 text-[11px] text-stone-500 flex items-center justify-between">
            <span>Fallback password for all accounts: <code className="font-mono text-stone-700 font-bold">password123</code></span>
            <span className="text-[10px] text-stone-400">Clicking 1-Click Sign In routes directly to dashboard</span>
          </div>
        </div>

        {/* Main Auth Card */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 sm:p-8">
          
          {/* Mode Switcher Tabs */}
          <div className="flex border-b border-stone-200 mb-6">
            <button
              onClick={() => setMode('login')}
              className={`flex-1 py-2.5 text-sm font-bold border-b-2 text-center transition-colors ${
                mode === 'login'
                  ? 'border-emerald-600 text-emerald-800'
                  : 'border-transparent text-stone-400 hover:text-stone-700'
              }`}
            >
              Sign In to Account
            </button>
            <button
              onClick={() => setMode('signup')}
              className={`flex-1 py-2.5 text-sm font-bold border-b-2 text-center transition-colors ${
                mode === 'signup'
                  ? 'border-emerald-600 text-emerald-800'
                  : 'border-transparent text-stone-400 hover:text-stone-700'
              }`}
            >
              Register Organization
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'login' ? (
            /* Login Form */
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Email Address</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-stone-400">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@organization.org"
                    className="w-full pl-9 pr-3 py-2 border border-stone-300 rounded-xl text-sm text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Password</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-stone-400">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 border border-stone-300 rounded-xl text-sm text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  />
                </div>
                <p className="text-[11px] text-stone-400 mt-1">Default demo password for seeded accounts is: <code className="text-stone-600">password123</code></p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl text-sm font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors shadow-sm disabled:opacity-50 mt-2"
              >
                {loading ? 'Authenticating...' : 'Sign In'}
              </button>
            </form>
          ) : (
            /* Register Form */
            <form onSubmit={handleSignupSubmit} className="space-y-4">
              
              {/* Role Selection */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">I am registering as *</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('corporate')}
                    className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                      role === 'corporate'
                        ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600'
                        : 'border-stone-200 hover:border-stone-300 bg-white'
                    }`}
                  >
                    <Building2 className={`w-4 h-4 mb-1.5 ${role === 'corporate' ? 'text-blue-600' : 'text-stone-400'}`} />
                    <div>
                      <div className="text-xs font-bold text-stone-900">Corporate</div>
                      <div className="text-[10px] text-stone-500 leading-tight">Sec 135 Funder</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('ngo')}
                    className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                      role === 'ngo'
                        ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600'
                        : 'border-stone-200 hover:border-stone-300 bg-white'
                    }`}
                  >
                    <HeartHandshake className={`w-4 h-4 mb-1.5 ${role === 'ngo' ? 'text-emerald-600' : 'text-stone-400'}`} />
                    <div>
                      <div className="text-xs font-bold text-stone-900">NGO / Trust</div>
                      <div className="text-[10px] text-stone-500 leading-tight">Implementer</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('admin')}
                    className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                      role === 'admin'
                        ? 'border-purple-600 bg-purple-50/50 ring-1 ring-purple-600'
                        : 'border-stone-200 hover:border-stone-300 bg-white'
                    }`}
                  >
                    <ShieldCheck className={`w-4 h-4 mb-1.5 ${role === 'admin' ? 'text-purple-600' : 'text-stone-400'}`} />
                    <div>
                      <div className="text-xs font-bold text-stone-900">Admin Authority</div>
                      <div className="text-[10px] text-stone-500 leading-tight">MCA Regulator</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Organization Info */}
              <div className="pt-2 border-t border-stone-100 space-y-3">
                <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider">Organization Details</h4>
                
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Organization Name *</label>
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder={role === 'corporate' ? 'e.g. Larsen & Toubro CSR Foundation' : 'e.g. Swades Foundation'}
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">State *</label>
                    <select
                      value={orgState}
                      onChange={(e) => setOrgState(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900 bg-white"
                    >
                      {INDIAN_STATES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">City</label>
                    <input
                      type="text"
                      value={orgCity}
                      onChange={(e) => setOrgCity(e.target.value)}
                      placeholder="e.g. Mumbai"
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
                    />
                  </div>
                </div>

                {role === 'corporate' && (
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Annual CSR Budget (INR ₹)</label>
                    <input
                      type="number"
                      step="100000"
                      value={annualCsrBudget}
                      onChange={(e) => setAnnualCsrBudget(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
                    />
                    <span className="text-[10px] text-stone-500">₹{(annualCsrBudget / 100000).toFixed(1)} Lakhs</span>
                  </div>
                )}

                {role === 'ngo' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">NITI Aayog Darpan ID</label>
                      <input
                        type="text"
                        value={darpanId}
                        onChange={(e) => setDarpanId(e.target.value)}
                        placeholder="e.g. MH/2021/01928"
                        className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">MCA Form CSR-1 No.</label>
                      <input
                        type="text"
                        value={csr1Number}
                        onChange={(e) => setCsr1Number(e.target.value)}
                        placeholder="e.g. CSR0001827"
                        className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
                      />
                    </div>
                  </div>
                )}

                {role === 'admin' && (
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Regulatory Wing / Authority</label>
                    <input
                      type="text"
                      value={darpanId}
                      onChange={(e) => setDarpanId(e.target.value)}
                      placeholder="e.g. MCA CSR Inspection Cell / NITI Aayog Governance"
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
                    />
                    <p className="text-[10px] text-purple-600 mt-1">Admin accounts have full platform oversight and access to the MCA Regulatory Console.</p>
                  </div>
                )}
              </div>

              {/* User Account Info */}
              <div className="pt-2 border-t border-stone-100 space-y-3">
                <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider">Authorized Officer Account</h4>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rajesh Sharma"
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Official Email *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="rajesh@org.in"
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Designation</label>
                    <input
                      type="text"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      placeholder="e.g. Head of CSR"
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl text-sm font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors shadow-sm disabled:opacity-50 mt-2"
              >
                {loading ? 'Creating Account...' : 'Complete Registration'}
              </button>
            </form>
          )}

        </div>
      </div>
    </div>
  );
};
