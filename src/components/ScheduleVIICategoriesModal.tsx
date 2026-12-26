import React from 'react';
import { 
  X, 
  HeartPulse, 
  GraduationCap, 
  Users, 
  Leaf, 
  Landmark, 
  ShieldCheck, 
  Trophy, 
  Cpu, 
  Building2, 
  Home, 
  CloudRain,
  ExternalLink
} from 'lucide-react';
import { Category } from '../types';

interface ScheduleVIICategoriesModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onSelectCategory: (categoryId: string) => void;
}

const iconMap: Record<string, React.ReactNode> = {
  HeartPulse: <HeartPulse className="w-5 h-5 text-rose-600" />,
  GraduationCap: <GraduationCap className="w-5 h-5 text-amber-600" />,
  Users: <Users className="w-5 h-5 text-purple-600" />,
  Leaf: <Leaf className="w-5 h-5 text-emerald-600" />,
  Landmark: <Landmark className="w-5 h-5 text-indigo-600" />,
  ShieldCheck: <ShieldCheck className="w-5 h-5 text-teal-600" />,
  Trophy: <Trophy className="w-5 h-5 text-yellow-600" />,
  Cpu: <Cpu className="w-5 h-5 text-blue-600" />,
  Building2: <Building2 className="w-5 h-5 text-orange-600" />,
  Home: <Home className="w-5 h-5 text-cyan-600" />,
  CloudRain: <CloudRain className="w-5 h-5 text-sky-600" />
};

export const ScheduleVIICategoriesModal: React.FC<ScheduleVIICategoriesModalProps> = ({
  isOpen,
  onClose,
  categories,
  onSelectCategory
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col csr-modal-enter">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-stone-100 flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                Companies Act, 2013
              </span>
              <h3 className="font-bold text-stone-900 text-lg">Schedule VII Permissible CSR Activities</h3>
            </div>
            <p className="text-xs text-stone-500 mt-1">
              Under Section 135, eligible Indian corporates must spend at least 2% of average net profits on activities aligned strictly to these statutory items.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              onClick={() => {
                onSelectCategory(cat.id);
                onClose();
              }}
              className="p-4 rounded-xl border border-stone-200 hover:border-emerald-500 hover:bg-emerald-50/30 transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2.5">
                    <div className="p-2 rounded-lg bg-stone-100 group-hover:bg-white transition-colors">
                      {iconMap[cat.icon] || <Leaf className="w-5 h-5 text-emerald-600" />}
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                        {cat.scheduleItem}
                      </span>
                      <h4 className="text-sm font-bold text-stone-900 leading-snug mt-0.5">
                        {cat.name}
                      </h4>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed mt-2">
                  {cat.description}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs text-emerald-700 font-semibold group-hover:translate-x-0.5 transition-transform">
                <span>View projects in this pillar</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-stone-50 border-t border-stone-100 rounded-b-2xl flex items-center justify-between text-xs text-stone-500">
          <span>All initiatives on CSR Connect are verified for strict Schedule VII alignment.</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-colors"
          >
            Close Reference
          </button>
        </div>

      </div>
    </div>
  );
};
