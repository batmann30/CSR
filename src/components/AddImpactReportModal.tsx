import React, { useState } from 'react';
import { X, FileText, AlertCircle, Image as ImageIcon } from 'lucide-react';
import { api } from '../api';
import { ImpactReport } from '../types';
import { PROJECT_COVER_PRESETS } from '../utils/media';

interface AddImpactReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  onReportSubmitted: (r: ImpactReport) => void;
}

export const AddImpactReportModal: React.FC<AddImpactReportModalProps> = ({
  isOpen,
  onClose,
  projectId,
  onReportSubmitted
}) => {
  const [title, setTitle] = useState('');
  const [reportingPeriod, setReportingPeriod] = useState('Q2 FY 2025-26');
  const [beneficiariesReached, setBeneficiariesReached] = useState<number>(12000);
  const [fundsUtilized, setFundsUtilized] = useState<number>(2500000);
  const [narrativeSummary, setNarrativeSummary] = useState('');
  const [photoUrl, setPhotoUrl] = useState(PROJECT_COVER_PRESETS[0].url);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !reportingPeriod || beneficiariesReached < 0 || fundsUtilized < 0 || !narrativeSummary) {
      setError('Please fill in all mandatory fields');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.impactReports.create({
        projectId,
        title,
        reportingPeriod,
        beneficiariesReached: Number(beneficiariesReached),
        fundsUtilized: Number(fundsUtilized),
        narrativeSummary,
        mediaUrls: photoUrl ? [photoUrl] : []
      });

      onReportSubmitted(res.impactReport);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit impact report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="csr-modal-enter bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-lg overflow-hidden">
        
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-stone-900 text-base">Submit CSR Impact Report</h3>
              <p className="text-xs text-stone-500">Provide verified beneficiary counts & fund utilization metrics</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-stone-400 hover:text-stone-700 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Report Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Mid-term Assessment & Student Attendance Evaluation"
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900 focus:ring-2 focus:ring-indigo-600 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Reporting Period *</label>
              <input
                type="text"
                required
                value={reportingPeriod}
                onChange={(e) => setReportingPeriod(e.target.value)}
                placeholder="e.g. Q1 FY 2025-26"
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Beneficiaries Reached *</label>
              <input
                type="number"
                min="0"
                required
                value={beneficiariesReached}
                onChange={(e) => setBeneficiariesReached(Number(e.target.value))}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Funds Utilized (INR ₹) *</label>
            <input
              type="number"
              min="0"
              step="10000"
              required
              value={fundsUtilized}
              onChange={(e) => setFundsUtilized(Number(e.target.value))}
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
            />
            <span className="text-[11px] text-stone-500">
              ₹{(fundsUtilized / 100000).toFixed(2)} Lakhs
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Narrative Summary & Findings *</label>
            <textarea
              rows={4}
              required
              value={narrativeSummary}
              onChange={(e) => setNarrativeSummary(e.target.value)}
              placeholder="Describe on-ground progress, baseline shift, challenges overcome, local governance partnerships..."
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-stone-700">Field Photo</label>
            <div className="grid grid-cols-5 gap-2">
              {PROJECT_COVER_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setPhotoUrl(preset.url)}
                  title={preset.label}
                  className={`relative rounded-lg overflow-hidden border-2 h-12 transition-all ${
                    photoUrl === preset.url ? 'border-indigo-600 ring-2 ring-indigo-200' : 'border-stone-200 opacity-80 hover:opacity-100'
                  }`}
                >
                  <img src={preset.src} alt={preset.label} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-stone-400">
                <ImageIcon className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="Or paste custom URL..."
                className="w-full pl-9 pr-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-stone-100 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-bold bg-indigo-700 hover:bg-indigo-800 text-white rounded-xl shadow-sm disabled:opacity-50"
            >
              {loading ? 'Submitting...' : 'Publish Impact Report'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
