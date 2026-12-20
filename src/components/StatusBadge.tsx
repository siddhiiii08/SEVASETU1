import React from "react";
import {
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
  PackageCheck,
  AlertTriangle,
  Flame,
  ArrowDownLeft,
  ArrowUpRight,
  SlidersHorizontal,
  WifiOff,
  FileEdit,
  ShieldCheck,
  Navigation,
} from "lucide-react";

interface StatusBadgeProps {
  status: string;
  size?: "sm" | "md";
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = "sm" }) => {
  const normalized = status.trim();

  let colorClass = "bg-stone-100 text-stone-800 border-stone-300";
  let Icon = Clock;

  switch (normalized) {
    case "Pending":
    case "Under Verification":
    case "Medium":
    case "Planned":
      colorClass = "bg-amber-50 text-amber-900 border-amber-300";
      Icon = Clock;
      break;
    case "Draft":
      colorClass = "bg-stone-100 text-stone-800 border-stone-300";
      Icon = FileEdit;
      break;
    case "Pending Sync":
      colorClass = "bg-[#FDF3E4] text-[#854D0E] border-[#D98324]/60";
      Icon = WifiOff;
      break;
    case "Submitted":
    case "Approved":
    case "Accepted":
    case "Allocated":
      colorClass = "bg-sky-50 text-sky-900 border-sky-300";
      Icon = CheckCircle2;
      break;
    case "Verified":
    case "Field Verified":
      colorClass = "bg-emerald-50 text-emerald-900 border-emerald-300";
      Icon = ShieldCheck;
      break;
    case "In Progress":
    case "Collected":
    case "Out for Delivery":
      colorClass = "bg-indigo-50 text-indigo-900 border-indigo-300";
      Icon = normalized === "In Progress" ? Navigation : Truck;
      break;
    case "Delivered":
    case "Completed":
    case "In stock":
    case "Active":
    case "Normal":
      colorClass = "bg-emerald-50 text-emerald-900 border-emerald-300";
      Icon = normalized === "Delivered" ? PackageCheck : CheckCircle2;
      break;
    case "Low stock":
    case "Low Stock":
    case "Expiring soon":
    case "High":
    case "Neglected":
      colorClass = "bg-[#FDF3E4] text-[#854D0E] border-[#D98324]/50";
      Icon = AlertTriangle;
      break;
    case "Rejected":
    case "Urgent":
    case "Out of stock":
    case "Critical":
    case "Priority":
      colorClass = "bg-[#FCECE9] text-[#8E2F23] border-[#B5483A]/45";
      Icon =
        normalized === "Rejected"
          ? XCircle
          : normalized === "Critical" || normalized === "Priority"
          ? Flame
          : AlertTriangle;
      break;
    case "Inactive":
    case "Closed":
      colorClass = "bg-stone-100 text-stone-700 border-stone-300";
      Icon = XCircle;
      break;
    case "IN":
      colorClass = "bg-emerald-50 text-emerald-900 border-emerald-300";
      Icon = ArrowDownLeft;
      break;
    case "OUT":
      colorClass = "bg-sky-50 text-sky-900 border-sky-300";
      Icon = ArrowUpRight;
      break;
    case "ADJUST":
      colorClass = "bg-amber-50 text-amber-900 border-amber-300";
      Icon = SlidersHorizontal;
      break;
    default:
      break;
  }

  const sizeClass =
    size === "md" ? "px-3 py-1.5 text-sm gap-1.5" : "px-2.5 py-1 text-xs gap-1.5";

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-md border whitespace-nowrap shrink-0 ${colorClass} ${sizeClass}`}
    >
      <Icon className={size === "md" ? "w-4 h-4 shrink-0" : "w-3.5 h-3.5 shrink-0"} aria-hidden="true" />
      <span>{normalized}</span>
    </span>
  );
};
