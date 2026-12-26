import React, { useState } from 'react';
import { X, Building2, CheckCircle2, ShieldCheck, AlertCircle, CreditCard, Sparkles } from 'lucide-react';
import { Project } from '../types';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

interface PledgeModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  onPledgeSuccess: () => void;
  onOpenCheckout?: (amount: number, notes: string, csrCycle: string) => void;
}

export const PledgeModal: React.FC<PledgeModalProps> = ({
  isOpen,
  onClose,
  project,
  onPledgeSuccess,
  onOpenCheckout
}) => {
  const { organization, user } = useAuth();
  const [amount, setAmount] = useState<number>(1000000); // 10 Lakhs default
  const [csrCycle, setCsrCycle] = useState('FY 2025-26');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const presets = [
    { label: '₹5 Lakhs', val: 500000 },
    { label: '₹10 Lakhs', val: 1000000 },
    { label: '₹25 Lakhs', val: 2500000 },
    { label: '₹50 Lakhs', val: 5000000 },
    { label: '₹1 Crore', val: 10000000 }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount < 100000) {
      setError('Minimum CSR pledge amount is ₹1,00,000 (₹1 Lakh).');
      return;
    }
    if (amount > 100000000) {
      setError('Maximum CSR pledge amount is ₹10,00,00,000 (₹10 Crore).');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await api.pledges.create({
        projectId: project.id,
        amount,
        corporateNotes: notes,
        csrCycle
      });
      onPledgeSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit pledge');
    } finally {
      setLoading(false);
    }
  };

  const remaining = Math.max(0, project.targetBudget - project.raisedAmount);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-lg overflow-hidden csr-modal-enter">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-stone-900 text-base">Pledge CSR Funds</h3>
              <p className="text-xs text-stone-500">Connecting Corporate Capital to Verified Impact</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-stone-400 hover:text-stone-700 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Project Summary Box */}
          <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 text-xs space-y-1.5">
            <div className="font-bold text-stone-900 line-clamp-1">{project.title}</div>
            <div className="text-stone-500 flex items-center space-x-2">
              <span>NGO: <strong className="text-stone-700">{project.ngoName}</strong></span>
              <span>•</span>
              <span>State: <strong className="text-stone-700">{project.state}</strong></span>
            </div>
            <div className="flex items-center justify-between pt-1 text-stone-600">
              <span>Target: ₹{(project.targetBudget / 100000).toFixed(1)} Lakhs</span>
              <span>Funding Deficit: <strong className="text-emerald-700">₹{(remaining / 100000).toFixed(1)} Lakhs</strong></span>
            </div>
          </div>

          {/* Quick Preset Buttons */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-2">Select Pledge Amount</label>
            <div className="grid grid-cols-3 gap-2 mb-2">
              {presets.slice(0, 3).map((p) => (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => setAmount(p.val)}
                  className={`py-2 px-2.5 rounded-lg text-xs font-semibold border transition-all ${
                    amount === p.val
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {presets.slice(3).map((p) => (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => setAmount(p.val)}
                  className={`py-2 px-2.5 rounded-lg text-xs font-semibold border transition-all ${
                    amount === p.val
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Amount Input */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Custom Amount (INR ₹)</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-stone-500 font-bold text-sm">₹</span>
              <input
                type="number"
                min={100000}
                max={100000000}
                step={50000}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full pl-8 pr-4 py-2 border border-stone-300 rounded-xl text-sm font-semibold text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <p className="text-[11px] text-stone-500 mt-1">
              ₹{amount.toLocaleString('en-IN')} ({amount >= 10000000 ? `${(amount / 10000000).toFixed(2)} Crore` : `${(amount / 100000).toFixed(2)} Lakhs`}) · Min ₹1L, Max ₹10 Cr
            </p>
          </div>

          {/* CSR Cycle */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">CSR Financial Year Cycle</label>
            <select
              value={csrCycle}
              onChange={(e) => setCsrCycle(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-sm text-stone-800 bg-white"
            >
              <option value="FY 2025-26">FY 2025-26 (Current Financial Year)</option>
              <option value="FY 2026-27">FY 2026-27 (Advance Allocation)</option>
              <option value="Multi-Year Ongoing Project">Multi-Year Ongoing Project (Section 135(6))</option>
            </select>
          </div>

          {/* Notes / Special Instructions */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Corporate Notes / CSR Committee Reference</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Approved under Board CSR Resolution No. 41. Tranche disbursement subject to MoU execution."
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Compliance Guarantee */}
          <div className="flex items-start space-x-2 text-[11px] text-stone-500 bg-emerald-50/50 p-2.5 rounded-xl border border-emerald-100">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              This pledge creates a binding connection workflow. Funds are tracked against verified milestones and Form CSR-1 compliance before formal disbursement.
            </span>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2">
            {onOpenCheckout ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCheckout(amount, notes, csrCycle);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-xs flex items-center justify-center space-x-1.5"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Instant Checkout & Disburse</span>
              </button>
            ) : <div />}

            <div className="flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-xs disabled:opacity-50 flex items-center space-x-1.5"
              >
                {loading ? (
                  <span>Submitting Pledge...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirm Pledge (MoU)</span>
                  </>
                )}
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};
