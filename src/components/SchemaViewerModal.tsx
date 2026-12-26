import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Download, Database } from 'lucide-react';
import { api } from '../api';

interface SchemaViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SchemaViewerModal: React.FC<SchemaViewerModalProps> = ({ isOpen, onClose }) => {
  const [schemaSql, setSchemaSql] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      api.getSchemaSql()
        .then((sql) => setSchemaSql(sql))
        .catch(() => setSchemaSql('-- Failed to fetch schema.sql'))
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(schemaSql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([schemaSql], { type: 'text/sql' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'csr_connect_schema.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-stone-900 text-stone-100 rounded-2xl border border-stone-800 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col csr-modal-enter">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-stone-100 text-base">PostgreSQL Database Schema (schema.sql)</h3>
              <p className="text-xs text-stone-400">Section 135 Compliant: Users, Organizations, Projects, Categories, Pledges, Milestones, ImpactReports, Documents</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-stone-800 hover:bg-stone-700 text-stone-200 transition-colors flex items-center space-x-1.5 border border-stone-700"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy SQL'}</span>
            </button>
            <button
              onClick={handleDownload}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors flex items-center space-x-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .sql</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-stone-400 hover:text-stone-200 rounded-lg hover:bg-stone-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Code Content */}
        <div className="flex-1 overflow-auto p-6 font-mono text-xs text-stone-300 leading-relaxed bg-stone-950/80">
          {loading ? (
            <div className="py-20 text-center text-stone-500">Loading SQL schema...</div>
          ) : (
            <pre className="whitespace-pre overflow-x-auto">
              <code>{schemaSql}</code>
            </pre>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-stone-800 text-[11px] text-stone-400 flex items-center justify-between">
          <span>Target Database: PostgreSQL 14+ / Cloud SQL</span>
          <span className="text-emerald-400 font-semibold">Includes Schedule VII Seed & Referential Integrity Indexes</span>
        </div>

      </div>
    </div>
  );
};
