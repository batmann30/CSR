import React, { useState } from 'react';
import { X, Plus, AlertCircle } from 'lucide-react';
import { Category, Project } from '../types';
import { api } from '../api';
import { PROJECT_COVER_PRESETS } from '../utils/media';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onProjectCreated: (project: Project) => void;
}

const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Gujarat', 
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 
  'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 
  'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
];

export const CreateProjectModal: React.FC<CreateProjectModalProps> = ({
  isOpen,
  onClose,
  categories,
  onProjectCreated
}) => {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'hunger-health');
  const [targetBudget, setTargetBudget] = useState<number>(5000000);
  const [state, setState] = useState('Maharashtra');
  const [district, setDistrict] = useState('');
  const [beneficiaries, setBeneficiaries] = useState<number>(5000);
  const [startDate, setStartDate] = useState('2025-06-01');
  const [endDate, setEndDate] = useState('2026-05-31');
  const [coverImage, setCoverImage] = useState(PROJECT_COVER_PRESETS[2].url);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !targetBudget || !state) {
      setError('Please fill in all mandatory fields');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.projects.create({
        title,
        summary: summary || description.slice(0, 180),
        description,
        categoryId,
        targetBudget: Number(targetBudget),
        state,
        district,
        expectedBeneficiaries: Number(beneficiaries),
        startDate,
        endDate,
        coverImage
      });

      onProjectCreated(res.project);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create initiative listing');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="csr-modal-enter bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-stone-900 text-base">Create New CSR Initiative</h3>
              <p className="text-xs text-stone-500">List an impactful project compliant with Schedule VII</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-stone-400 hover:text-stone-700 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Project Initiative Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Solar Drinking Water Purifiers & Health Kiosks in 20 Villages"
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-sm text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Schedule VII Category *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-800 bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.scheduleItem}: {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Target Budget (INR ₹) *
              </label>
              <input
                type="number"
                min="50000"
                step="50000"
                required
                value={targetBudget}
                onChange={(e) => setTargetBudget(Number(e.target.value))}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-sm font-semibold text-stone-900"
              />
              <span className="text-[11px] text-stone-500">
                ₹{(targetBudget / 100000).toFixed(1)} Lakhs
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">State *</label>
              <select
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-800 bg-white"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">District / Taluk</label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Pune, Satara, etc."
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Expected Beneficiaries *</label>
              <input
                type="number"
                min="10"
                required
                value={beneficiaries}
                onChange={(e) => setBeneficiaries(Number(e.target.value))}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-800 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-800 bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Short Summary (1-2 sentences)</label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="e.g. Deploying 30 digital learning centers for adolescent girl students across drought-hit blocks."
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Detailed Description & Problem Statement *
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the target demographic, core intervention, baseline condition, sustainability model, and expected outcomes..."
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-stone-700">Project Cover Image</label>
            <div className="grid grid-cols-5 gap-2">
              {PROJECT_COVER_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setCoverImage(preset.url)}
                  title={preset.label}
                  className={`relative rounded-xl overflow-hidden border-2 h-14 transition-all ${
                    coverImage === preset.url ? 'border-emerald-600 ring-2 ring-emerald-200' : 'border-stone-200 opacity-80 hover:opacity-100'
                  }`}
                >
                  <img src={preset.src} alt={preset.label} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
            <input
              type="text"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="Or paste a custom image URL"
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
            />
          </div>

          <div className="pt-3 border-t border-stone-100 flex items-center justify-end space-x-3">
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
              className="px-5 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl shadow-sm disabled:opacity-50"
            >
              {loading ? 'Creating Project...' : 'Publish Project Listing'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
