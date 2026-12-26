import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Building2, 
  HeartHandshake, 
  ShieldCheck, 
  Database, 
  BookOpen, 
  LogOut, 
  LogIn, 
  ChevronDown, 
  UserCircle2, 
  Menu, 
  X,
  Compass,
  CheckCircle2,
  Clock,
  Key,
  Sparkles
} from 'lucide-react';

interface NavbarProps {
  currentView: string;
  onNavigate: (view: string, id?: string) => void;
  onOpenSchema: () => void;
  onOpenScheduleVII: () => void;
  onOpenCredentials: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  onOpenSchema,
  onOpenScheduleVII,
  onOpenCredentials
}) => {
  const { user, organization, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getDashboardTarget = () => {
    if (!user) return 'auth';
    if (user.role === 'admin') return 'admin-dashboard';
    if (user.role === 'corporate') return 'corporate-dashboard';
    return 'ngo-dashboard';
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => onNavigate('landing')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 flex items-center justify-center text-white shadow-sm shadow-emerald-500/20">
              <HeartHandshake className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="font-bold text-stone-900 tracking-tight text-lg">CSR Connect</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200/60">
                  India
                </span>
              </div>
              <p className="text-[11px] text-stone-500 font-medium leading-none">Schedule VII Platform</p>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1">
            <button
              id="nav-explore"
              onClick={() => onNavigate('explore')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center space-x-1.5 ${
                currentView === 'explore' 
                  ? 'bg-stone-100 text-stone-900 font-semibold' 
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
              }`}
            >
              <Compass className="w-4 h-4 text-emerald-600" />
              <span>Explore Initiatives</span>
            </button>

            <button
              id="nav-schedule-vii"
              onClick={onOpenScheduleVII}
              className="px-3 py-1.5 rounded-lg text-sm font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-50 transition-colors flex items-center space-x-1.5"
            >
              <BookOpen className="w-4 h-4 text-amber-600" />
              <span>Schedule VII Pillars</span>
            </button>

            <button
              id="nav-sql-schema"
              onClick={onOpenSchema}
              className="px-3 py-1.5 rounded-lg text-sm font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-50 transition-colors flex items-center space-x-1.5"
            >
              <Database className="w-4 h-4 text-blue-600" />
              <span>SQL Schema</span>
            </button>

            {user && (
              <button
                id="nav-dashboard-btn"
                onClick={() => onNavigate(getDashboardTarget())}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  currentView.includes('dashboard')
                    ? 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
                }`}
              >
                {user.role === 'admin' ? 'Admin Console' : user.role === 'corporate' ? 'Corporate Hub' : 'NGO Portal'}
              </button>
            )}
          </nav>

          {/* Right Action / Auth */}
          <div className="hidden md:flex items-center space-x-3">
            
            {/* Credentials Directory Trigger Button */}
            <button
              id="btn-open-credentials"
              onClick={onOpenCredentials}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition-colors flex items-center space-x-1.5 shadow-2xs"
              title="View all test IDs and passwords directory"
            >
              <Key className="w-3.5 h-3.5 text-amber-700" />
              <span>IDs & Passwords</span>
            </button>

            {user ? (
              <div className="flex items-center space-x-3">
                <div 
                  onClick={() => onNavigate(getDashboardTarget())}
                  className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-stone-50 border border-stone-200 cursor-pointer hover:bg-stone-100 transition-colors"
                >
                  <UserCircle2 className="w-5 h-5 text-stone-600" />
                  <div className="text-left">
                    <div className="text-xs font-semibold text-stone-900 leading-tight truncate max-w-[130px]">
                      {organization?.name || user.fullName}
                    </div>
                    <div className="flex items-center space-x-1">
                      <span className={`text-[10px] font-bold uppercase ${
                        user.role === 'admin' ? 'text-purple-600' :
                        user.role === 'corporate' ? 'text-blue-600' : 'text-emerald-600'
                      }`}>
                        {user.role === 'admin'
                          ? (user.adminSubRole === 'head_admin' ? 'Head Admin' : user.adminSubRole === 'ngo_admin' ? 'NGO Admin' : user.adminSubRole === 'corporate_admin' ? 'Corp Admin' : 'Admin')
                          : user.role}
                      </span>
                      {organization?.verificationStatus === 'verified' && (
                        <CheckCircle2 className="w-3 h-3 text-emerald-500 inline" />
                      )}
                      {organization?.verificationStatus === 'pending' && (
                        <span className="text-[9px] text-amber-600 font-medium">(Pending)</span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  id="btn-logout"
                  onClick={logout}
                  className="p-2 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  title="Log out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                id="btn-nav-login"
                onClick={() => onNavigate('auth')}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-700 hover:bg-emerald-800 text-white shadow-sm transition-colors flex items-center space-x-1.5"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In / Register</span>
              </button>
            )}

          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center space-x-2 md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-stone-600 hover:bg-stone-100"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-stone-200 bg-white px-4 pt-3 pb-6 space-y-3">
          <button
            onClick={() => { onNavigate('explore'); setMobileMenuOpen(false); }}
            className="w-full text-left py-2 text-sm font-medium text-stone-700 flex items-center space-x-2"
          >
            <Compass className="w-4 h-4 text-emerald-600" />
            <span>Explore Initiatives</span>
          </button>
          <button
            onClick={() => { onOpenScheduleVII(); setMobileMenuOpen(false); }}
            className="w-full text-left py-2 text-sm font-medium text-stone-700 flex items-center space-x-2"
          >
            <BookOpen className="w-4 h-4 text-amber-600" />
            <span>Schedule VII Pillars</span>
          </button>
          <button
            onClick={() => { onOpenSchema(); setMobileMenuOpen(false); }}
            className="w-full text-left py-2 text-sm font-medium text-stone-700 flex items-center space-x-2"
          >
            <Database className="w-4 h-4 text-blue-600" />
            <span>SQL Schema</span>
          </button>
          
          {user ? (
            <div className="pt-3 border-t border-stone-100">
              <button
                onClick={() => { onNavigate(getDashboardTarget()); setMobileMenuOpen(false); }}
                className="w-full py-2 text-sm font-semibold text-emerald-700 text-left"
              >
                Go to {user.role === 'admin' ? 'Admin Console' : user.role === 'corporate' ? 'Corporate Hub' : 'NGO Portal'}
              </button>
              <button
                onClick={() => { logout(); setMobileMenuOpen(false); }}
                className="w-full py-2 text-sm font-medium text-rose-600 text-left flex items-center space-x-1.5"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => { onNavigate('auth'); setMobileMenuOpen(false); }}
              className="w-full py-2.5 rounded-lg bg-emerald-700 text-white font-semibold text-center text-sm"
            >
              Sign In / Register
            </button>
          )}

          {/* Mobile Credentials Link */}
          <div className="pt-2 border-t border-stone-100">
            <button
              onClick={() => { setMobileMenuOpen(false); onOpenCredentials(); }}
              className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 flex items-center justify-center space-x-2 transition-colors"
            >
              <Key className="w-3.5 h-3.5 text-amber-700" />
              <span>Demo Accounts & Passwords Directory</span>
            </button>
          </div>

        </div>
      )}
    </header>
  );
};
