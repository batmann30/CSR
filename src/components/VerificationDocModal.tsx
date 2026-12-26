import React, { useState } from 'react';
import { X, Upload, ShieldCheck, AlertCircle, FileCheck } from 'lucide-react';
import { api } from '../api';
import { DocumentRecord } from '../types';

interface VerificationDocModalProps {
  isOpen: boolean;
  onClose: () => void;
  organizationId: string;
  onDocUploaded: (doc: DocumentRecord) => void;
}

export const VerificationDocModal: React.FC<VerificationDocModalProps> = ({
  isOpen,
  onClose,
  organizationId,
  onDocUploaded
}) => {
  const [docType, setDocType] = useState('csr_1_certificate');
  const [fileName, setFileName] = useState('');
  const [fileUrl, setFileUrl] = useState('https://csrconnect.in/docs/ngo_compliance_cert.pdf');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docType || !fileName) {
      setError('Please provide document type and file name');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.organizations.uploadDocument(organizationId, {
        documentType: docType,
        fileName: fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`,
        fileUrl: fileUrl || 'https://csrconnect.in/docs/compliance_proof.pdf',
        fileSizeBytes: 340000
      });

      onDocUploaded(res.document);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to upload compliance certificate');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-lg overflow-hidden csr-modal-enter">
        
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-stone-900 text-base">Upload Compliance Certificate</h3>
              <p className="text-xs text-stone-500">Government compliance verification documents</p>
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
            <label className="block text-xs font-semibold text-stone-700 mb-1">Document Type *</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900 bg-white"
            >
              <option value="csr_1_certificate">MCA Form CSR-1 Registration Certificate</option>
              <option value="darpan_id_proof">NITI Aayog NGO-Darpan Registration Certificate</option>
              <option value="section_80g">Income Tax Section 80G Exemption Order</option>
              <option value="section_12a">Income Tax Section 12A/12AB Exemption Order</option>
              <option value="pan_card">Trust/Society PAN Card</option>
              <option value="audit_report">Latest Audited Financial Statement & Balance Sheet</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">File Name / Label *</label>
            <input
              type="text"
              required
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="e.g. MCA_Form_CSR1_Certificate_2025.pdf"
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Document Source / Hosted PDF URL</label>
            <input
              type="url"
              value={fileUrl}
              onChange={(e) => setFileUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
            />
          </div>

          <div className="p-3 bg-amber-50/70 border border-amber-200/60 rounded-xl text-[11px] text-amber-900 flex items-start space-x-2">
            <FileCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              Once uploaded, our Regulatory Administration team will cross-verify your CSR-1 and Darpan registration numbers against the official MCA & NITI Aayog registries within 24-48 business hours.
            </span>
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
              className="px-5 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl shadow-sm disabled:opacity-50 flex items-center space-x-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{loading ? 'Uploading...' : 'Upload for Verification'}</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
