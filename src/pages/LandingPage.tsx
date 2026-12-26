import React, { useState, useEffect } from 'react';
import {
  HeartHandshake,
  ShieldCheck,
  Building2,
  ArrowRight,
  CheckCircle2,
  MapPin,
  CreditCard
} from 'lucide-react';
import { Project, Category, PublicStats } from '../types';
import { api } from '../api';
import { BG_3D_SCULPTURE, resolveMediaUrl } from '../utils/media';
import { formatCompactINR } from '../utils/format';
import { PaymentCheckoutModal } from '../components/PaymentCheckoutModal';

interface LandingPageProps {
  onNavigate: (view: string, id?: string) => void;
  onOpenScheduleVII: () => void;
  onOpenSchema: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigate,
  onOpenScheduleVII,
  onOpenSchema
}) => {
  const [featuredProjects, setFeaturedProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [quickCheckoutProject, setQuickCheckoutProject] = useState<Project | null>(null);
  const [stats, setStats] = useState<PublicStats>({
    totalPledged: 31500000,
    totalDisbursed: 12500000,
    verifiedNgos: 4,
    verifiedCorporates: 4,
    activeProjects: 5,
    statesCovered: 5,
    beneficiaries: 170500
  });

  const loadLandingData = async () => {
    try {
      const [catRes, projRes, statsRes] = await Promise.all([
        api.projects.getCategories(),
        api.projects.list({ isFeatured: true }),
        api.projects.getStats()
      ]);
      setCategories(catRes.categories || []);
      setFeaturedProjects((projRes.projects || []).slice(0, 3));
      if (statsRes.stats) {
        setStats(statsRes.stats);
      }
    } catch (err) {
      console.error('Failed to load landing page data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLandingData();
  }, []);

  return (
    <div className="min-h-screen">
      {/* Hero Section with Transparent 3D Frosted-Glass Sculpture */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-stone-950 to-slate-950 text-white pt-14 pb-20 lg:pt-20 lg:pb-24">
        {/* Transparent 3D sculptural backdrop anchored right */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -right-24 sm:-right-12 lg:right-4 top-1/2 -translate-y-1/2 w-[520px] sm:w-[680px] lg:w-[760px] opacity-[0.28] lg:opacity-[0.36]"
        >
          <img
            src={BG_3D_SCULPTURE}
            alt=""
            className="csr-bg-float w-full h-auto object-contain rounded-full mix-blend-screen invert brightness-110 contrast-125"
            style={{
              maskImage: 'radial-gradient(circle at center, black 42%, transparent 74%)',
              WebkitMaskImage: 'radial-gradient(circle at center, black 42%, transparent 74%)'
            }}
          />
        </div>

        {/* Soft emerald ambient depth */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_18%_25%,rgba(16,185,129,0.22),transparent_58%)] pointer-events-none"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-8">
              <p className="text-xs font-medium text-emerald-300 tracking-wide mb-4">
                Section 135 &amp; Schedule VII Compliant Infrastructure · Companies Act, 2013
              </p>

              <h1 className="text-[clamp(2.25rem,4.2vw,3.75rem)] font-bold text-white tracking-tight leading-[1.1] mb-6 max-w-3xl">
                Connecting India&apos;s Corporate Capital with Verified Grassroots Impact.
              </h1>

              <p className="text-base sm:text-lg text-stone-300 leading-relaxed mb-8 max-w-2xl">
                A transparent, audit-ready platform where Corporates discover verified NGOs, commit statutory CSR funds, pay via escrow checkout with 80G receipts, and track on-ground milestones.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  id="hero-explore-btn"
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="px-6 py-3 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/40 transition-all flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>Browse CSR Initiatives</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  id="hero-list-project-btn"
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="px-5 py-3 rounded-xl text-sm font-medium bg-white/10 hover:bg-white/15 text-stone-100 border border-white/20 transition-all whitespace-nowrap shrink-0"
                >
                  Sign In / Register NGO
                </button>

                <button
                  id="hero-schema-btn"
                  type="button"
                  onClick={onOpenSchema}
                  className="px-4 py-3 rounded-xl text-xs font-medium text-stone-300 hover:text-white underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
                >
                  View SQL Schema
                </button>
              </div>
            </div>

            {/* Subtle right-hand focal framing showing the live featured grant shortcut */}
            <div className="lg:col-span-4 hidden lg:block">
              {featuredProjects[0] && (
                <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 text-white space-y-4 shadow-2xl">
                  <div className="flex items-center justify-between text-xs text-emerald-200">
                    <span>Featured Escrow Call</span>
                    <span className="font-mono tabular-nums">
                      {Math.min(100, Math.round((featuredProjects[0].raisedAmount / Math.max(1, featuredProjects[0].targetBudget)) * 100))}% funded
                    </span>
                  </div>
                  <h3 className="text-base font-semibold leading-snug line-clamp-2">
                    {featuredProjects[0].title}
                  </h3>
                  <p className="text-xs text-stone-300">
                    {featuredProjects[0].ngoName} · {featuredProjects[0].state}
                  </p>
                  <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.round((featuredProjects[0].raisedAmount / Math.max(1, featuredProjects[0].targetBudget)) * 100))}%`
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-emerald-300 font-semibold">
                      {formatCompactINR(featuredProjects[0].raisedAmount)} raised
                    </span>
                    <span className="text-stone-300">
                      of {formatCompactINR(featuredProjects[0].targetBudget)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickCheckoutProject(featuredProjects[0])}
                    className="w-full py-2.5 px-4 rounded-xl bg-white text-emerald-950 hover:bg-emerald-50 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Instant Checkout</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Live Platform Metrics Strip (full-width row below split) */}
          <div className="mt-14 pt-8 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            <div>
              <div className="text-xs text-stone-400">CSR Capital Raised</div>
              <div className="text-2xl sm:text-3xl font-bold text-emerald-400 font-mono tabular-nums mt-1">
                {formatCompactINR(stats.totalPledged)}
              </div>
              <div className="text-xs text-stone-400 mt-1">Tracked across live initiatives</div>
            </div>

            <div>
              <div className="text-xs text-stone-400">Verified NGO Partners</div>
              <div className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums mt-1">
                {stats.verifiedNgos} Active
              </div>
              <div className="text-xs text-stone-400 mt-1">CSR-1, 12A &amp; 80G cleared</div>
            </div>

            <div>
              <div className="text-xs text-stone-400">Active Initiatives</div>
              <div className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums mt-1">
                {stats.activeProjects} Projects
              </div>
              <div className="text-xs text-stone-400 mt-1">Spanning {stats.statesCovered} Indian states</div>
            </div>

            <div>
              <div className="text-xs text-stone-400">Target Beneficiaries</div>
              <div className="text-2xl sm:text-3xl font-bold text-amber-300 font-mono tabular-nums mt-1">
                {stats.beneficiaries.toLocaleString('en-IN')}+
              </div>
              <div className="text-xs text-stone-400 mt-1">Measured with field audits</div>
            </div>
          </div>
        </div>
      </section>

      {/* Schedule VII Pillars Overview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <p className="text-xs font-medium text-emerald-700 mb-1.5">Statutory Alignment</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
              India CSR Schedule VII Focus Areas
            </h2>
            <p className="text-sm text-stone-600 mt-1.5 max-w-xl">
              Initiatives categorized strictly under the approved developmental clauses of the Companies Act, 2013.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenScheduleVII}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>View All Clauses</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.slice(0, 6).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate('explore', cat.id)}
              className="text-left p-5 rounded-2xl bg-white/85 backdrop-blur-xs border border-stone-200 hover:border-emerald-500 hover:shadow-sm transition-all group flex flex-col justify-between min-h-[128px]"
            >
              <div>
                <div className="text-xs font-mono text-emerald-700 font-medium">{cat.scheduleItem}</div>
                <h3 className="text-sm font-bold text-stone-900 mt-1.5 group-hover:text-emerald-800 transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-stone-500 mt-1.5 line-clamp-2 leading-relaxed">
                  {cat.description}
                </p>
              </div>
              <div className="mt-3 text-xs text-emerald-700 font-semibold flex items-center gap-1">
                <span>Browse category</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Verified Initiatives */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs font-medium text-sky-700 mb-1.5">Active Sponsorship Calls</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
              Featured Verified CSR Initiatives
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="text-xs font-semibold text-stone-700 hover:text-stone-900 flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="bg-white rounded-2xl border border-stone-200 overflow-hidden animate-pulse">
                <div className="h-48 bg-stone-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 bg-stone-200 rounded w-1/2" />
                  <div className="h-4 bg-stone-200 rounded w-full" />
                  <div className="h-3 bg-stone-200 rounded w-4/5" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredProjects.map((p) => {
              const pct = p.targetBudget > 0 ? Math.min(100, Math.round((p.raisedAmount / p.targetBudget) * 100)) : 0;
              return (
                <article
                  key={p.id}
                  className="bg-white/95 backdrop-blur-xs rounded-2xl border border-stone-200 overflow-hidden hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div
                    onClick={() => onNavigate('project-detail', p.id)}
                    className="cursor-pointer"
                  >
                    <div className="relative aspect-[4/3] w-full bg-stone-100 overflow-hidden">
                      <img
                        src={resolveMediaUrl(p.coverImage, p.categoryId)}
                        alt={p.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-white font-medium">
                        <span className="truncate">{p.categoryName || 'Schedule VII CSR'}</span>
                        <span className="flex items-center gap-1 shrink-0 ml-2">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                          Verified
                        </span>
                      </div>
                    </div>

                    <div className="p-5">
                      <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-2 truncate">
                        <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span>{p.district ? `${p.district}, ` : ''}{p.state}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{p.ngoName}</span>
                      </div>

                      <h3 className="font-bold text-stone-900 text-sm leading-snug line-clamp-2 group-hover:text-emerald-700 transition-colors">
                        {p.title}
                      </h3>

                      <p className="text-xs text-stone-600 line-clamp-2 mt-2 leading-relaxed">
                        {p.summary}
                      </p>
                    </div>
                  </div>

                  <div className="p-5 pt-3 border-t border-stone-100 space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                        <span className="font-bold text-stone-900">{formatCompactINR(p.raisedAmount)} raised</span>
                        <span className="text-stone-500">Goal {formatCompactINR(p.targetBudget)}</span>
                      </div>
                      <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-600 rounded-full transition-all duration-300" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex items-center justify-between text-xs text-stone-500 tabular-nums">
                        <span>{pct}% funded</span>
                        <span>{p.expectedBeneficiaries.toLocaleString('en-IN')} beneficiaries</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onNavigate('project-detail', p.id)}
                        className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold border border-stone-200 text-stone-700 hover:bg-stone-50 transition-colors"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickCheckoutProject(p)}
                        className="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors flex items-center justify-center gap-1.5"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Pay / Contribute</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Tri-Party Workflow Overview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-stone-200/80">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium text-emerald-700 mb-1.5">Engineered for Accountability</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
            The Three-Pillar CSR Workflow
          </h2>
          <p className="text-sm text-stone-600 mt-1.5">
            Strict role isolation, multi-tier verification, escrow disbursements, and real-time statutory documentation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="pb-6 md:pb-0 border-b md:border-b-0 md:border-r border-stone-200/80 md:pr-8 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-stone-900 text-base">01. For Corporates</h3>
            <ul className="space-y-2 text-xs text-stone-600 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>Filter verified projects by Schedule VII clause, state, and funding gap.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>Disburse via Net Banking, RTGS Escrow, Corporate Card, or CSR Wallet (₹1L–₹10 Cr).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>Download 80G tax receipts and Form CSR-2 annual compliance summaries.</span>
              </li>
            </ul>
          </div>

          <div className="pb-6 md:pb-0 border-b md:border-b-0 md:border-r border-stone-200/80 md:pr-8 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-stone-900 text-base">02. For Verified NGOs</h3>
            <ul className="space-y-2 text-xs text-stone-600 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Verify once with NITI Aayog Darpan ID, Form CSR-1, 12A, and 80G.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Publish initiatives, accept corporate pledges, and log milestones.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Submit audited quarterly impact reports with ground documentation.</span>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 text-purple-700 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-stone-900 text-base">03. Regulatory Oversight</h3>
            <ul className="space-y-2 text-xs text-stone-600 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <span>Strict separation between Corporate Registrar Desk and NGO Registrar Desk.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <span>Two-tier approval escalating vetted dossiers to the Head Admin.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <span>Real-time moderation, beneficiary audits, and nationwide analytics.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* CTA Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-emerald-900 to-teal-950 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
              Ready to deploy your corporate CSR allocation?
            </h3>
            <p className="text-sm text-emerald-100 max-w-lg">
              Explore verified programs, commit MoU pledges, or execute direct escrow transfers with instant 80G receipts.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-white text-emerald-950 hover:bg-emerald-50 transition-colors whitespace-nowrap"
            >
              Browse Initiatives
            </button>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-emerald-950/70 text-white border border-emerald-700 hover:bg-emerald-900 transition-colors whitespace-nowrap"
            >
              Create Account
            </button>
          </div>
        </div>
      </section>

      {quickCheckoutProject && (
        <PaymentCheckoutModal
          isOpen={true}
          onClose={() => setQuickCheckoutProject(null)}
          project={quickCheckoutProject}
          defaultAmount={200000}
          onPaymentSuccess={() => {
            loadLandingData();
          }}
        />
      )}
    </div>
  );
};
