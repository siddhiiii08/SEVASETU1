import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  Route,
  Bell,
  UserCircle,
  HeartHandshake,
  Gift,
  Truck,
  CheckSquare,
  Package,
  Users,
  BarChart3,
  Boxes,
  Share2,
  LogOut,
  X,
  Flame,
  Map,
  History,
  Building2,
  MapPin,
  FilePlus2,
  FileCheck2,
  Trees,
  CalendarPlus,
} from "lucide-react";
import { usePortal } from "../context/PortalContext";
import { UserRole } from "../types/models";

interface SidebarItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ open, onClose }) => {
  const { currentUser, unreadCount, pendingSyncCount, fieldSurveys, tr, logout } = usePortal();
  const navigate = useNavigate();

  if (!currentUser) return null;

  const submittedSurveysCount = fieldSurveys.filter((s) => s.status === "Submitted").length;

  const roleMenus: Record<UserRole, SidebarItem[]> = {
    Beneficiary: [
      { to: "/beneficiary/dashboard", label: tr("navDashboard"), icon: LayoutDashboard },
      { to: "/beneficiary/new-request", label: tr("newRequest"), icon: PlusCircle },
      { to: "/beneficiary/requests", label: tr("myRequests"), icon: ClipboardList },
      { to: "/beneficiary/track", label: tr("trackRequest"), icon: Route },
      {
        to: "/beneficiary/notifications",
        label: tr("notifications"),
        icon: Bell,
        badgeCount: unreadCount,
      },
      { to: "/beneficiary/profile", label: tr("profile"), icon: UserCircle },
    ],
    Donor: [
      { to: "/donor/dashboard", label: tr("navDashboard"), icon: LayoutDashboard },
      { to: "/campaigns", label: "Disaster Campaigns", icon: Flame },
      { to: "/donor/donate", label: "Donate Essentials", icon: Gift },
      { to: "/donor/centers", label: "Nearest Centers Map", icon: MapPin },
      { to: "/donor/donations", label: "My Donations", icon: ClipboardList },
      {
        to: "/donor/notifications",
        label: tr("notifications"),
        icon: Bell,
        badgeCount: unreadCount,
      },
      { to: "/donor/profile", label: tr("profile"), icon: UserCircle },
    ],
    Volunteer: [
      { to: "/volunteer/dashboard", label: tr("navDashboard"), icon: LayoutDashboard },
      { to: "/volunteer/tasks", label: "My Tasks", icon: Truck },
      { to: "/volunteer/field-visits", label: "Field Visits", icon: ClipboardList },
      { to: "/volunteer/new-survey", label: "New Field Survey", icon: FilePlus2 },
      {
        to: "/volunteer/surveys",
        label: "My Surveys",
        icon: FileCheck2,
        badgeCount: pendingSyncCount,
      },
      { to: "/volunteer/map", label: "Map", icon: Map },
      { to: "/volunteer/profile", label: "Profile", icon: UserCircle },
      {
        to: "/volunteer/notifications",
        label: tr("notifications"),
        icon: Bell,
        badgeCount: unreadCount,
      },
    ],
    Administrator: [
      { to: "/admin/dashboard", label: tr("navDashboard"), icon: LayoutDashboard },
      { to: "/admin/campaigns", label: "Disaster Campaigns", icon: Flame },
      { to: "/admin/map", label: "Live Operations Map", icon: Map },
      {
        to: "/admin/field-surveys",
        label: "Field Survey Review",
        icon: FileCheck2,
        badgeCount: submittedSurveysCount,
      },
      { to: "/admin/villages", label: "Villages & Institutions", icon: Trees },
      { to: "/admin/assign-visits", label: "Assign Visits", icon: CalendarPlus },
      { to: "/admin/requests", label: "Manage Requests", icon: CheckSquare },
      { to: "/admin/allocate", label: "Allocate Resources", icon: Share2 },
      { to: "/admin/inventory", label: "Manage Inventory", icon: Boxes },
      { to: "/admin/stock-movements", label: "Stock Movement Log", icon: History },
      { to: "/admin/centers", label: "Collection Centers", icon: Building2 },
      { to: "/admin/donations", label: "Manage Donations", icon: Gift },
      { to: "/admin/volunteers", label: "Manage Volunteers", icon: Truck },
      { to: "/admin/users", label: "Users & Beneficiaries", icon: Users },
      { to: "/admin/distributions", label: "Distribution Records", icon: Package },
      { to: "/admin/reports", label: "Reports", icon: BarChart3 },
      {
        to: "/admin/notifications",
        label: tr("notifications"),
        icon: Bell,
        badgeCount: unreadCount,
      },
      { to: "/admin/profile", label: tr("profile"), icon: UserCircle },
    ],
  };

  const items = roleMenus[currentUser.role] || [];

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-[#E5DEC9] w-72">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#EFE9D8] bg-[#FBF7F0]">
        <NavLink
          to="/"
          className="inline-flex items-center gap-2.5 text-lg font-bold font-heading text-[#2D5A4A]"
        >
          <HeartHandshake className="w-6 h-6 text-[#D98324]" aria-hidden="true" />
          <span>{tr("brandName")}</span>
        </NavLink>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-lg text-[#52606D] hover:bg-black/5"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-5 py-4 border-b border-[#EFE9D8]">
        <p className="text-xs font-semibold text-[#52606D]">{currentUser.role} Portal</p>
        <p className="text-base font-semibold text-[#1F2A33] truncate mt-0.5">
          {currentUser.name}
        </p>
      </div>

      <nav aria-label={`${currentUser.role} navigation`} className="flex-1 overflow-y-auto p-3 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors min-h-[44px] ${
                  isActive
                    ? "bg-[#2D5A4A] text-white"
                    : "text-[#1F2A33] hover:bg-[#FBF7F0] hover:text-[#2D5A4A]"
                }`
              }
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badgeCount === "number" && item.badgeCount > 0 && (
                <span className="px-2 py-0.5 text-xs font-mono font-semibold rounded-md bg-[#D98324] text-white tabular-nums shrink-0">
                  {item.badgeCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#EFE9D8]">
        <button
          type="button"
          onClick={() => {
            logout();
            navigate("/login");
          }}
          className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-[#8E2F23] hover:bg-[#FCECE9] transition-colors min-h-[44px]"
        >
          <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{tr("logout")}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{content}</aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1F2A33]/50"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
