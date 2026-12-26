import React from 'react';
import { HeartHandshake, ShieldCheck, ExternalLink } from 'lucide-react';
import { RegulatoryTopic } from './RegulatoryInfoModal';

export const Footer: React.FC<{
  onOpenScheduleVII: () => void;
  onOpenSchema: () => void;
  onOpenRegulatoryTopic: (topic: RegulatoryTopic) => void;
}> = ({ onOpenScheduleVII, onOpenSchema, onOpenRegulatoryTopic }) => {
  return (
    <footer className="relative z-10 bg-stone-950 text-stone-300 border-t border-stone-800 text-sm mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <span className="text-lg font-bold text-white tracking-tight font-display">CSR Connect</span>
            </div>
            <p className="text-stone-400 text-xs leading-relaxed max-w-md">
              Bridging India&apos;s corporate CSR capital with ground-level verified social impact. Built in compliance with Section 135 and Schedule VII of the Companies Act, 2013 and NITI Aayog NGO-Darpan guidelines.
            </p>
            <div className="flex items-center space-x-2 text-xs text-stone-400 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Mandatory MCA CSR-1, 12A, 80G & Darpan ID Validation</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-stone-200 mb-3">Regulatory Pillars</h4>
            <ul className="space-y-2 text-xs text-stone-400">
              <li>
                <button
                  type="button"
                  onClick={onOpenScheduleVII}
                  className="hover:text-emerald-400 transition-colors text-left"
                >
                  Schedule VII Approved Activities
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenRegulatoryTopic('section135')}
                  className="hover:text-emerald-400 transition-colors text-left"
                >
                  Section 135 2% CSR Spending Rule
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenRegulatoryTopic('csr1')}
                  className="hover:text-emerald-400 transition-colors text-left"
                >
                  MCA Form CSR-1 Registration
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenRegulatoryTopic('darpan')}
                  className="hover:text-emerald-400 transition-colors text-left"
                >
                  NITI Aayog NGO Darpan Portal
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-stone-200 mb-3">Audit & Schema</h4>
            <ul className="space-y-2 text-xs text-stone-400">
              <li>
                <button
                  type="button"
                  onClick={onOpenSchema}
                  className="hover:text-sky-400 transition-colors text-left"
                >
                  PostgreSQL DDL Database Schema
                </button>
              </li>
              <li>
                <a
                  href="/api/schema.sql"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-sky-400 flex items-center space-x-1 transition-colors"
                >
                  <span>Raw schema.sql API</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a
                  href="/api/health"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-emerald-400 flex items-center space-x-1 transition-colors"
                >
                  <span>Backend Health Endpoint</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-stone-800 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500">
          <div>
            © {new Date().getFullYear()} CSR Connect. Transparent corporate philanthropy across India.
          </div>
          <div className="flex items-center space-x-3 mt-3 sm:mt-0">
            <span>Companies Act, 2013</span>
            <span aria-hidden="true">·</span>
            <span>Section 135 Escrow</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
