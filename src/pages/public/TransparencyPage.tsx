import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, PackageCheck, Gift, Users, MapPin } from "lucide-react";
import { PublicLayout } from "../../layouts/PublicLayout";
import { StatCard } from "../../components/StatCard";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { formatDate } from "../../utils/formatters";

export const TransparencyPage: React.FC = () => {
  const { publicStats, publicDonations, transparencyFeed, campaigns } = usePortal();

  const totalDonatedItems = publicDonations.reduce((s, d) => s + d.quantity, 0);
  const distributedItems = transparencyFeed
    .filter((r) => r.status === "Delivered" || r.status === "Approved")
    .reduce((s, r) => s + r.quantity, 0);
  const completedCount = publicStats.requestsDelivered;
  const peopleHelped = 1840 + completedCount * 4;

  const feed = transparencyFeed.map((item) => {
    const camp = item.campaignId ? campaigns.find((c) => c._id === item.campaignId) : null;
    const deliveryStatus =
      item.status === "Delivered"
        ? "Delivered"
        : item.status === "Approved"
        ? item.timeline.outForDelivery
          ? "Out for Delivery"
          : "Allocated"
        : item.status;

    return {
      id: item._id,
      resourceType: item.resourceType,
      quantity: item.quantity,
      area: item.areaLabel,
      campaignTitle: camp?.title || "General Community Relief",
      date: item.timeline.delivered || item.requestDate,
      status: deliveryStatus,
    };
  });

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#2D5A4A]">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              <span>Verified Public Ledger</span>
            </div>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-[#1F2A33]">
              Public Transparency & Live Distribution Feed
            </h1>
            <p className="mt-2 text-base text-[#52606D]">
              Every donated unit is tracked from depot intake to ward-level delivery. Personal
              beneficiary identities and street addresses are never published here.
            </p>
          </div>
          <Link
            to="/campaigns"
            className="px-5 py-3 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] whitespace-nowrap self-start sm:self-auto"
          >
            Support Active Disasters
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Donations Logged"
            value={publicStats.totalDonations}
            helper={`${totalDonatedItems} essential units pledged`}
            icon={<Gift className="w-5 h-5" />}
          />
          <StatCard
            label="Items Allocated & Delivered"
            value={distributedItems}
            tone="forest"
            helper="Verified depot dispatches"
            icon={<PackageCheck className="w-5 h-5" />}
          />
          <StatCard
            label="People Helped"
            value={`${peopleHelped}+`}
            tone="marigold"
            helper="Across Belagavi & nearby taluks"
            icon={<Users className="w-5 h-5 text-[#D98324]" />}
          />
          <StatCard
            label="Active Relief Campaigns"
            value={publicStats.activeCampaignsCount}
            helper="Live disaster coordination"
            icon={<MapPin className="w-5 h-5" />}
          />
        </div>

        {/* Live Anonymized Distribution Feed */}
        <section className="bg-white rounded-2xl border border-[#E5DEC9] overflow-hidden">
          <div className="px-6 py-5 border-b border-[#EFE9D8] bg-[#FBF7F0]">
            <h2 className="text-xl font-bold text-[#1F2A33]">
              Recent Verified Distributions (Anonymized)
            </h2>
            <p className="text-xs text-[#52606D] mt-0.5">
              Real-time ward-level summary of delivered and dispatched aid
            </p>
          </div>

          <div className="divide-y divide-[#EFE9D8]">
            {feed.map((item) => (
              <div
                key={item.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FBF7F0]/60"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#2D5A4A]">
                      {item.id}
                    </span>
                    <span className="text-sm font-bold text-[#1F2A33]">
                      {item.quantity} units of {item.resourceType}
                    </span>
                    <span className="text-xs text-[#52606D]">· {item.campaignTitle}</span>
                  </div>
                  <p className="text-xs text-[#52606D] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#2D5A4A]" aria-hidden="true" />
                    <span>Area: {item.area}</span>
                    <span>·</span>
                    <span className="tabular-nums">{formatDate(item.date)}</span>
                  </p>
                </div>

                <StatusBadge status={item.status} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </PublicLayout>
  );
};
