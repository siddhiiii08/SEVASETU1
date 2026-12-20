import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import {
  Trees,
  Plus,
  AlertTriangle,
  Building2,
  CalendarDays,
  ArrowRight,
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { Modal } from "../../components/Modal";
import { usePortal } from "../../context/PortalContext";
import { daysSince, formatDate } from "../../utils/formatters";

function makeDirectoryPin(color: string, square = false) {
  return L.divIcon({
    className: "sevasetu-dir-pin",
    html: `<div style="width:22px;height:22px;border-radius:${
      square ? "6px" : "9999px"
    };background:${color};border:3px solid #FFF;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

export const VillagesDirectoryPage: React.FC = () => {
  const { villages, beneficiaries, requests, fieldSurveys, createVillage } = usePortal();

  const [viewMode, setViewMode] = useState<"all" | "neglected" | "institutions">("all");
  const [showAddVillage, setShowAddVillage] = useState(false);

  const [name, setName] = useState("");
  const [panchayat, setPanchayat] = useState("");
  const [taluk, setTaluk] = useState("Belagavi");
  const [district, setDistrict] = useState("Belagavi");
  const [nearestTown, setNearestTown] = useState("");
  const [population, setPopulation] = useState("950");
  const [households, setHouseholds] = useState("190");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [latitude, setLatitude] = useState("15.8850");
  const [longitude, setLongitude] = useState("74.6100");

  const villageRows = useMemo(() => {
    return villages.map((v) => {
      const daysSinceVisit = daysSince(v.lastVisitDate);
      const isNeverVisited = !v.lastVisitDate;
      const isNeglected = isNeverVisited || (daysSinceVisit !== null && daysSinceVisit >= 20);
      const pendingNeeds = requests.filter(
        (r) =>
          r.status !== "Delivered" &&
          r.status !== "Rejected" &&
          r.location.toLowerCase().includes(v.name.toLowerCase())
      ).length;
      const surveysCount = fieldSurveys.filter(
        (s) => s.villageId === v._id || s.villageName.toLowerCase() === v.name.toLowerCase()
      ).length;
      return {
        village: v,
        daysSinceVisit,
        isNeverVisited,
        isNeglected,
        pendingNeeds,
        surveysCount,
      };
    });
  }, [villages, requests, fieldSurveys]);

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

  const handleCreateVillage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await createVillage({
      name: name.trim(),
      panchayat: panchayat.trim(),
      taluk: taluk.trim(),
      district: district.trim(),
      nearestTown: nearestTown.trim(),
      population: Number(population) || 500,
      households: Number(households) || 100,
      contactPerson: contactPerson.trim() || "Village Coordinator",
      phone: phone.trim(),
      latitude: Number(latitude) || 15.85,
      longitude: Number(longitude) || 74.5,
    });
    setShowAddVillage(false);
    setName("");
    setContactPerson("");
    setPhone("");
  };

  const displayedVillages =
    viewMode === "neglected" ? villageRows.filter((r) => r.isNeglected) : villageRows;

  return (
    <DashboardLayout
      title="Villages & Institutions Directory"
      subtitle="Monitor outreach coverage across Belagavi villages, old-age homes, orphanages, and shelters — spot unvisited or neglected communities quickly."
      action={
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddVillage(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#2D5A4A] bg-white text-[#2D5A4A] text-sm font-semibold hover:bg-[#E8F0EC]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Village</span>
          </button>
          <Link
            to="/admin/assign-visits"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438]"
          >
            <span>Assign Field Visits</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      }
    >
      {/* Filter Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E5DEC9] rounded-xl">
        <button
          type="button"
          onClick={() => setViewMode("all")}
          className={`px-4 py-2 rounded-lg text-sm font-semibold ${
            viewMode === "all" ? "bg-[#2D5A4A] text-white" : "text-[#52606D]"
          }`}
        >
          All Villages ({villages.length})
        </button>
        <button
          type="button"
          onClick={() => setViewMode("neglected")}
          className={`px-4 py-2 rounded-lg text-sm font-semibold ${
            viewMode === "neglected" ? "bg-[#B5483A] text-white" : "text-[#52606D]"
          }`}
        >
          Unvisited / Neglected ({villageRows.filter((r) => r.isNeglected).length})
        </button>
        <button
          type="button"
          onClick={() => setViewMode("institutions")}
          className={`px-4 py-2 rounded-lg text-sm font-semibold ${
            viewMode === "institutions" ? "bg-[#2D5A4A] text-white" : "text-[#52606D]"
          }`}
        >
          Care Homes & Shelters ({institutions.length})
        </button>
      </div>

      {/* Directory Map */}
      <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#1F2A33]">Regional Outreach Coverage Map</h2>
          <div className="flex flex-wrap gap-4 text-xs text-[#52606D]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#2D5A4A]" /> Visited Recently
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#D98324]" /> Neglected (&ge;20 days)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#64748B]" /> Never Visited
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#4338CA]" /> Institution
            </span>
          </div>
        </div>

        <div className="rounded-xl overflow-hidden border border-[#D8D0BC] h-72">
          <MapContainer
            center={[16.08, 74.58]}
            zoom={9}
            scrollWheelZoom={false}
            className="w-full h-full"
          >
            <TileLayer
              attribution="&copy; OpenStreetMap"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {villageRows.map(({ village, isNeverVisited, isNeglected, daysSinceVisit }) => (
              <Marker
                key={village._id}
                position={[village.latitude, village.longitude]}
                icon={makeDirectoryPin(
                  isNeverVisited ? "#64748B" : isNeglected ? "#D98324" : "#2D5A4A"
                )}
              >
                <Popup>
                  <div className="text-xs space-y-1">
                    <p className="font-bold">
                      {village.name} ({village.taluk})
                    </p>
                    <p>
                      Pop: {village.population} · Households: {village.households}
                    </p>
                    <p>
                      {isNeverVisited
                        ? "Never visited yet"
                        : `Last visit: ${daysSinceVisit} days ago`}
                    </p>
                  </div>
                </Popup>
              </Marker>
            ))}
            {institutions.map((inst) => (
              <Marker
                key={inst._id}
                position={[inst.latitude || 15.85, inst.longitude || 74.51]}
                icon={makeDirectoryPin("#4338CA", true)}
              >
                <Popup>
                  <div className="text-xs space-y-1">
                    <p className="font-bold">{inst.beneficiaryName}</p>
                    <p>{inst.beneficiaryType}</p>
                    <p>Residents: {inst.numberOfPeople || "—"}</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>

      {/* Villages or Institutions Grid */}
      {viewMode !== "institutions" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedVillages.map(
            ({ village, daysSinceVisit, isNeverVisited, isNeglected, pendingNeeds, surveysCount }) => (
              <article
                key={village._id}
                className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#52606D]">
                      {village._id} · {village.taluk} Taluk
                    </p>
                    <h3 className="text-xl font-bold text-[#1F2A33] flex items-center gap-2 mt-0.5">
                      <Trees className="w-5 h-5 text-[#2D5A4A]" />
                      <span>{village.name}</span>
                    </h3>
                    <p className="text-xs text-[#52606D] mt-0.5">
                      Contact: {village.contactPerson} ({village.phone || "—"})
                    </p>
                  </div>

                  {isNeverVisited ? (
                    <StatusBadge status="Critical" />
                  ) : isNeglected ? (
                    <StatusBadge status="Neglected" />
                  ) : (
                    <StatusBadge status="Completed" />
                  )}
                </div>

                {(isNeverVisited || isNeglected) && (
                  <p className="text-xs font-bold text-[#8E2F23] bg-[#FCECE9] px-3 py-2 rounded-lg flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      {isNeverVisited
                        ? "Unvisited village — assign a volunteer outreach visit."
                        : `Neglected for ${daysSinceVisit} days (last visited ${formatDate(
                            village.lastVisitDate
                          )}).`}
                    </span>
                  </p>
                )}

                <div className="grid grid-cols-3 gap-2 text-xs bg-[#FBF7F0] p-3 rounded-xl border border-[#EFE9D8] tabular-nums">
                  <div>
                    <p className="text-[#52606D]">Population</p>
                    <p className="font-bold text-[#1F2A33] text-sm">{village.population}</p>
                  </div>
                  <div>
                    <p className="text-[#52606D]">Households</p>
                    <p className="font-bold text-[#1F2A33] text-sm">{village.households}</p>
                  </div>
                  <div>
                    <p className="text-[#52606D]">Open Needs</p>
                    <p className="font-bold text-[#B5483A] text-sm">{pendingNeeds}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52606D] pt-1">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5" />
                    Last delivery: {formatDate(village.lastDeliveryDate)} · {surveysCount} surveys
                  </span>
                  <Link
                    to={`/admin/assign-visits?villageId=${village._id}`}
                    className="font-bold text-[#2D5A4A] hover:underline"
                  >
                    Assign Visit →
                  </Link>
                </div>
              </article>
            )
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {institutions.map((inst) => {
            const instReqs = requests.filter((r) => r.beneficiaryId === inst._id);
            const openReqs = instReqs.filter(
              (r) => r.status !== "Delivered" && r.status !== "Rejected"
            ).length;
            return (
              <article
                key={inst._id}
                className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#52606D]">
                      {inst._id} · {inst.beneficiaryType}
                    </p>
                    <h3 className="text-lg font-bold text-[#1F2A33] flex items-center gap-2 mt-0.5">
                      <Building2 className="w-5 h-5 text-[#2D5A4A]" />
                      <span>{inst.beneficiaryName}</span>
                    </h3>
                    <p className="text-xs text-[#52606D] mt-0.5">{inst.address}</p>
                  </div>
                  <StatusBadge status={openReqs > 0 ? "Urgent" : "Active"} />
                </div>

                <div className="text-xs text-[#1F2A33] bg-[#FBF7F0] p-3 rounded-xl border border-[#EFE9D8] space-y-1">
                  <p>
                    <strong>Residents:</strong> {inst.numberOfPeople || "—"} ·{" "}
                    <strong>Contact:</strong> {inst.contactPerson || "—"} ({inst.contactNumber})
                  </p>
                  {inst.specialNeeds && (
                    <p className="text-[#52606D]">Special Needs: {inst.specialNeeds}</p>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <Link
                    to={`/admin/beneficiaries/${inst._id}`}
                    className="font-bold text-[#2D5A4A] hover:underline"
                  >
                    View Institution Profile →
                  </Link>
                  <Link
                    to={`/admin/assign-visits?beneficiaryId=${inst._id}`}
                    className="font-bold text-[#D98324] hover:underline"
                  >
                    Assign Check-in Visit →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add Village Modal */}
      <Modal
        isOpen={showAddVillage}
        onClose={() => setShowAddVillage(false)}
        title="Add Village to Directory"
        subtitle="Add a Gram Panchayat or hamlet for outreach tracking."
      >
        <form onSubmit={handleCreateVillage} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1F2A33]">Village Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2A33]">Gram Panchayat</label>
              <input
                type="text"
                value={panchayat}
                onChange={(e) => setPanchayat(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2A33]">Taluk</label>
              <input
                type="text"
                value={taluk}
                onChange={(e) => setTaluk(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2A33]">District</label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2A33]">Population</label>
              <input
                type="number"
                value={population}
                onChange={(e) => setPopulation(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2A33]">Households</label>
              <input
                type="number"
                value={households}
                onChange={(e) => setHouseholds(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2A33]">Contact Person</label>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2A33]">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2A33]">Latitude</label>
              <input
                type="number"
                step="0.0001"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2A33]">Longitude</label>
              <input
                type="number"
                step="0.0001"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowAddVillage(false)}
              className="px-5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-bold"
            >
              Add Village
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
