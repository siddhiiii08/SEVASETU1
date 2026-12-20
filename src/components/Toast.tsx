import React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { usePortal } from "../context/PortalContext";

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = usePortal();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-3 max-w-sm w-[calc(100vw-2rem)]"
    >
      {toasts.map((toast) => {
        const styleMap = {
          success: "bg-white border-[#2D5A4A]/30 text-[#1F2A33]",
          error: "bg-[#FCECE9] border-[#B5483A]/40 text-[#7A271D]",
          info: "bg-white border-[#D98324]/40 text-[#1F2A33]",
        };
        const Icon =
          toast.type === "success"
            ? CheckCircle2
            : toast.type === "error"
            ? AlertCircle
            : Info;
        const iconColor =
          toast.type === "success"
            ? "text-[#2D5A4A]"
            : toast.type === "error"
            ? "text-[#B5483A]"
            : "text-[#D98324]";

        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 p-4 rounded-xl border shadow-lg transition-all duration-200 ${styleMap[toast.type]}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              {toast.message && (
                <p className="text-sm opacity-85 mt-0.5 leading-snug">{toast.message}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-1.5 rounded-lg hover:bg-black/5 text-[#52606D] min-w-[32px] min-h-[32px] flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
