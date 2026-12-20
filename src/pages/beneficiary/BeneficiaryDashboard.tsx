import React from "react";
import { Link } from "react-router-dom";
import { PlusCircle, ClipboardList, CheckCircle2, Clock, PackageCheck, ArrowRight, Mic } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatCard } from "../../components/StatCard";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { formatDate } from "../../utils/formatters";

export const BeneficiaryDashboard: React.FC = () => {
  const { currentUser, currentBeneficiary, requests, tr } = usePortal();

  const myRequests = requests.filter(
    (r) => r.beneficiaryId === currentBeneficiary?._id
  );
  const pendingCount = myRequests.filter((r) => r.status === "Pending").length;
  const approvedCount = myRequests.filter((r) => r.status === "Approved").length;
  const deliveredCount = myRequests.filter((r) => r.status === "Delivered").length;

  return (
    <DashboardLayout
      title={`${tr("welcomeBack")}, ${currentUser?.name}`}
      subtitle={
        currentBeneficiary
          ? `${currentBeneficiary.beneficiaryName} · ${currentBeneficiary.beneficiaryType}`
          : undefined
      }
      action={
        <Link
          to="/beneficiary/new-request"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] transition-colors whitespace-nowrap"
        >
          <PlusCircle className="w-4 h-4" aria-hidden="true" />
          <span>{tr("newRequest")}</span>
        </Link>
      }
    >
      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Requests"
          value={myRequests.length}
          icon={<ClipboardList className="w-5 h-5" />}
        />
        <StatCard
          label="Pending Review"
          value={pendingCount}
          tone="marigold"
          icon={<Clock className="w-5 h-5 text-[#D98324]" />}
        />
        <StatCard
          label="Approved & Active"
          value={approvedCount}
          tone="forest"
          icon={<CheckCircle2 className="w-5 h-5" />}
        />
        <StatCard
          label="Delivered"
          value={deliveredCount}
          icon={<PackageCheck className="w-5 h-5" />}
        />
      </div>

      {/* Prominent Elderly-Friendly Action Card */}
      <div className="bg-white rounded-2xl border border-[#E5DEC9] p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-bold text-[#1F2A33]">Need food, water, medicines, or blankets?</h2>
          <p className="mt-1.5 text-base text-[#52606D] max-w-2xl">
            Submit a new request in under a minute. You can also speak your request aloud using the
            microphone button and capture your location automatically.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0 w-full lg:w-auto">
          <Link
            to="/beneficiary/new-request?voice=1"
            className="inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-[#FDF3E4] border-2 border-[#D98324] text-[#7A440B] text-base font-bold hover:bg-[#FBE6C5] transition-colors min-h-[54px] whitespace-nowrap flex-1 sm:flex-none"
          >
            <Mic className="w-5 h-5" aria-hidden="true" />
            <span>Speak Request (Voice)</span>
          </Link>
          <Link
            to="/beneficiary/new-request"
            className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl bg-[#D98324] text-white text-base font-bold hover:bg-[#B86D1B] transition-colors min-h-[54px] whitespace-nowrap flex-1 sm:flex-none"
          >
            <PlusCircle className="w-5 h-5" aria-hidden="true" />
            <span>Create New Request</span>
          </Link>
        </div>
      </div>

      {/* Recent Requests List */}
      <section aria-labelledby="recent-requests-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 id="recent-requests-heading" className="text-xl font-bold text-[#1F2A33]">
            Recent Requests
          </h2>
          <Link
            to="/beneficiary/requests"
            className="text-sm font-semibold text-[#2D5A4A] hover:underline inline-flex items-center gap-1"
          >
            <span>View all</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {myRequests.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E5DEC9] p-8 text-center">
            <p className="text-base font-semibold text-[#1F2A33]">No requests submitted yet</p>
            <p className="text-sm text-[#52606D] mt-1">
              Click "Create New Request" above whenever you need essential supplies.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myRequests.slice(0, 4).map((req) => (
              <div
                key={req._id}
                className="bg-white rounded-xl border border-[#E5DEC9] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono font-semibold text-[#52606D]">{req._id}</p>
                      <h3 className="text-lg font-bold text-[#1F2A33] mt-0.5">
                        {req.resourceType} · <span className="tabular-nums">{req.quantity}</span> units
                      </h3>
                    </div>
                    <StatusBadge status={req.status} />
                  </div>
                  <p className="mt-2 text-sm text-[#52606D] line-clamp-2">{req.description}</p>
                </div>

                <div className="pt-3 border-t border-[#EFE9D8] flex items-center justify-between gap-3 text-sm">
                  <span className="text-xs text-[#52606D]">
                    Submitted {formatDate(req.requestDate)}
                  </span>
                  <Link
                    to={`/beneficiary/track/${req._id}`}
                    className="font-semibold text-[#2D5A4A] hover:underline whitespace-nowrap"
                  >
                    Track Progress →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </DashboardLayout>
  );
};
