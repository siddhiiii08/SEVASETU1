import React from "react";
import { Link } from "react-router-dom";
import { Clock, ExternalLink, MapPin, ShieldCheck, Building2 } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import type { VerifiedReliefCampaign } from "../data/verifiedCampaigns";

interface VerifiedCampaignCardProps {
  campaign: VerifiedReliefCampaign;
  variant?: "home" | "list";
}

export const VerifiedCampaignCard: React.FC<VerifiedCampaignCardProps> = ({
  campaign,
  variant = "home",
}) => {
  const isHome = variant === "home";
  const isVerifiedActive = campaign.status === "Active" && campaign.acceptingDonations;

  return (
    <article
      className={`rounded-2xl border border-[#E5DEC9] ${
        isHome ? "bg-[#FBF7F0]" : "bg-white"
      } overflow-hidden flex flex-col justify-between`}
    >
      <div>
        {/* Neutral visual treatment matching existing 16:9 card header when no licensed photo is verified */}
        <div className="aspect-[16/9] bg-[#E8F0EC] flex flex-col items-center justify-center p-5 text-center border-b border-[#E5DEC9]/70">
          <div className="w-11 h-11 rounded-full bg-white/80 border border-[#C9DDD3] flex items-center justify-center mb-2.5">
            <ShieldCheck className="w-5 h-5 text-[#2D5A4A]" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#2D5A4A]">
            {campaign.disasterType}
          </p>
          <p className="mt-1 text-sm font-semibold text-[#1F2A33] max-w-[240px] line-clamp-2">
            {campaign.organization}
          </p>
        </div>

        <div className="p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#52606D] inline-flex items-center gap-1 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-[#2D5A4A] shrink-0" aria-hidden="true" />
              <span className="truncate">{campaign.disasterType}</span>
            </span>
            <StatusBadge status={campaign.status} />
          </div>

          <h3 className="text-xl font-bold text-[#1F2A33] leading-snug">{campaign.title}</h3>

          <p className="text-xs font-medium text-[#52606D] flex items-start gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-[#2D5A4A] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong className="text-[#1F2A33]">{campaign.organization}</strong> · {campaign.location}
            </span>
          </p>

          <p className="text-sm text-[#52606D] line-clamp-2">{campaign.description}</p>

          <p className="text-xs text-[#52606D]">
            <span className="font-semibold text-[#1F2A33]">Relief focus:</span> {campaign.reliefFocus}
          </p>

          {campaign.reportedTarget && (
            <p className="text-xs text-[#52606D]">
              <span className="font-semibold text-[#1F2A33]">Reported target:</span>{" "}
              {campaign.reportedTarget}
            </p>
          )}

          {/* Fulfilment progress & remaining days — strictly never invented */}
          <div className="pt-1 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold">
              <span className="text-[#52606D]">Fulfilment: Not available</span>
              <span className="text-[#52606D] inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Not available</span>
              </span>
            </div>
            <div
              className={`h-2.5 rounded-full overflow-hidden ${
                isHome ? "bg-[#E5DEC9]" : "bg-[#F4EFE4]"
              }`}
              aria-label="Fulfilment progress not available"
            />
          </div>

          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#52606D]">Severity: Not available</span>
            {campaign.sourceUrl ? (
              <a
                href={campaign.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#2D5A4A] hover:underline inline-flex items-center gap-1"
              >
                <span>Source: {campaign.sourceLabel}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            ) : (
              <span className="text-[#52606D]">Source: Not available</span>
            )}
          </div>

          {!isVerifiedActive && (
            <p className="text-xs text-[#7A440B] bg-[#FDF3E4] border border-[#D98324]/40 rounded-lg p-2.5 leading-relaxed">
              {campaign.verificationNote}
            </p>
          )}
        </div>
      </div>

      <div className="px-5 pb-5 pt-2 flex items-center gap-2.5">
        {isVerifiedActive && campaign.sourceUrl ? (
          <a
            href={campaign.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-center py-3 px-4 rounded-xl bg-[#D98324] text-white text-sm font-bold hover:bg-[#B86D1B] transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <span>Donate Now</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        ) : (
          <span className="flex-1 text-center py-3 px-4 rounded-xl bg-[#E5DEC9] text-[#52606D] text-sm font-semibold cursor-not-allowed">
            Awaiting Verification
          </span>
        )}
        <Link
          to="/beneficiary/new-request"
          className={`py-3 px-4 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
            isHome
              ? "border border-[#2D5A4A] text-[#2D5A4A] hover:bg-[#E8F0EC]"
              : "border border-[#D8D0BC] text-[#1F2A33] hover:bg-[#FBF7F0]"
          }`}
        >
          Need Help
        </Link>
      </div>
    </article>
  );
};
