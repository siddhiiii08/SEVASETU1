import React from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { usePortal } from "../context/PortalContext";

export const EmergencyBanner: React.FC = () => {
  const { emergencyCampaign } = usePortal();

  if (!emergencyCampaign) return null;

  return (
    <div
      role="region"
      aria-label="Active Emergency Campaign Alert"
      className="bg-[#B5483A] text-white border-b border-[#8E2F23]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <AlertTriangle className="w-4 h-4 text-[#FDE68A] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <p className="font-medium leading-snug">
            <span className="font-bold">EMERGENCY MODE:</span> {emergencyCampaign.title} (
            {emergencyCampaign.area})
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <Link
            to={`/campaigns/${emergencyCampaign._id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white text-[#8E2F23] font-bold text-xs hover:bg-[#FCECE9] transition-colors whitespace-nowrap"
          >
            <span>Donate / Respond Now</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
};
