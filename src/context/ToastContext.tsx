import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  message?: string;
}

interface PromptOptions {
  title: string;
  message: string;
  defaultValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  required?: boolean;
  tone?: 'emerald' | 'rose' | 'blue';
}

interface ToastContextType {
  toast: (title: string, message?: string, variant?: ToastVariant) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
  requestInput: (options: PromptOptions) => Promise<string | null>;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [promptState, setPromptState] = useState<{
    options: PromptOptions;
    value: string;
    error: string | null;
    resolve: (val: string | null) => void;
  } | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((title: string, message?: string, variant: ToastVariant = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, variant, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const success = useCallback((title: string, message?: string) => toast(title, message, 'success'), [toast]);
  const error = useCallback((title: string, message?: string) => toast(title, message, 'error'), [toast]);
  const info = useCallback((title: string, message?: string) => toast(title, message, 'info'), [toast]);

  const requestInput = useCallback((options: PromptOptions) => {
    return new Promise<string | null>((resolve) => {
      setPromptState({
        options,
        value: options.defaultValue ?? '',
        error: null,
        resolve
      });
    });
  }, []);

  const handlePromptConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptState) return;
    const trimmed = promptState.value.trim();
    if (promptState.options.required && !trimmed) {
      setPromptState((prev) => (prev ? { ...prev, error: 'Please enter a note or reason to continue.' } : null));
      return;
    }
    promptState.resolve(trimmed);
    setPromptState(null);
  };

  const handlePromptCancel = () => {
    if (!promptState) return;
    promptState.resolve(null);
    setPromptState(null);
  };

  return (
    <ToastContext.Provider value={{ toast, success, error, info, requestInput }}>
      {children}

      {/* Accessible In-App Toast Stack */}
      <div
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
        aria-live="polite"
      >
        {toasts.map((item) => {
          const isSuccess = item.variant === 'success';
          const isError = item.variant === 'error';
          return (
            <div
              key={item.id}
              className={`csr-toast-enter pointer-events-auto rounded-xl border bg-white p-3.5 shadow-lg flex items-start gap-3 ${
                isSuccess
                  ? 'border-emerald-200'
                  : isError
                    ? 'border-rose-200'
                    : 'border-stone-200'
              }`}
            >
              {isSuccess ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : isError ? (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-stone-900 leading-snug">{item.title}</p>
                {item.message && (
                  <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">{item.message}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                className="text-stone-400 hover:text-stone-700 p-0.5 rounded-md transition-colors"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Reusable In-App Input / Reason Modal (replaces window.prompt) */}
      {promptState && (
        <div className="fixed inset-0 z-[110] bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="csr-modal-enter bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
              <h3 className="font-bold text-stone-900 text-base">{promptState.options.title}</h3>
              <button
                type="button"
                onClick={handlePromptCancel}
                className="p-1 text-stone-400 hover:text-stone-700 rounded-lg"
                aria-label="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handlePromptConfirm} className="p-6 space-y-4">
              <p className="text-xs text-stone-600 leading-relaxed whitespace-pre-line">
                {promptState.options.message}
              </p>
              <div>
                <textarea
                  rows={3}
                  autoFocus
                  value={promptState.value}
                  placeholder={promptState.options.placeholder}
                  onChange={(e) =>
                    setPromptState((prev) => (prev ? { ...prev, value: e.target.value, error: null } : null))
                  }
                  className="w-full px-3.5 py-2.5 text-xs text-stone-900 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
                {promptState.error && (
                  <p className="text-xs text-rose-600 mt-1">{promptState.error}</p>
                )}
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handlePromptCancel}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors"
                >
                  {promptState.options.cancelLabel || 'Cancel'}
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition-colors ${
                    promptState.options.tone === 'rose'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : promptState.options.tone === 'blue'
                        ? 'bg-blue-600 hover:bg-blue-700'
                        : 'bg-emerald-700 hover:bg-emerald-800'
                  }`}
                >
                  {promptState.options.confirmLabel || 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
