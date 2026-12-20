import React from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Phone,
  MapPin,
  PackageCheck,
  ClipboardList,
  Users,
  ShieldAlert,
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { formatDate } from "../../utils/formatters";

export const BeneficiaryProfilePage: React.FC = () => {
  const { beneficiaryId } = useParams();
  const { beneficiaries, requests, distributions, fieldSurveys, fieldVisits } = usePortal();

  const ben = beneficiaries.find((b) => b._id === beneficiaryId);

  if (!ben) {
    return (
      <DashboardLayout title="Beneficiary Not Found">
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-10 text-center space-y-4">
          <p className="text-lg font-semibold text-[#1F2A33]">
            Could not locate beneficiary record {beneficiaryId}
          </p>
          <Link
            to="/admin/users"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Users & Beneficiaries</span>
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const pastRequests = requests.filter((r) => r.beneficiaryId === ben._id);
  const deliveredReqs = pastRequests.filter((r) => r.status === "Delivered");
  const itemsReceivedByType = deliveredReqs.reduce<Record<string, number>>((acc, r) => {
    const dists = distributions.filter(
      (d) => d.requestId === r._id && d.deliveryStatus === "Delivered"
    );
    const qty = dists.length > 0 ? dists.reduce((s, d) => s + d.quantity, 0) : r.quantity;
    acc[r.resourceType] = (acc[r.resourceType] || 0) + qty;
    return acc;
  }, {});

  const relatedSurveys = fieldSurveys.filter(
    (s) => s.beneficiaryId === ben._id || (ben.villageId && s.villageId === ben.villageId)
  );
  const relatedVisits = fieldVisits.filter(
    (fv) => fv.beneficiaryId === ben._id || (ben.villageId && fv.villageId === ben.villageId)
  );

  return (
    <DashboardLayout
      title={ben.beneficiaryName}
      subtitle={`${ben.beneficiaryType} Profile · ID ${ben._id}`}
      action={
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D8D0BC] bg-white text-sm font-semibold text-[#1F2A33]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Directory</span>
        </Link>
      }
    >
      {/* Profile Details Card */}
      <div className="bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-lg bg-[#E8F0EC] text-[#214438] text-xs font-bold">
                {ben.beneficiaryType}
              </span>
              {ben.isAssisted && (
                <span className="px-3 py-1 rounded-lg bg-[#FDF3E4] text-[#854D0E] text-xs font-bold">
                  Assisted Registration (Via Volunteer {ben.createdByVolunteerId || "Field Team"})
                </span>
              )}
              {ben.registrationNumber && (
                <span className="text-xs font-mono text-[#52606D]">
                  Reg #: {ben.registrationNumber}
                </span>
              )}
              {ben.rationCardNumber && (
                <span className="text-xs font-mono text-[#52606D]">
                  Ration Card: {ben.rationCardNumber}
                </span>
              )}
            </div>
            <h2 className="text-2xl font-bold text-[#1F2A33] mt-2">{ben.beneficiaryName}</h2>
          </div>

          <div className="text-sm text-[#52606D] space-y-1">
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#2D5A4A]" />
              <span className="font-mono font-semibold text-[#1F2A33]">{ben.contactNumber}</span>
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#2D5A4A]" />
              <span>{ben.address}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#FBF7F0] p-4 rounded-xl border border-[#EFE9D8] text-sm">
          <div>
            <p className="text-xs text-[#52606D]">Contact Person</p>
            <p className="font-bold text-[#1F2A33]">{ben.contactPerson || ben.beneficiaryName}</p>
          </div>
          <div>
            <p className="text-xs text-[#52606D]">People / Residents</p>
            <p className="font-bold text-[#1F2A33] tabular-nums">
              {ben.numberOfPeople ?? ben.population ?? 1}
              {ben.numberOfStaff ? ` (+${ben.numberOfStaff} staff)` : ""}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#52606D]">Children / Elderly</p>
            <p className="font-bold text-[#1F2A33] tabular-nums">
              {ben.numberOfChildren ?? 0} children · {ben.numberOfElderly ?? 0} elderly
            </p>
          </div>
          <div>
            <p className="text-xs text-[#52606D]">Taluk / District</p>
            <p className="font-bold text-[#1F2A33]">
              {ben.taluk || "Belagavi"}, {ben.district || "Belagavi"}
            </p>
          </div>
        </div>

        {ben.specialNeeds && (
          <div className="p-3.5 rounded-xl bg-[#FCECE9] border border-[#B5483A]/30 text-sm text-[#8E2F23] flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Special Needs:</strong> {ben.specialNeeds}
            </span>
          </div>
        )}
      </div>

      {/* Items Received + Visit History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-4">
          <h3 className="text-lg font-bold text-[#1F2A33] flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-[#2D5A4A]" />
            <span>Total Essentials Received</span>
          </h3>
          {Object.keys(itemsReceivedByType).length === 0 ? (
            <p className="text-sm text-[#52606D]">No completed deliveries recorded yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(itemsReceivedByType).map(([item, qty]) => (
                <div
                  key={item}
                  className="p-4 rounded-xl bg-[#E8F0EC] border border-[#2D5A4A]/20"
                >
                  <p className="text-xs font-semibold text-[#214438]">{item}</p>
                  <p className="text-2xl font-bold text-[#2D5A4A] tabular-nums mt-0.5">
                    {qty} units
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-4">
          <h3 className="text-lg font-bold text-[#1F2A33] flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-[#D98324]" />
            <span>Field Visit & Survey History ({relatedVisits.length + relatedSurveys.length})</span>
          </h3>
          {relatedVisits.length === 0 && relatedSurveys.length === 0 ? (
            <p className="text-sm text-[#52606D]">No volunteer field visits logged yet.</p>
          ) : (
            <div className="space-y-2.5">
              {relatedVisits.map((fv) => (
                <div
                  key={fv._id}
                  className="p-3 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8] flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-[#1F2A33]">{fv.targetName}</p>
                    <p className="text-[#52606D]">
                      Visit {fv._id} · Planned {formatDate(fv.plannedDate)}
                    </p>
                  </div>
                  <StatusBadge status={fv.status} />
                </div>
              ))}
              {relatedSurveys.map((srv) => (
                <div
                  key={srv._id}
                  className="p-3 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8] flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-[#1F2A33]">
                      Survey {srv._id} ({srv.peopleAffected} people)
                    </p>
                    <p className="text-[#52606D]">
                      {srv.itemsNeeded.map((i) => `${i.quantity} ${i.itemName}`).join(", ")}
                    </p>
                  </div>
                  <StatusBadge status={srv.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Past Requests */}
      <div className="bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-4">
        <h3 className="text-lg font-bold text-[#1F2A33] flex items-center gap-2">
          <Users className="w-5 h-5 text-[#2D5A4A]" />
          <span>Past Requests ({pastRequests.length})</span>
        </h3>
        {pastRequests.length === 0 ? (
          <p className="text-sm text-[#52606D]">No requests submitted yet.</p>
        ) : (
          <div className="divide-y divide-[#EFE9D8]">
            {pastRequests.map((req) => (
              <div
                key={req._id}
                className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-bold text-[#1F2A33]">
                    {req._id} · {req.resourceType} ({req.quantity} units)
                    {req.submittedVia === "Volunteer Field Visit" && (
                      <span className="ml-2 text-xs text-[#2D5A4A] font-semibold">
                        [Field Verified]
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-[#52606D] mt-0.5">
                    {formatDate(req.requestDate)} · {req.description}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {req.urgency !== "Normal" && <StatusBadge status={req.urgency} />}
                  <StatusBadge status={req.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
