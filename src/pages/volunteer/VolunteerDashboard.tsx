import React from "react";
import { Link } from "react-router-dom";
import {
  Truck,
  CheckCircle2,
  Clock,
  ArrowRight,
  MapPin,
  ClipboardList,
  FilePlus2,
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatCard } from "../../components/StatCard";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";

export const VolunteerDashboard: React.FC = () => {
  const {
    currentUser,
    currentVolunteer,
    distributions,
    requests,
    beneficiaries,
    fieldVisits,
    fieldSurveys,
    pendingSyncCount,
    tr,
  } = usePortal();

  const myTasks = distributions.filter((d) => d.volunteerId === currentVolunteer?._id);
  const completedCount = myTasks.filter((d) => d.deliveryStatus === "Delivered").length;
  const pendingCount = myTasks.filter((d) => d.deliveryStatus !== "Delivered").length;
  const activeTasks = myTasks.filter((d) => d.deliveryStatus !== "Delivered");

  const myVisits = fieldVisits.filter((v) =>
    currentVolunteer ? v.volunteerId === currentVolunteer._id : true
  );
  const openVisitsCount = myVisits.filter((v) => v.status !== "Completed").length;
  const mySurveysCount = fieldSurveys.filter((s) =>
    currentVolunteer ? s.volunteerId === currentVolunteer._id : true
  ).length;

  return (
    <DashboardLayout
      title={`${tr("welcomeBack")}, ${currentUser?.name}`}
      subtitle={
        currentVolunteer
          ? `Availability: ${currentVolunteer.availability} · Skills: ${currentVolunteer.skills}`
          : undefined
      }
      action={
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/volunteer/new-survey"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D98324] text-white text-sm font-semibold hover:bg-[#B86D1B] whitespace-nowrap"
          >
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
            <span>New Field Survey</span>
          </Link>
          <Link
            to="/volunteer/tasks"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] whitespace-nowrap"
          >
            <Truck className="w-4 h-4" aria-hidden="true" />
            <span>Open Task Board</span>
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Pending Deliveries"
          value={pendingCount}
          tone="marigold"
          icon={<Clock className="w-5 h-5 text-[#D98324]" />}
        />
        <StatCard
          label="Completed Deliveries"
          value={completedCount}
          tone="forest"
          icon={<CheckCircle2 className="w-5 h-5" />}
        />
        <StatCard
          label="Open Field Visits"
          value={openVisitsCount}
          icon={<ClipboardList className="w-5 h-5" />}
        />
        <StatCard
          label="Field Surveys Logged"
          value={mySurveysCount}
          tone={pendingSyncCount > 0 ? "marigold" : "default"}
          icon={<FilePlus2 className="w-5 h-5" />}
        />
      </div>

      {/* Field Outreach Quick Panel */}
      <section className="bg-white rounded-2xl border border-[#E5DEC9] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1F2A33]">Village & Institution Field Outreach</h2>
          <p className="text-sm text-[#52606D]">
            Visit assigned villages, interview elders or families offline, and submit verified needs on their behalf.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/volunteer/field-visits"
            className="px-4 py-2.5 rounded-xl border border-[#2D5A4A] text-[#2D5A4A] text-sm font-semibold hover:bg-[#E8F0EC]"
          >
            Assigned Field Visits ({openVisitsCount})
          </Link>
          <Link
            to="/volunteer/surveys"
            className="px-4 py-2.5 rounded-xl bg-[#FBF7F0] border border-[#D8D0BC] text-[#1F2A33] text-sm font-semibold hover:bg-[#EFE9D8]"
          >
            My Surveys {pendingSyncCount > 0 ? `(${pendingSyncCount} Pending Sync)` : ""}
          </Link>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#1F2A33]">Today&apos;s Active Delivery Tasks</h2>
          <Link
            to="/volunteer/tasks"
            className="text-sm font-semibold text-[#2D5A4A] hover:underline inline-flex items-center gap-1"
          >
            <span>Manage all tasks</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {activeTasks.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E5DEC9] p-8 text-center">
            <p className="text-lg font-semibold text-[#1F2A33]">All assigned deliveries completed</p>
            <p className="text-sm text-[#52606D] mt-1">
              You have no pending pickups right now. Check your Field Visits tab for village outreach.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeTasks.map((task) => {
              const req = requests.find((r) => r._id === task.requestId);
              const ben = req ? beneficiaries.find((b) => b._id === req.beneficiaryId) : null;
              return (
                <div
                  key={task._id}
                  className="bg-white rounded-xl border border-[#E5DEC9] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono font-semibold text-[#52606D]">
                        {task._id} · {task.requestId}
                      </p>
                      <h3 className="text-lg font-bold text-[#1F2A33] mt-0.5">
                        {ben?.beneficiaryName || "Beneficiary"}
                      </h3>
                    </div>
                    <StatusBadge status={task.deliveryStatus} />
                  </div>
                  <p className="text-sm font-medium text-[#1F2A33]">
                    {task.resourceType} · <span className="tabular-nums">{task.quantity}</span> units
                  </p>
                  <p className="text-sm text-[#52606D] flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#2D5A4A] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{req?.location || ben?.address}</span>
                  </p>
                  <div className="pt-2">
                    <Link
                      to="/volunteer/tasks"
                      className="text-sm font-semibold text-[#2D5A4A] hover:underline"
                    >
                      Update delivery status →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </DashboardLayout>
  );
};
