import React, { useState } from 'react';
import { X, CheckSquare, AlertCircle } from 'lucide-react';
import { api } from '../api';
import { Milestone } from '../types';

interface AddMilestoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  onMilestoneAdded: (m: Milestone) => void;
}

export const AddMilestoneModal: React.FC<AddMilestoneModalProps> = ({
  isOpen,
  onClose,
  projectId,
  onMilestoneAdded
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('2025-08-30');
  const [weightPercentage, setWeightPercentage] = useState<number>(25);
  const [fundsAllocated, setFundsAllocated] = useState<number>(1000000);
  const [proofDescription, setProofDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !targetDate || weightPercentage <= 0) {
      setError('Please provide title, target date, and a valid weight percentage');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.milestones.create({
        projectId,
        title,
        description,
        targetDate,
        weightPercentage: Number(weightPercentage),
        fundsAllocated: Number(fundsAllocated),
        proofDescription
      });

      onMilestoneAdded(res.milestone);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to add milestone');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-lg overflow-hidden csr-modal-enter">
        
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-stone-900 text-base">Add Implementation Milestone</h3>
              <p className="text-xs text-stone-500">Track progress & disburse corporate funds upon completion</p>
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
            <label className="block text-xs font-semibold text-stone-700 mb-1">Milestone Deliverable Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Procurement & Installation of 25 Solar RO Plants"
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900 focus:ring-2 focus:ring-teal-600 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Detailed Deliverables & Scope</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Hardware specs, vendor engagement, local panchayat permission..."
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Target Completion Date *</label>
              <input
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Weight Percentage (%) *</label>
              <input
                type="number"
                min="1"
                max="100"
                required
                value={weightPercentage}
                onChange={(e) => setWeightPercentage(Number(e.target.value))}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Estimated Funds Allocated (INR ₹)</label>
            <input
              type="number"
              min="0"
              step="10000"
              value={fundsAllocated}
              onChange={(e) => setFundsAllocated(Number(e.target.value))}
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Verification Proof Required</label>
            <input
              type="text"
              value={proofDescription}
              onChange={(e) => setProofDescription(e.target.value)}
              placeholder="e.g. Geo-tagged photographs, Panchayati Raj NOC, Vendor bills"
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
            />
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
              className="px-5 py-2 text-xs font-bold bg-teal-700 hover:bg-teal-800 text-white rounded-xl shadow-sm disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Add Milestone'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
