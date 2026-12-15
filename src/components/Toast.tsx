import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-20 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 lg:bottom-5 lg:right-5"
    >
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />,
          error: <AlertCircle className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />,
          info: <Info className="h-4 w-4 text-[#6366F1] shrink-0 mt-0.5" />,
        };
        const borderMap = {
          success: 'border-[#16A34A]/30',
          error: 'border-[#DC2626]/30',
          info: 'border-[#6366F1]/30',
        };

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-lg border bg-white p-3.5 shadow-lg ${borderMap[toast.type]}`}
          >
            {iconMap[toast.type]}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#171717]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-[#737373]">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-1 text-[#737373] transition-colors hover:bg-[#F8F9FA] hover:text-[#171717]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
