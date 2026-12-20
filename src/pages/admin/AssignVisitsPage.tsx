import React, { useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ClipboardList, Navigation, Award, CalendarDays } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { calculateDistanceKm } from "../../utils/geo";
import { daysSince, formatDate } from "../../utils/formatters";

export const AssignVisitsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialVillageId = searchParams.get("villageId") || "";
  const initialBenId = searchParams.get("beneficiaryId") || "";

  const {
    villages,
    beneficiaries,
    volunteers,
    users,
    fieldVisits,
    fieldSurveys,
    distributions,
    assignFieldVisit,
  } = usePortal();

  const [targetType, setTargetType] = useState<"Village" | "Institution">(
    initialBenId ? "Institution" : "Village"
  );
  const [villageId, setVillageId] = useState(initialVillageId || villages[0]?._id || "");
  const [beneficiaryId, setBeneficiaryId] = useState(initialBenId);
  const [volunteerId, setVolunteerId] = useState("");
  const [plannedDate, setPlannedDate] = useState("2026-12-13");
  const [route, setRoute] = useState("CTR-01 Central Hub -> Field Target");
  const [notes, setNotes] = useState("");

  const institutions = useMemo(
    () =>
      beneficiaries.filter(
        (b) =>
          b.beneficiaryType === "Old-Age Home" ||
          b.beneficiaryType === "Orphanage" ||
          b.beneficiaryType === "Ashram / Shelter"
      ),
    [beneficiaries]
  );

  const selectedTarget = useMemo(() => {
    if (targetType === "Village") {
      const v = villages.find((item) => item._id === villageId) || villages[0];
      return v
        ? {
            name: `${v.name} (${v.taluk})`,
            taluk: v.taluk,
            district: v.district,
            latitude: v.latitude,
            longitude: v.longitude,
          }
        : null;
    }
    const inst =
      institutions.find((b) => b._id === beneficiaryId) || institutions[0] || null;
    return inst
      ? {
          name: inst.beneficiaryName,
          taluk: inst.taluk || "Belagavi",
          district: inst.district || "Belagavi",
          latitude: inst.latitude || 15.8497,
          longitude: inst.longitude || 74.4977,
        }
      : null;
  }, [targetType, villageId, beneficiaryId, villages, institutions]);

  // Nearest-volunteer ranking using Haversine distance
  const rankedVolunteers = useMemo(() => {
    return volunteers
      .map((vol) => {
        const usr = users.find((u) => u._id === vol.userId);
        const distKm = selectedTarget
          ? calculateDistanceKm(
              usr?.latitude || 15.8497,
              usr?.longitude || 74.4977,
              selectedTarget.latitude,
              selectedTarget.longitude
            )
          : 0;
        const surveysDone = fieldSurveys.filter((s) => s.volunteerId === vol._id).length;
        const coveredSet = new Set([
          ...fieldSurveys
            .filter((s) => s.volunteerId === vol._id)
            .map((s) => s.villageId || s.villageName),
          ...fieldVisits
            .filter((fv) => fv.volunteerId === vol._id && fv.status === "Completed")
            .map((fv) => fv.villageId || fv.targetName),
        ]);
        const deliveriesCompleted = distributions.filter(
          (d) => d.volunteerId === vol._id && d.deliveryStatus === "Delivered"
        ).length;

        return {
          vol,
          name: usr?.name || vol._id,
          phone: usr?.phone || "—",
          location: usr?.location || "Belagavi",
          distKm,
          surveysDone,
          villagesCovered: coveredSet.size,
          deliveriesCompleted,
        };
      })
      .sort((a, b) => a.distKm - b.distKm);
  }, [volunteers, users, selectedTarget, fieldSurveys, fieldVisits, distributions]);

  const effectiveVolunteerId = volunteerId || rankedVolunteers[0]?.vol._id || "";

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTarget || !effectiveVolunteerId) return;

    await assignFieldVisit({
      villageId: targetType === "Village" ? villageId : null,
      beneficiaryId:
        targetType === "Institution"
          ? beneficiaryId || institutions[0]?._id || null
          : null,
      targetType,
      targetName: selectedTarget.name,
      taluk: selectedTarget.taluk,
      district: selectedTarget.district,
      latitude: selectedTarget.latitude,
      longitude: selectedTarget.longitude,
      volunteerId: effectiveVolunteerId,
      plannedDate,
      route,
      notes,
    });
    setNotes("");
  };

  return (
    <DashboardLayout
      title="Assign Field Visits & Volunteer Performance"
      subtitle="Pick unvisited or neglected villages, review nearest-volunteer distance suggestions, and track outreach performance."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Assignment Form */}
        <form
          onSubmit={handleAssign}
          className="lg:col-span-5 bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-4"
        >
          <h2 className="text-xl font-bold text-[#1F2A33] flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-[#2D5A4A]" />
            <span>Assign New Field Visit</span>
          </h2>

          <div className="grid grid-cols-2 gap-2.5">
            {(["Village", "Institution"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTargetType(t)}
                className={`py-2.5 rounded-xl border-2 text-sm font-bold ${
                  targetType === t
                    ? "border-[#2D5A4A] bg-[#E8F0EC] text-[#214438]"
                    : "border-[#D8D0BC] bg-white text-[#1F2A33]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {targetType === "Village" ? (
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Select Village (Unvisited & Neglected prioritized) *
              </label>
              <select
                value={villageId}
                onChange={(e) => setVillageId(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
              >
                {villages.map((v) => {
                  const d = daysSince(v.lastVisitDate);
                  const flag = !v.lastVisitDate
                    ? " [UNVISITED]"
                    : d !== null && d >= 20
                    ? ` [Neglected ${d}d]`
                    : "";
                  return (
                    <option key={v._id} value={v._id}>
                      {v.name} ({v.taluk}){flag}
                    </option>
                  );
                })}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Select Institution / Shelter *
              </label>
              <select
                value={beneficiaryId || institutions[0]?._id || ""}
                onChange={(e) => setBeneficiaryId(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
              >
                {institutions.map((inst) => (
                  <option key={inst._id} value={inst._id}>
                    {inst.beneficiaryName} ({inst.beneficiaryType})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-[#1F2A33]">
              Assign Volunteer (Sorted Nearest First) *
            </label>
            <select
              value={effectiveVolunteerId}
              onChange={(e) => setVolunteerId(e.target.value)}
              className="mt-1.5 w-full px-3.5 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
            >
              {rankedVolunteers.map((rv, idx) => (
                <option key={rv.vol._id} value={rv.vol._id}>
                  {idx === 0 ? "★ Nearest: " : ""}
                  {rv.name} — {rv.distKm} km away ({rv.vol.availability})
                </option>
              ))}
            </select>
            {rankedVolunteers[0] && (
              <p className="text-xs font-semibold text-[#2D5A4A] mt-1">
                Nearest volunteer suggestion: {rankedVolunteers[0].name} ({rankedVolunteers[0].distKm} km
                from {selectedTarget?.name})
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">Planned Date *</label>
              <input
                type="date"
                value={plannedDate}
                onChange={(e) => setPlannedDate(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">Route</label>
              <input
                type="text"
                value={route}
                onChange={(e) => setRoute(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1F2A33]">Coordinator Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ask about drinking water, elderly residents, and road condition."
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-[#2D5A4A] text-white font-bold text-sm hover:bg-[#214438] min-h-[48px]"
          >
            Assign Field Visit
          </button>
        </form>

        {/* Visit Schedule & Volunteer Performance */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-4">
            <h2 className="text-lg font-bold text-[#1F2A33] flex items-center gap-2">
              <Award className="w-5 h-5 text-[#D98324]" />
              <span>Volunteer Field Performance</span>
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5DEC9] text-xs uppercase text-[#52606D]">
                  <tr>
                    <th className="py-2.5 pr-3">Volunteer</th>
                    <th className="py-2.5 px-3">Distance</th>
                    <th className="py-2.5 px-3">Surveys Done</th>
                    <th className="py-2.5 px-3">Villages Covered</th>
                    <th className="py-2.5 pl-3">Deliveries</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE9D8] tabular-nums">
                  {rankedVolunteers.map((rv) => (
                    <tr key={rv.vol._id}>
                      <td className="py-2.5 pr-3">
                        <p className="font-bold text-[#1F2A33]">{rv.name}</p>
                        <p className="text-xs text-[#52606D]">{rv.vol.skills}</p>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-[#2D5A4A] font-semibold">
                        {rv.distKm} km
                      </td>
                      <td className="py-2.5 px-3 font-bold">{rv.surveysDone}</td>
                      <td className="py-2.5 px-3 font-bold">{rv.villagesCovered}</td>
                      <td className="py-2.5 pl-3 font-bold text-[#2D5A4A]">
                        {rv.deliveriesCompleted}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-4">
            <h2 className="text-lg font-bold text-[#1F2A33] flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-[#2D5A4A]" />
              <span>Assigned Field Visits ({fieldVisits.length})</span>
            </h2>
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {fieldVisits.map((fv) => {
                const volUsr = users.find(
                  (u) => u._id === volunteers.find((v) => v._id === fv.volunteerId)?.userId
                );
                return (
                  <div
                    key={fv._id}
                    className="p-3.5 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8] flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#1F2A33] text-sm">{fv.targetName}</p>
                      <p className="text-[#52606D] flex items-center gap-1 mt-0.5">
                        <Navigation className="w-3.5 h-3.5 text-[#2D5A4A]" />
                        <span>
                          {volUsr?.name || fv.volunteerId} · Planned {formatDate(fv.plannedDate)} ·{" "}
                          {fv.route}
                        </span>
                      </p>
                    </div>
                    <StatusBadge status={fv.status} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
