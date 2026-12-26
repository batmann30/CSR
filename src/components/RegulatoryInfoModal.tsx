import React from 'react';
import { X, ShieldCheck, BookOpen, Building2, FileCheck2 } from 'lucide-react';

export type RegulatoryTopic = 'section135' | 'csr1' | 'darpan';

interface RegulatoryInfoModalProps {
  topic: RegulatoryTopic | null;
  onClose: () => void;
  onExplore: () => void;
}

const TOPICS: Record<
  RegulatoryTopic,
  {
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    points: { heading: string; body: string }[];
  }
> = {
  section135: {
    title: 'Section 135 · 2% CSR Spending Rule',
    subtitle: 'Companies Act, 2013 & CSR Policy Rules, 2014',
    icon: <Building2 className="w-5 h-5 text-emerald-700" />,
    points: [
      {
        heading: 'Applicability Thresholds',
        body: 'Mandatory for companies with net worth ≥ ₹500 Crore, turnover ≥ ₹1,000 Crore, or net profit ≥ ₹5 Crore during the immediately preceding financial year.'
      },
      {
        heading: 'Minimum Annual Allocation',
        body: 'Every eligible company must spend at least 2% of its average net profits made during the three immediately preceding financial years on approved Schedule VII activities.'
      },
      {
        heading: 'Unspent CSR Accounts',
        body: 'Unspent funds for ongoing projects must be transferred to a dedicated Unspent CSR Account within 30 days of financial year-end and spent within three subsequent financial years.'
      }
    ]
  },
  csr1: {
    title: 'MCA Form CSR-1 Registration',
    subtitle: 'Mandatory Filing for Implementing Agencies',
    icon: <FileCheck2 className="w-5 h-5 text-blue-700" />,
    points: [
      {
        heading: 'Unique CSR Registration Number',
        body: 'Every NGO, Section 8 company, registered public trust, or society undertaking CSR projects must file Form CSR-1 electronically with the Ministry of Corporate Affairs.'
      },
      {
        heading: 'Prerequisite Tax Orders',
        body: 'Applicants must hold valid Income Tax registrations under Section 12A and Section 80G, along with an established track record of at least three years in undertaking similar activities.'
      },
      {
        heading: 'Platform Verification',
        body: 'All partner NGOs listed on CSR Connect undergo Stage-1 verification by the NGO Registrar Desk and final statutory acceptance by the Head Admin before appearing to donors.'
      }
    ]
  },
  darpan: {
    title: 'NITI Aayog NGO-Darpan Portal',
    subtitle: 'National Unique Identity Registry for Non-Profits',
    icon: <BookOpen className="w-5 h-5 text-amber-700" />,
    points: [
      {
        heading: 'Centralized Non-Profit Identification',
        body: 'NGO-Darpan issues a unique alphanumeric Darpan ID (e.g. KA/2017/0158421) connecting voluntary organizations with ministries, government departments, and corporate CSR desks.'
      },
      {
        heading: 'PAN & Trustee Transparency',
        body: 'Linking organizational PAN and governing body member details ensures verifiable accountability and prevents duplicate or fraudulent grant disbursements.'
      },
      {
        heading: 'Audit Trail Integration',
        body: 'Every statutory grant receipt issued through CSR Connect automatically embeds the recipient NGO’s verified Darpan ID, Form CSR-1 number, and Section 80G order reference.'
      }
    ]
  }
};

export const RegulatoryInfoModal: React.FC<RegulatoryInfoModalProps> = ({
  topic,
  onClose,
  onExplore
}) => {
  if (!topic) return null;
  const info = TOPICS[topic];

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="csr-modal-enter bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white border border-stone-200 flex items-center justify-center">
              {info.icon}
            </div>
            <div>
              <h3 className="font-bold text-stone-900 text-base">{info.title}</h3>
              <p className="text-xs text-stone-500">{info.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {info.points.map((pt, idx) => (
            <div key={pt.heading} className="pb-4 border-b border-stone-100 last:border-0 last:pb-0">
              <h4 className="text-sm font-semibold text-stone-900">
                0{idx + 1}. {pt.heading}
              </h4>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">{pt.body}</p>
            </div>
          ))}

          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200/70 flex items-start gap-2.5 text-xs text-emerald-950">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>
              CSR Connect automates compliance checks and embeds these statutory references directly into generated 80G escrow receipts and Form CSR-2 summaries.
            </span>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-stone-100 bg-stone-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-200 transition-colors"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onExplore();
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
          >
            Explore Verified Projects
          </button>
        </div>
      </div>
    </div>
  );
};
