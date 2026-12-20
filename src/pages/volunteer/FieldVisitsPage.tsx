import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import {
  ClipboardList,
  Plus,
  MapPin,
  Navigation,
  CheckCircle2,
  CalendarDays,
  FilePlus2,
  WifiOff,
  Wifi,
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { Modal } from "../../components/Modal";
import { usePortal } from "../../context/PortalContext";
import { FieldVisitStatus } from "../../types/models";
import { formatDate } from "../../utils/formatters";
import { calculateDistanceKm, buildGoogleMapsDirectionsUrl } from "../../utils/geo";

function makeVisitIcon(status: FieldVisitStatus) {
  const color =
    status === "Completed" ? "#2D5A4A" : status === "In Progress" ? "#4338CA" : "#D98324";
  return L.divIcon({
    className: "sevasetu-visit-pin",
    html: `<div style="width:26px;height:26px;border-radius:9999px;background:${color};border:3px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

export const FieldVisitsPage: React.FC = () => {
  const {
    currentUser,
    currentVolunteer,
    fieldVisits,
    fieldSurveys,
    villages,
    beneficiaries,
    isOnline,
    offlineTestMode,
    setOfflineTestMode,
    pendingSyncCount,
    syncPendingSurveys,
    assignFieldVisit,
    advanceFieldVisitStatus,
  } = usePortal();

  const [filter, setFilter] = useState<"all" | FieldVisitStatus>("all");
  const [showAddModal, setShowAddModal] = useState(false);

  const [targetType, setTargetType] = useState<"Village" | "Institution">("Village");
  const [selectedVillageId, setSelectedVillageId] = useState(villages[0]?._id || "");
  const [selectedBenId, setSelectedBenId] = useState("");
  const [plannedDate, setPlannedDate] = useState("2026-12-12");
  const [routeNotes, setRouteNotes] = useState("CTR-01 Club Road -> Outreach Location");
  const [notes, setNotes] = useState("");

  const volLat = currentUser?.latitude || 15.8497;
  const volLng = currentUser?.longitude || 74.4977;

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

  const myVisits = useMemo(() => {
    const mine = fieldVisits.filter((v) =>
      currentVolunteer ? v.volunteerId === currentVolunteer._id : true
    );
    const list = mine.length > 0 ? mine : fieldVisits;
    return list
      .filter((v) => (filter === "all" ? true : v.status === filter))
      .map((visit) => {
        const surveysCount = fieldSurveys.filter((s) => s.visitId === visit._id).length;
        const distKm = calculateDistanceKm(volLat, volLng, visit.latitude, visit.longitude);
        return { visit, surveysCount, distKm };
      });
  }, [fieldVisits, fieldSurveys, currentVolunteer, filter, volLat, volLng]);

  const handleAddVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentVolunteer) return;

    if (targetType === "Village") {
      const vil = villages.find((v) => v._id === selectedVillageId);
      if (!vil) return;
      await assignFieldVisit({
        villageId: vil._id,
        beneficiaryId: null,
        targetType: "Village",
        targetName: `${vil.name} Village Outreach`,
        taluk: vil.taluk,
        district: vil.district,
        latitude: vil.latitude,
        longitude: vil.longitude,
        volunteerId: currentVolunteer._id,
        plannedDate,
        route: routeNotes,
        notes,
      });
    } else {
      const inst = institutions.find((b) => b._id === selectedBenId) || institutions[0];
      if (!inst) return;
      await assignFieldVisit({
        villageId: null,
        beneficiaryId: inst._id,
        targetType: "Institution",
        targetName: inst.beneficiaryName,
        taluk: inst.taluk || "Belagavi",
        district: inst.district || "Belagavi",
        latitude: inst.latitude || 15.8497,
        longitude: inst.longitude || 74.4977,
        volunteerId: currentVolunteer._id,
        plannedDate,
        route: routeNotes,
        notes,
      });
    }
    setShowAddModal(false);
    setNotes("");
  };

  return (
    <DashboardLayout
      title="Field Visits"
      subtitle="Visit assigned villages, old-age homes, and shelters to ask residents what they need and submit surveys on their behalf."
      action={
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#2D5A4A] bg-white text-[#2D5A4A] text-sm font-semibold hover:bg-[#E8F0EC] min-h-[44px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add New Visit</span>
          </button>
          <Link
            to="/volunteer/new-survey"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] min-h-[44px]"
          >
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
            <span>New Field Survey</span>
          </Link>
        </div>
      }
    >
      {/* Connectivity & Offline Sync Bar */}
      <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isOnline ? "bg-[#E8F0EC] text-[#2D5A4A]" : "bg-[#FDF3E4] text-[#9A5912]"
            }`}
          >
            {isOnline ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
          </div>
          <div>
            <p className="text-sm font-bold text-[#1F2A33]">
              {isOnline ? "Online — Surveys sync immediately" : "Offline Mode — Saving locally"}
            </p>
            <p className="text-xs text-[#52606D]">
              {pendingSyncCount > 0
                ? `${pendingSyncCount} survey(s) waiting to sync.`
                : "All field surveys are up to date."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {pendingSyncCount > 0 && isOnline && (
            <button
              type="button"
              onClick={() => void syncPendingSurveys()}
              className="px-4 py-2 rounded-xl bg-[#D98324] text-white text-xs font-bold hover:bg-[#B86D1B] min-h-[40px]"
            >
              Sync {pendingSyncCount} Now
            </button>
          )}
          <button
            type="button"
            onClick={() => setOfflineTestMode(!offlineTestMode)}
            className="px-3.5 py-2 rounded-xl border border-[#D8D0BC] bg-[#FBF7F0] text-xs font-semibold text-[#1F2A33] hover:bg-[#EFE9D8] min-h-[40px]"
          >
            {offlineTestMode ? "Go Back Online" : "Test Offline Mode"}
          </button>
        </div>
      </div>

      {/* Filter Tabs + Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E5DEC9] rounded-xl">
            {(["all", "Planned", "In Progress", "Completed"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors min-h-[40px] ${
                  filter === tab
                    ? "bg-[#2D5A4A] text-white"
                    : "text-[#52606D] hover:text-[#1F2A33]"
                }`}
              >
                {tab === "all" ? "All Visits" : tab}
              </button>
            ))}
          </div>

          {myVisits.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5DEC9] p-10 text-center">
              <ClipboardList className="w-10 h-10 text-[#52606D] mx-auto" aria-hidden="true" />
              <p className="mt-3 text-lg font-semibold text-[#1F2A33]">No field visits found</p>
              <p className="text-sm text-[#52606D] mt-1">
                Tap &ldquo;Add New Visit&rdquo; to log an outreach trip to a nearby village or shelter.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {myVisits.map(({ visit, surveysCount, distKm }) => (
                <article
                  key={visit._id}
                  className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono font-semibold text-[#52606D]">
                        {visit._id} · {visit.targetType}
                      </p>
                      <h2 className="text-xl font-bold text-[#1F2A33] mt-0.5">
                        {visit.targetName}
                      </h2>
                      <p className="text-xs text-[#52606D] mt-0.5">
                        {visit.taluk ? `${visit.taluk}, ` : ""}
                        {visit.district || "Belagavi"} ·{" "}
                        <span className="font-mono font-semibold text-[#2D5A4A] tabular-nums">
                          {distKm} km away
                        </span>
                      </p>
                    </div>
                    <StatusBadge status={visit.status} />
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8] text-xs space-y-1.5">
                    <p className="text-[#1F2A33] flex items-center gap-2">
                      <CalendarDays className="w-4 h-4 text-[#2D5A4A] shrink-0" aria-hidden="true" />
                      <span>
                        <strong>Planned:</strong> {formatDate(visit.plannedDate)}
                        {visit.completedDate && ` · Completed: ${formatDate(visit.completedDate)}`}
                      </span>
                    </p>
                    <p className="text-[#1F2A33] flex items-start gap-2">
                      <Navigation className="w-4 h-4 text-[#D98324] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        <strong>Route:</strong> {visit.route}
                      </span>
                    </p>
                    {visit.notes && <p className="text-[#52606D]">{visit.notes}</p>}
                    <p className="font-semibold text-[#2D5A4A] tabular-nums">
                      Surveys recorded on this visit: {surveysCount}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {visit.status === "Planned" && (
                        <button
                          type="button"
                          onClick={() => void advanceFieldVisitStatus(visit._id, "In Progress")}
                          className="px-4 py-2.5 rounded-xl bg-[#FDF3E4] border border-[#D98324] text-[#7A440B] text-xs font-bold hover:bg-[#FBE6C5] min-h-[44px]"
                        >
                          Start Visit
                        </button>
                      )}
                      {visit.status !== "Completed" && (
                        <button
                          type="button"
                          onClick={() => void advanceFieldVisitStatus(visit._id, "Completed")}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#2D5A4A] text-[#2D5A4A] text-xs font-bold hover:bg-[#E8F0EC] min-h-[44px]"
                        >
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          <span>Mark Completed</span>
                        </button>
                      )}
                      <a
                        href={buildGoogleMapsDirectionsUrl(visit.latitude, visit.longitude)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#52606D] hover:text-[#2D5A4A] px-2 py-2"
                      >
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Directions</span>
                      </a>
                    </div>

                    <Link
                      to={`/volunteer/new-survey?visitId=${visit._id}`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] min-h-[44px]"
                    >
                      <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                      <span>Record Villager Needs</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Route Map */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5DEC9] p-4 space-y-3">
          <h2 className="text-lg font-bold text-[#1F2A33]">Assigned Visit Locations</h2>
          <div className="rounded-xl overflow-hidden border border-[#D8D0BC] h-80 lg:h-[460px]">
            <MapContainer
              center={[volLat, volLng]}
              zoom={9}
              scrollWheelZoom={false}
              className="w-full h-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {myVisits.map(({ visit }) => (
                <Marker
                  key={visit._id}
                  position={[visit.latitude, visit.longitude]}
                  icon={makeVisitIcon(visit.status)}
                >
                  <Popup>
                    <div className="text-xs space-y-1">
                      <p className="font-bold">{visit.targetName}</p>
                      <p>Status: {visit.status}</p>
                      <p>Planned: {visit.plannedDate}</p>
                      <Link
                        to={`/volunteer/new-survey?visitId=${visit._id}`}
                        className="text-[#2D5A4A] font-semibold underline block pt-1"
                      >
                        Record Field Survey →
                      </Link>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-[#52606D]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#D98324]" /> Planned
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#4338CA]" /> In Progress
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#2D5A4A]" /> Completed
            </span>
          </div>
        </div>
      </div>

      {/* Add New Visit Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Schedule / Log New Field Visit"
        subtitle="Pick a village or institution to visit and record needs."
      >
        <form onSubmit={handleAddVisit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {(["Village", "Institution"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTargetType(t)}
                className={`py-3 rounded-xl border-2 text-sm font-bold min-h-[44px] ${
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
              <label className="block text-sm font-semibold text-[#1F2A33]">Select Village *</label>
              <select
                value={selectedVillageId}
                onChange={(e) => setSelectedVillageId(e.target.value)}
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
              >
                {villages.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.name} ({v.taluk}) — {v.households} households
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Select Care Home / Shelter *
              </label>
              <select
                value={selectedBenId || institutions[0]?._id || ""}
                onChange={(e) => setSelectedBenId(e.target.value)}
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
              >
                {institutions.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.beneficiaryName} ({b.beneficiaryType})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">Planned Date *</label>
              <input
                type="date"
                value={plannedDate}
                onChange={(e) => setPlannedDate(e.target.value)}
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">Route</label>
              <input
                type="text"
                value={routeNotes}
                onChange={(e) => setRouteNotes(e.target.value)}
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1F2A33]">Visit Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any notes about road access, local ASHA worker contact, or needs"
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438]"
            >
              Add Visit
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
