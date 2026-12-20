import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Search, Clock, MapPin } from "lucide-react";
import { PublicLayout } from "../../layouts/PublicLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { VerifiedCampaignCard } from "../../components/VerifiedCampaignCard";
import {
  ACTIVE_VERIFIED_CAMPAIGNS,
  PENDING_VERIFICATION_CAMPAIGNS,
  type VerifiedReliefCampaign,
} from "../../data/verifiedCampaigns";
import { usePortal } from "../../context/PortalContext";
import { daysRemaining, DISASTER_TYPES } from "../../utils/formatters";

export const CampaignsPage: React.FC = () => {
  const { campaigns } = usePortal();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const filtered = useMemo(() => {
    return campaigns
      .filter((c) => (typeFilter === "All" ? true : c.disasterType === typeFilter))
      .filter((c) => (statusFilter === "All" ? true : c.status === statusFilter))
      .filter((c) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          c.area.toLowerCase().includes(q) ||
          c.disasterType.toLowerCase().includes(q)
        );
      });
  }, [campaigns, typeFilter, statusFilter, search]);

  const matchVerified = (c: VerifiedReliefCampaign) => {
    const matchesType =
      typeFilter === "All"
        ? true
        : c.disasterType === typeFilter ||
          (typeFilter === "Flood" && c.disasterType === "Flood Recovery");
    if (!matchesType) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.title.toLowerCase().includes(q) ||
      c.organization.toLowerCase().includes(q) ||
      c.location.toLowerCase().includes(q) ||
      c.disasterType.toLowerCase().includes(q) ||
      c.reliefFocus.toLowerCase().includes(q)
    );
  };

  const filteredVerifiedActive = useMemo(() => {
    if (statusFilter !== "All" && statusFilter !== "Active") return [];
    return ACTIVE_VERIFIED_CAMPAIGNS.filter(matchVerified);
  }, [typeFilter, statusFilter, search]);

  const filteredPendingVerification = useMemo(() => {
    if (statusFilter !== "All" && statusFilter !== "Under Verification") return [];
    return PENDING_VERIFICATION_CAMPAIGNS.filter(matchVerified);
  }, [typeFilter, statusFilter, search]);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1F2A33]">
            Disaster & Emergency Relief Campaigns
          </h1>
          <p className="mt-2 text-base text-[#52606D] max-w-2xl">
            Support ongoing emergency responses with essential supplies, monetary aid, or local
            volunteering. Affected residents can submit priority relief requests directly.
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-[#E5DEC9] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#52606D] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search campaigns"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search disaster or affected area..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
            />
          </div>

          <select
            aria-label="Filter by disaster type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
          >
            <option value="All">All Disaster Types</option>
            {DISASTER_TYPES.map((dt) => (
              <option key={dt} value={dt}>
                {dt}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Under Verification">Under Verification</option>
            <option value="Completed">Completed</option>
            <option value="Closed">Closed</option>
          </select>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((camp) => {
            const totalTarget = camp.neededItems.reduce((s, i) => s + i.targetQuantity, 0) || 1;
            const totalRec = camp.neededItems.reduce((s, i) => s + i.receivedQuantity, 0);
            const pct = Math.min(100, Math.round((totalRec / totalTarget) * 100));
            const daysLeft = daysRemaining(camp.endDate);

            return (
              <article
                key={camp._id}
                className="rounded-2xl border border-[#E5DEC9] bg-white overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/9] bg-[#E8F0EC] overflow-hidden">
                    <img
                      src={camp.bannerImage}
                      alt={camp.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={camp.urgency} />
                      <StatusBadge status={camp.status} />
                    </div>
                    <h2 className="text-xl font-bold text-[#1F2A33]">{camp.title}</h2>
                    <p className="text-xs font-medium text-[#52606D] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#2D5A4A] shrink-0" aria-hidden="true" />
                      <span>{camp.area}</span>
                    </p>
                    <p className="text-sm text-[#52606D] line-clamp-3">{camp.description}</p>

                    <div className="pt-2 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-[#2D5A4A] tabular-nums">{pct}% collected</span>
                        <span className="text-[#52606D] inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {daysLeft} days left
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#F4EFE4] overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full bg-[#2D5A4A] rounded-full"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2 flex items-center gap-2.5">
                  <Link
                    to={`/campaigns/${camp._id}`}
                    className="flex-1 text-center py-3 px-4 rounded-xl bg-[#D98324] text-white text-sm font-bold hover:bg-[#B86D1B]"
                  >
                    Donate Now
                  </Link>
                  <Link
                    to={`/campaigns/${camp._id}#request-relief`}
                    className="py-3 px-4 rounded-xl border border-[#D8D0BC] text-sm font-semibold text-[#1F2A33] hover:bg-[#FBF7F0]"
                  >
                    Details
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {/* Verified Active Partner Relief Campaigns */}
        {filteredVerifiedActive.length > 0 && (
          <section aria-labelledby="verified-active-heading" className="pt-8 border-t border-[#E5DEC9] space-y-5">
            <div>
              <h2 id="verified-active-heading" className="text-2xl font-bold text-[#1F2A33]">
                Verified Active Partner Relief Campaigns
              </h2>
              <p className="mt-1 text-sm text-[#52606D] max-w-3xl">
                Real relief campaigns from identifiable organizations verified as currently
                accepting donations through their official pages. Fields without published figures
                are marked &ldquo;Not available.&rdquo;
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredVerifiedActive.map((camp) => (
                <VerifiedCampaignCard key={camp.slug} campaign={camp} variant="list" />
              ))}
            </div>
          </section>
        )}

        {/* Under Verification (Not shown in public Active Relief Campaigns) */}
        {filteredPendingVerification.length > 0 && (
          <section aria-labelledby="under-verification-heading" className="pt-8 border-t border-[#E5DEC9] space-y-5">
            <div>
              <h2 id="under-verification-heading" className="text-2xl font-bold text-[#1F2A33]">
                Under Verification (Awaiting Confirmation)
              </h2>
              <p className="mt-1 text-sm text-[#52606D] max-w-3xl">
                These research leads are held back from the public Active Relief Campaigns section
                until their affected locations, latest updates, and active donation links are
                confirmed.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPendingVerification.map((camp) => (
                <VerifiedCampaignCard key={camp.slug} campaign={camp} variant="list" />
              ))}
            </div>
          </section>
        )}
      </div>
    </PublicLayout>
  );
};
