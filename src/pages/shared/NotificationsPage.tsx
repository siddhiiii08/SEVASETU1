import React, { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { formatDateTime } from "../../utils/formatters";

export const NotificationsPage: React.FC = () => {
  const { userNotifications, unreadCount, markNotificationRead, markAllNotificationsRead } =
    usePortal();
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const visible =
    filter === "unread" ? userNotifications.filter((n) => !n.read) : userNotifications;

  return (
    <DashboardLayout
      title="Notifications"
      subtitle="Stay updated on request approvals, stock allocations, and doorstep deliveries."
      action={
        unreadCount > 0 ? (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D8D0BC] bg-white text-sm font-semibold text-[#1F2A33] hover:bg-[#FBF7F0] whitespace-nowrap"
          >
            <CheckCheck className="w-4 h-4 text-[#2D5A4A]" aria-hidden="true" />
            <span>Mark all as read</span>
          </button>
        ) : undefined
      }
    >
      <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#E5DEC9] rounded-xl">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            filter === "all" ? "bg-[#2D5A4A] text-white" : "text-[#52606D] hover:text-[#1F2A33]"
          }`}
        >
          All ({userNotifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter("unread")}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            filter === "unread" ? "bg-[#2D5A4A] text-white" : "text-[#52606D] hover:text-[#1F2A33]"
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-10 text-center">
          <Bell className="w-10 h-10 text-[#52606D] mx-auto" aria-hidden="true" />
          <p className="mt-3 text-lg font-semibold text-[#1F2A33]">No notifications here</p>
          <p className="text-sm text-[#52606D] mt-1">
            Updates will appear automatically when requests or donations change status.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((notif) => (
            <div
              key={notif._id}
              className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                notif.read
                  ? "bg-white border-[#E5DEC9]"
                  : "bg-[#FDF3E4]/65 border-[#D98324]/45"
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusBadge status={notif.type} />
                  <h2 className="text-base font-bold text-[#1F2A33]">{notif.title}</h2>
                  {!notif.read && (
                    <span className="text-xs font-semibold text-[#9A5912]">· Unread</span>
                  )}
                </div>
                <p className="text-sm text-[#52606D] leading-relaxed">{notif.message}</p>
                <p className="text-xs font-mono tabular-nums text-[#52606D]">
                  {formatDateTime(notif.createdAt)}
                </p>
              </div>

              {!notif.read && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(notif._id)}
                  className="px-4 py-2 rounded-lg border border-[#D8D0BC] bg-white text-xs font-semibold text-[#2D5A4A] hover:bg-[#E8F0EC] whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  Mark as Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
