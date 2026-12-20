import React from "react";
import { Link } from "react-router-dom";
import { Gift, Package, Clock, CheckCircle2, ArrowRight } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatCard } from "../../components/StatCard";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { formatDate } from "../../utils/formatters";

export const DonorDashboard: React.FC = () => {
  const { currentUser, donations, tr } = usePortal();

  const myDonations = donations.filter((d) => d.donorId === currentUser?._id);
  const totalItems = myDonations.reduce((acc, d) => acc + d.quantity, 0);
  const pendingCount = myDonations.filter((d) => d.status === "Pending").length;
  const acceptedOrCollected = myDonations.filter(
    (d) => d.status === "Accepted" || d.status === "Collected"
  ).length;

  return (
    <DashboardLayout
      title={`${tr("welcomeBack")}, ${currentUser?.name}`}
      subtitle="Thank you for contributing essential supplies to Belagavi families and care homes."
      action={
        <Link
          to="/donor/donate"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] whitespace-nowrap"
        >
          <Gift className="w-4 h-4" aria-hidden="true" />
          <span>Donate Now</span>
        </Link>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Donations" value={myDonations.length} icon={<Gift className="w-5 h-5" />} />
        <StatCard
          label="Items Donated"
          value={totalItems}
          tone="forest"
          icon={<Package className="w-5 h-5" />}
        />
        <StatCard
          label="Pending Pickup"
          value={pendingCount}
          tone="marigold"
          icon={<Clock className="w-5 h-5 text-[#D98324]" />}
        />
        <StatCard
          label="Accepted / Collected"
          value={acceptedOrCollected}
          icon={<CheckCircle2 className="w-5 h-5" />}
        />
      </div>

      <div className="bg-white rounded-2xl border border-[#E5DEC9] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-bold text-[#1F2A33]">Have essentials ready to share?</h2>
          <p className="mt-1.5 text-base text-[#52606D] max-w-2xl">
            Offer dry food kits, clean drinking water cans, sealed medicines, clothing, or warm
            blankets. Our NGO team schedules convenient doorstep collection.
          </p>
        </div>
        <Link
          to="/donor/donate"
          className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl bg-[#D98324] text-white text-base font-bold hover:bg-[#B86D1B] min-h-[54px] whitespace-nowrap shrink-0"
        >
          <Gift className="w-5 h-5" aria-hidden="true" />
          <span>Donate Now</span>
        </Link>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#1F2A33]">Recent Donations</h2>
          <Link
            to="/donor/donations"
            className="text-sm font-semibold text-[#2D5A4A] hover:underline inline-flex items-center gap-1"
          >
            <span>View all</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myDonations.slice(0, 4).map((don) => (
            <div
              key={don._id}
              className="bg-white rounded-xl border border-[#E5DEC9] p-5 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono font-semibold text-[#52606D]">{don._id}</p>
                  <h3 className="text-lg font-bold text-[#1F2A33] mt-0.5">
                    {don.resourceType} · <span className="tabular-nums">{don.quantity}</span> units
                  </h3>
                </div>
                <StatusBadge status={don.status} />
              </div>
              {don.note && <p className="text-sm text-[#52606D]">{don.note}</p>}
              <div className="pt-3 border-t border-[#EFE9D8] flex items-center justify-between text-xs text-[#52606D]">
                <span>Date: {formatDate(don.donationDate)}</span>
                <span>{don.addedToInventory ? "Added to central stock" : "Awaiting depot intake"}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </DashboardLayout>
  );
};
