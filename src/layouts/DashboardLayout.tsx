import React, { useState } from "react";
import { Menu, Globe, Bell, WifiOff, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { Sidebar } from "../components/Sidebar";
import { EmergencyBanner } from "../components/EmergencyBanner";
import { usePortal } from "../context/PortalContext";
import { LANGUAGES, LanguageCode } from "../utils/i18n";

interface DashboardLayoutProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  title,
  subtitle,
  action,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const {
    currentUser,
    unreadCount,
    language,
    setLanguage,
    isOnline,
    pendingSyncCount,
    syncPendingSurveys,
  } = usePortal();

  const notifPath = currentUser
    ? `/${
        currentUser.role === "Administrator"
          ? "admin"
          : currentUser.role.toLowerCase()
      }/notifications`
    : "/login";

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF7F0] text-[#1F2A33]">
      <EmergencyBanner />
      <div className="flex-1 flex min-w-0">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#E5DEC9] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar navigation"
                className="lg:hidden p-2.5 rounded-lg border border-[#D8D0BC] bg-[#FBF7F0] text-[#1F2A33] min-w-[44px] min-h-[44px] flex items-center justify-center"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#52606D] truncate">
                  {currentUser?.role} Workspace
                </p>
                <h1 className="text-lg sm:text-xl font-semibold text-[#1F2A33] truncate">
                  {title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D8D0BC] bg-[#FBF7F0]">
                <Globe className="w-4 h-4 text-[#2D5A4A]" aria-hidden="true" />
                <select
                  aria-label="Language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                  className="text-xs font-semibold bg-transparent focus:outline-none cursor-pointer"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.short}
                    </option>
                  ))}
                </select>
              </div>

              <Link
                to={notifPath}
                aria-label={`Notifications (${unreadCount} unread)`}
                className="relative p-2.5 rounded-lg border border-[#D8D0BC] bg-white hover:bg-[#FBF7F0] text-[#1F2A33] min-w-[44px] min-h-[44px] flex items-center justify-center"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 min-w-[20px] h-5 rounded-full bg-[#B5483A] text-white text-[11px] font-mono font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </Link>

              {action && <div className="shrink-0">{action}</div>}
            </div>
          </header>

          {currentUser?.role === "Volunteer" && (!isOnline || pendingSyncCount > 0) && (
            <div className="bg-[#FDF3E4] border-b border-[#D98324]/40 px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#7A440B] font-semibold">
                {!isOnline ? (
                  <WifiOff className="w-4 h-4 shrink-0" />
                ) : (
                  <RefreshCw className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {!isOnline
                    ? `Offline Mode Active — field surveys & assisted profiles save on this device (${pendingSyncCount} pending sync).`
                    : `${pendingSyncCount} offline survey${pendingSyncCount > 1 ? "s" : ""} stored on this device ready to sync.`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {isOnline && pendingSyncCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void syncPendingSurveys()}
                    className="px-3 py-1.5 rounded-lg bg-[#D98324] text-white font-bold hover:bg-[#B86D1B]"
                  >
                    Sync Now
                  </button>
                )}
                <Link
                  to="/volunteer/surveys"
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#D8D0BC] text-[#1F2A33] font-semibold hover:bg-[#FBF7F0]"
                >
                  View Offline Data
                </Link>
              </div>
            </div>
          )}

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            {subtitle && <p className="text-base text-[#52606D] -mt-2">{subtitle}</p>}
            {children}
          </main>
        </div>
      </div>
    </div>
  );
};
