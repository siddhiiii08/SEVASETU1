import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  CircleMarker,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import { Layers, Check, Share2, Flame, Building2, Truck, Trees, ClipboardList } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { HelpRequest } from "../../types/models";
import { BENEFICIARY_TYPES, RESOURCE_TYPES, formatDate } from "../../utils/formatters";
import { calculateDistanceKm } from "../../utils/geo";

function createRequestMarkerIcon(status: string, isPriority?: boolean) {
  const colorMap: Record<string, string> = {
    Pending: "#D98324",
    Approved: "#0284C7",
    Rejected: "#B5483A",
    Delivered: "#16A34A",
  };
  const bg = colorMap[status] || "#52606D";
  const ring = isPriority
    ? `<span class="sevasetu-priority-ring" style="position:absolute;inset:-6px;border-radius:9999px;border:2px solid #B5483A;"></span>`
    : "";
  return L.divIcon({
    className: "sevasetu-req-marker",
    html: `<div style="position:relative;width:20px;height:20px;border-radius:9999px;background:${bg};border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.35);">${ring}</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

function createClusterIcon(count: number) {
  return L.divIcon({
    className: "sevasetu-cluster-marker",
    html: `<div style="width:36px;height:36px;border-radius:9999px;background:#2D5A4A;border:3px solid #FFFFFF;color:#FFFFFF;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,0.35);">${count}</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

const CENTER_ICON = L.divIcon({
  className: "sevasetu-center-marker",
  html: `<div style="width:28px;height:28px;border-radius:8px;background:#1F2A33;border:2px solid #FFFFFF;color:#F6C88B;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;box-shadow:0 2px 8px rgba(0,0,0,0.35);">H</div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function createVolunteerIcon(busy: boolean) {
  const color = busy ? "#D98324" : "#2D5A4A";
  return L.divIcon({
    className: "sevasetu-vol-marker",
    html: `<div style="width:22px;height:22px;border-radius:6px;background:${color};border:2px solid #FFFFFF;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;box-shadow:0 2px 6px rgba(0,0,0,0.3);">V</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function createVillageOrInstIcon(unvisited: boolean, isInstitution = false) {
  const bg = unvisited ? "#64748B" : isInstitution ? "#4338CA" : "#15803D";
  const label = isInstitution ? "I" : "G";
  return L.divIcon({
    className: "sevasetu-vil-marker",
    html: `<div style="width:22px;height:22px;border-radius:${isInstitution ? "6px" : "9999px"};background:${bg};border:2px solid #FFFFFF;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;box-shadow:0 2px 6px rgba(0,0,0,0.3);">${label}</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function createSurveyIcon(status: string) {
  const bg =
    status === "Verified" || status === "Delivered"
      ? "#16A34A"
      : status === "Submitted"
      ? "#0284C7"
      : status === "Rejected"
      ? "#B5483A"
      : "#D98324";
  return L.divIcon({
    className: "sevasetu-srv-marker",
    html: `<div style="width:18px;height:18px;transform:rotate(45deg);background:${bg};border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

interface MapViewportControllerProps {
  focusTarget: { lat: number; lng: number; zoom: number } | null;
  onZoomChange: (zoom: number) => void;
}

const MapViewportController: React.FC<MapViewportControllerProps> = ({
  focusTarget,
  onZoomChange,
}) => {
  const map = useMap();

  useEffect(() => {
    if (focusTarget) {
      map.flyTo([focusTarget.lat, focusTarget.lng], focusTarget.zoom, { duration: 0.6 });
    }
  }, [focusTarget, map]);

  useMapEvents({
    zoomend() {
      onZoomChange(map.getZoom());
    },
  });

  return null;
};

export const LiveMapPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    requests,
    beneficiaries,
    villages,
    fieldSurveys,
    collectionCenters,
    inventory,
    volunteers,
    users,
    distributions,
    campaigns,
    approveRequest,
    assignVolunteerToDistribution,
    allocateToRequest,
  } = usePortal();

  const [statusFilter, setStatusFilter] = useState("All");
  const [resourceFilter, setResourceFilter] = useState("All");
  const [beneficiaryTypeFilter, setBeneficiaryTypeFilter] = useState("All");
  const [campaignFilter, setCampaignFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [showCenters, setShowCenters] = useState(true);
  const [showVolunteers, setShowVolunteers] = useState(true);
  const [showCampaignZones, setShowCampaignZones] = useState(true);
  const [showVillagesInstitutions, setShowVillagesInstitutions] = useState(true);
  const [showFieldSurveys, setShowFieldSurveys] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);

  const [zoomLevel, setZoomLevel] = useState(10);
  const [focusTarget, setFocusTarget] = useState<{
    lat: number;
    lng: number;
    zoom: number;
  } | null>(null);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [quickVolunteerMap, setQuickVolunteerMap] = useState<Record<string, string>>({});

  const filteredRequests = useMemo(() => {
    return requests
      .filter((r) => (statusFilter === "All" ? true : r.status === statusFilter))
      .filter((r) => (resourceFilter === "All" ? true : r.resourceType === resourceFilter))
      .filter((r) => {
        if (beneficiaryTypeFilter === "All") return true;
        const ben = beneficiaries.find((b) => b._id === r.beneficiaryId);
        return ben?.beneficiaryType === beneficiaryTypeFilter;
      })
      .filter((r) =>
        campaignFilter === "All"
          ? true
          : campaignFilter === "None"
          ? !r.campaignId
          : r.campaignId === campaignFilter
      )
      .filter((r) => (dateFrom ? r.requestDate.slice(0, 10) >= dateFrom : true))
      .sort((a, b) => Number(Boolean(b.isPriority)) - Number(Boolean(a.isPriority)));
  }, [requests, beneficiaries, statusFilter, resourceFilter, beneficiaryTypeFilter, campaignFilter, dateFrom]);

  // Spatial clustering when zoomed out (zoom <= 10)
  const clusters = useMemo(() => {
    if (zoomLevel > 10) return null;
    const gridDeg = 0.08;
    const buckets: Record<string, HelpRequest[]> = {};
    filteredRequests.forEach((req) => {
      const key = `${Math.round(req.latitude / gridDeg)}_${Math.round(
        req.longitude / gridDeg
      )}`;
      if (!buckets[key]) buckets[key] = [];
      buckets[key].push(req);
    });
    return Object.entries(buckets).map(([key, items]) => {
      const avgLat = items.reduce((s, i) => s + i.latitude, 0) / items.length;
      const avgLng = items.reduce((s, i) => s + i.longitude, 0) / items.length;
      return { key, items, lat: avgLat, lng: avgLng };
    });
  }, [filteredRequests, zoomLevel]);

  const handleQuickAssignVolunteer = async (req: HelpRequest, volunteerId: string) => {
    if (!volunteerId) return;
    const existingDist = distributions.find((d) => d.requestId === req._id);
    if (existingDist) {
      assignVolunteerToDistribution(existingDist._id, volunteerId);
    } else {
      const matchingInv =
        inventory.find(
          (i) => i.resourceType === req.resourceType && i.availableQuantity >= req.quantity
        ) ||
        inventory.find((i) => i.availableQuantity >= req.quantity);
      if (matchingInv) {
        await allocateToRequest({
          requestId: req._id,
          inventoryItemId: matchingInv._id,
          quantity: req.quantity,
          volunteerId,
        });
      } else {
        navigate(`/admin/allocate?requestId=${req._id}`);
      }
    }
  };

  return (
    <DashboardLayout
      title="Live Operations Map"
      subtitle="Monitor requests by beneficiary type, unvisited villages, institutions, field surveys, depots, and volunteers."
    >
      {/* Filters & Layer Toggles */}
      <div className="bg-white rounded-xl border border-[#E5DEC9] p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            aria-label="Filter by beneficiary type"
            value={beneficiaryTypeFilter}
            onChange={(e) => setBeneficiaryTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#D8D0BC] text-sm bg-white"
          >
            <option value="All">All Beneficiary Types</option>
            {BENEFICIARY_TYPES.map((bt) => (
              <option key={bt} value={bt}>
                {bt}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by request status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#D8D0BC] text-sm bg-white"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending (Amber)</option>
            <option value="Approved">Approved (Blue)</option>
            <option value="Delivered">Delivered (Green)</option>
            <option value="Rejected">Rejected (Red)</option>
          </select>

          <select
            aria-label="Filter by resource type"
            value={resourceFilter}
            onChange={(e) => setResourceFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#D8D0BC] text-sm bg-white"
          >
            <option value="All">All Essentials</option>
            {RESOURCE_TYPES.map((rt) => (
              <option key={rt} value={rt}>
                {rt}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by campaign"
            value={campaignFilter}
            onChange={(e) => setCampaignFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#D8D0BC] text-sm bg-white"
          >
            <option value="All">All Campaigns</option>
            <option value="None">General (Non-Disaster)</option>
            {campaigns.map((c) => (
              <option key={c._id} value={c._id}>
                {c.title}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="From date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#D8D0BC] text-sm bg-white"
          />
        </div>

        <div className="pt-2 border-t border-[#EFE9D8] flex flex-wrap items-center gap-4 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 text-[#52606D]">
            <Layers className="w-4 h-4 text-[#2D5A4A]" aria-hidden="true" />
            Layers:
          </span>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showVillagesInstitutions}
              onChange={(e) => setShowVillagesInstitutions(e.target.checked)}
              className="accent-[#2D5A4A]"
            />
            <Trees className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
            <span>Villages & Institutions</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showFieldSurveys}
              onChange={(e) => setShowFieldSurveys(e.target.checked)}
              className="accent-[#0284C7]"
            />
            <ClipboardList className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
            <span>Field Surveys</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showCenters}
              onChange={(e) => setShowCenters(e.target.checked)}
              className="accent-[#2D5A4A]"
            />
            <Building2 className="w-3.5 h-3.5 text-[#1F2A33]" aria-hidden="true" />
            <span>Centers</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showVolunteers}
              onChange={(e) => setShowVolunteers(e.target.checked)}
              className="accent-[#2D5A4A]"
            />
            <Truck className="w-3.5 h-3.5 text-[#2D5A4A]" aria-hidden="true" />
            <span>Volunteers</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showCampaignZones}
              onChange={(e) => setShowCampaignZones(e.target.checked)}
              className="accent-[#B5483A]"
            />
            <Flame className="w-3.5 h-3.5 text-[#B5483A]" aria-hidden="true" />
            <span>Disaster Zones</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showHeatmap}
              onChange={(e) => setShowHeatmap(e.target.checked)}
              className="accent-[#D98324]"
            />
            <span>Heatmap</span>
          </label>
          <span className="ml-auto text-[#52606D]">
            Zoom: <span className="font-mono">{zoomLevel}</span>
          </span>
        </div>

        <div className="pt-2 border-t border-[#EFE9D8] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#52606D]">
          <span className="font-semibold text-[#1F2A33]">Legend:</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-[#15803D] text-white text-[9px] font-bold inline-flex items-center justify-center">G</span>
            Visited Village
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-[#64748B] text-white text-[9px] font-bold inline-flex items-center justify-center">G</span>
            Unvisited Village
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-[#4338CA] text-white text-[9px] font-bold inline-flex items-center justify-center">I</span>
            Care Home / Shelter
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rotate-45 bg-[#0284C7] inline-block" />
            Field Survey
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-[#1F2A33] text-[#F6C88B] text-[9px] font-bold inline-flex items-center justify-center">H</span>
            Collection Center
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-[#2D5A4A] text-white text-[9px] font-bold inline-flex items-center justify-center">V</span>
            Volunteer
          </span>
        </div>
      </div>

      {/* Map + Synced Side List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 rounded-2xl overflow-hidden border border-[#D8D0BC] h-[540px] bg-white">
          <MapContainer
            center={[15.96, 74.54]}
            zoom={10}
            className="w-full h-full"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapViewportController focusTarget={focusTarget} onZoomChange={setZoomLevel} />

            {/* Disaster Campaign Affected Circles */}
            {showCampaignZones &&
              campaigns
                .filter((c) => c.status === "Active")
                .map((camp) => (
                  <Circle
                    key={camp._id}
                    center={[camp.latitude, camp.longitude]}
                    radius={camp.radiusKm * 1000}
                    pathOptions={{
                      color: "#B5483A",
                      fillColor: "#B5483A",
                      fillOpacity: 0.12,
                      weight: 2,
                    }}
                  >
                    <Popup>
                      <div className="text-xs space-y-1">
                        <p className="font-bold text-[#8E2F23]">{camp.title}</p>
                        <p>{camp.area}</p>
                        <p>Radius: {camp.radiusKm} km</p>
                      </div>
                    </Popup>
                  </Circle>
                ))}

            {/* Density Heatmap Toggle Layer */}
            {showHeatmap &&
              filteredRequests.map((req) => (
                <React.Fragment key={`heat-${req._id}`}>
                  <CircleMarker
                    center={[req.latitude, req.longitude]}
                    radius={28}
                    pathOptions={{
                      stroke: false,
                      fillColor: req.isPriority ? "#B5483A" : "#D98324",
                      fillOpacity: 0.16,
                    }}
                  />
                  <CircleMarker
                    center={[req.latitude, req.longitude]}
                    radius={14}
                    pathOptions={{
                      stroke: false,
                      fillColor: req.isPriority ? "#B5483A" : "#D98324",
                      fillOpacity: 0.28,
                    }}
                  />
                </React.Fragment>
              ))}

            {/* Villages & Care Institutions */}
            {showVillagesInstitutions && (
              <>
                {(beneficiaryTypeFilter === "All" ||
                  beneficiaryTypeFilter === "Village / Rural Community") &&
                  villages.map((v) => {
                    const unvisited = !v.lastVisitDate;
                    return (
                      <Marker
                        key={`vil-${v._id}`}
                        position={[v.latitude, v.longitude]}
                        icon={createVillageOrInstIcon(unvisited, false)}
                      >
                        <Popup>
                          <div className="text-xs space-y-1.5 min-w-[200px]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#1F2A33]">{v.name}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  unvisited
                                    ? "bg-[#FCE8E6] text-[#8E2F23]"
                                    : "bg-[#DCFCE7] text-[#166534]"
                                }`}
                              >
                                {unvisited ? "Never Visited" : "Visited"}
                              </span>
                            </div>
                            <p className="text-[#52606D]">
                              {v.taluk}, {v.district}
                            </p>
                            <p className="text-[#1F2A33]">
                              Population: <strong>{v.population}</strong> · Households:{" "}
                              <strong>{v.households}</strong>
                            </p>
                            <p className="text-[11px] text-[#52606D]">
                              Last visit: {v.lastVisitDate ? formatDate(v.lastVisitDate) : "Never"} ·
                              Last delivery:{" "}
                              {v.lastDeliveryDate ? formatDate(v.lastDeliveryDate) : "None"}
                            </p>
                            <p className="text-[11px] text-[#52606D]">
                              Contact: {v.contactPerson} ({v.phone})
                            </p>
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              <button
                                type="button"
                                onClick={() => navigate("/admin/villages")}
                                className="px-2 py-1 rounded bg-[#2D5A4A] text-white font-semibold"
                              >
                                Village Directory
                              </button>
                              <button
                                type="button"
                                onClick={() => navigate("/admin/assign-visits")}
                                className="px-2 py-1 rounded bg-[#D98324] text-white font-semibold"
                              >
                                Assign Visit
                              </button>
                            </div>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}

                {beneficiaries
                  .filter(
                    (b) =>
                      ["Old-Age Home", "Orphanage", "Ashram / Shelter"].includes(
                        b.beneficiaryType
                      ) &&
                      (beneficiaryTypeFilter === "All" ||
                        b.beneficiaryType === beneficiaryTypeFilter) &&
                      typeof b.latitude === "number" &&
                      typeof b.longitude === "number"
                  )
                  .map((inst) => (
                    <Marker
                      key={`inst-${inst._id}`}
                      position={[inst.latitude as number, inst.longitude as number]}
                      icon={createVillageOrInstIcon(false, true)}
                    >
                      <Popup>
                        <div className="text-xs space-y-1.5 min-w-[200px]">
                          <p className="font-bold text-[#1F2A33]">{inst.beneficiaryName}</p>
                          <p className="text-[#4338CA] font-semibold">{inst.beneficiaryType}</p>
                          <p className="text-[#52606D]">{inst.address}</p>
                          {inst.numberOfPeople ? (
                            <p className="text-[#1F2A33]">
                              Residents / People: <strong>{inst.numberOfPeople}</strong>
                            </p>
                          ) : null}
                          <p className="text-[11px] text-[#52606D]">
                            Contact: {inst.contactPerson || inst.beneficiaryName} (
                            {inst.contactNumber})
                          </p>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => navigate(`/admin/beneficiaries/${inst._id}`)}
                              className="px-2 py-1 rounded bg-[#2D5A4A] text-white font-semibold"
                            >
                              View Profile
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate("/admin/assign-visits")}
                              className="px-2 py-1 rounded bg-[#D98324] text-white font-semibold"
                            >
                              Schedule Visit
                            </button>
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
              </>
            )}

            {/* Field Surveys */}
            {showFieldSurveys &&
              fieldSurveys
                .filter((s) =>
                  beneficiaryTypeFilter === "All"
                    ? true
                    : s.beneficiaryType === beneficiaryTypeFilter
                )
                .map((s) => (
                  <Marker
                    key={`srv-${s._id}`}
                    position={[s.latitude, s.longitude]}
                    icon={createSurveyIcon(s.status)}
                  >
                    <Popup>
                      <div className="text-xs space-y-1.5 min-w-[210px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-[#0284C7]">{s._id}</span>
                          <span className="px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1] text-[10px] font-bold">
                            {s.status}
                          </span>
                        </div>
                        <p className="font-bold text-[#1F2A33]">{s.beneficiaryName}</p>
                        <p className="text-[#52606D]">
                          {s.beneficiaryType} · {s.villageName}
                        </p>
                        <p className="text-[#1F2A33]">
                          People affected: <strong>{s.peopleAffected}</strong> · Urgency:{" "}
                          <strong>{s.urgency}</strong>
                        </p>
                        <p className="text-[11px] text-[#52606D]">
                          Items:{" "}
                          {s.itemsNeeded.map((it) => `${it.itemName} (${it.quantity})`).join(", ")}
                        </p>
                        <button
                          type="button"
                          onClick={() => navigate("/admin/field-surveys")}
                          className="mt-1 px-2.5 py-1 rounded bg-[#0284C7] text-white font-semibold"
                        >
                          Review Survey
                        </button>
                      </div>
                    </Popup>
                  </Marker>
                ))}

            {/* Collection Centers */}
            {showCenters &&
              collectionCenters.map((center) => {
                const centerStock = inventory.filter((i) => i.collectionCenterId === center._id);
                const totalUnits = centerStock.reduce((s, i) => s + i.availableQuantity, 0);
                return (
                  <Marker
                    key={center._id}
                    position={[center.latitude, center.longitude]}
                    icon={CENTER_ICON}
                  >
                    <Popup>
                      <div className="text-xs space-y-1.5 min-w-[180px]">
                        <p className="font-bold text-[#1F2A33]">{center.name}</p>
                        <p className="text-[#52606D]">{center.address}</p>
                        <p className="font-semibold text-[#2D5A4A]">
                          {centerStock.length} SKU items · {totalUnits} total units available
                        </p>
                        <p className="text-[11px] text-[#52606D]">
                          Contact: {center.contactPerson} ({center.phone})
                        </p>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}

            {/* Volunteer Markers */}
            {showVolunteers &&
              volunteers.map((vol) => {
                const u = users.find((usr) => usr._id === vol.userId);
                if (!u) return null;
                const activeCount = distributions.filter(
                  (d) => d.volunteerId === vol._id && d.deliveryStatus !== "Delivered"
                ).length;
                const busy = activeCount > 0;
                return (
                  <Marker
                    key={vol._id}
                    position={[u.latitude, u.longitude]}
                    icon={createVolunteerIcon(busy)}
                  >
                    <Popup>
                      <div className="text-xs space-y-1">
                        <p className="font-bold">{u.name} (Volunteer)</p>
                        <p>Status: {busy ? `Busy (${activeCount} active task)` : "Available"}</p>
                        <p>Skills: {vol.skills}</p>
                        <p>{u.phone}</p>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}

            {/* Clustered or Individual Request Markers */}
            {clusters
              ? clusters.map((cluster) =>
                  cluster.items.length > 1 ? (
                    <Marker
                      key={cluster.key}
                      position={[cluster.lat, cluster.lng]}
                      icon={createClusterIcon(cluster.items.length)}
                      eventHandlers={{
                        click: () =>
                          setFocusTarget({
                            lat: cluster.lat,
                            lng: cluster.lng,
                            zoom: 13,
                          }),
                      }}
                    >
                      <Popup>
                        <div className="text-xs space-y-1">
                          <p className="font-bold">{cluster.items.length} Requests in this zone</p>
                          <p>Click cluster or zoom in to inspect individual pins.</p>
                        </div>
                      </Popup>
                    </Marker>
                  ) : (
                    cluster.items.map((req) => {
                      const ben = beneficiaries.find((b) => b._id === req.beneficiaryId);
                      return (
                        <Marker
                          key={req._id}
                          position={[req.latitude, req.longitude]}
                          icon={createRequestMarkerIcon(req.status, req.isPriority)}
                        >
                          <Popup>
                            <RequestPopupContent
                              req={req}
                              benName={ben?.beneficiaryName || "Beneficiary"}
                              volunteers={volunteers}
                              users={users}
                              quickVol={quickVolunteerMap[req._id] || ""}
                              onSelectQuickVol={(vId) =>
                                setQuickVolunteerMap((prev) => ({ ...prev, [req._id]: vId }))
                              }
                              onApprove={() => approveRequest(req._id)}
                              onAllocate={() => navigate(`/admin/allocate?requestId=${req._id}`)}
                              onAssign={(vId) => handleQuickAssignVolunteer(req, vId)}
                            />
                          </Popup>
                        </Marker>
                      );
                    })
                  )
                )
              : filteredRequests.map((req) => {
                  const ben = beneficiaries.find((b) => b._id === req.beneficiaryId);
                  return (
                    <Marker
                      key={req._id}
                      position={[req.latitude, req.longitude]}
                      icon={createRequestMarkerIcon(req.status, req.isPriority)}
                    >
                      <Popup>
                        <RequestPopupContent
                          req={req}
                          benName={ben?.beneficiaryName || "Beneficiary"}
                          volunteers={volunteers}
                          users={users}
                          quickVol={quickVolunteerMap[req._id] || ""}
                          onSelectQuickVol={(vId) =>
                            setQuickVolunteerMap((prev) => ({ ...prev, [req._id]: vId }))
                          }
                          onApprove={() => approveRequest(req._id)}
                          onAllocate={() => navigate(`/admin/allocate?requestId=${req._id}`)}
                          onAssign={(vId) => handleQuickAssignVolunteer(req, vId)}
                        />
                      </Popup>
                    </Marker>
                  );
                })}
          </MapContainer>
        </div>

        {/* Synced Side List */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E5DEC9] flex flex-col h-[540px] overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#EFE9D8] bg-[#FBF7F0]">
            <h2 className="text-base font-bold text-[#1F2A33]">
              Filtered Requests ({filteredRequests.length})
            </h2>
            <p className="text-xs text-[#52606D]">Click any item to zoom to its map location</p>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#EFE9D8]">
            {filteredRequests.map((req) => {
              const ben = beneficiaries.find((b) => b._id === req.beneficiaryId);
              const nearestCenter = collectionCenters
                .map((c) => ({
                  name: c.name,
                  km: calculateDistanceKm(req.latitude, req.longitude, c.latitude, c.longitude),
                }))
                .sort((a, b) => a.km - b.km)[0];

              return (
                <button
                  key={req._id}
                  type="button"
                  onClick={() => {
                    setSelectedRequestId(req._id);
                    setFocusTarget({ lat: req.latitude, lng: req.longitude, zoom: 14 });
                  }}
                  className={`w-full text-left p-4 hover:bg-[#FBF7F0] transition-colors space-y-1.5 ${
                    selectedRequestId === req._id ? "bg-[#E8F0EC]/70" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#2D5A4A]">{req._id}</span>
                    <div className="flex items-center gap-1.5">
                      {req.isPriority && <StatusBadge status="Priority" />}
                      <StatusBadge status={req.status} />
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-[#1F2A33]">
                    {ben?.beneficiaryName} · {req.resourceType} ({req.quantity})
                  </p>
                  <p className="text-xs text-[#52606D] truncate">{req.location}</p>
                  <p className="text-[11px] text-[#52606D]">
                    {formatDate(req.requestDate)}
                    {nearestCenter
                      ? ` · Nearest depot: ${nearestCenter.km} km`
                      : ""}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

interface RequestPopupContentProps {
  req: HelpRequest;
  benName: string;
  volunteers: { _id: string; userId: string }[];
  users: { _id: string; name: string }[];
  quickVol: string;
  onSelectQuickVol: (volId: string) => void;
  onApprove: () => void;
  onAllocate: () => void;
  onAssign: (volId: string) => void;
}

const RequestPopupContent: React.FC<RequestPopupContentProps> = ({
  req,
  benName,
  volunteers,
  users,
  quickVol,
  onSelectQuickVol,
  onApprove,
  onAllocate,
  onAssign,
}) => {
  return (
    <div className="text-xs space-y-2 min-w-[210px]">
      <div>
        <p className="font-mono font-bold text-[#2D5A4A]">{req._id}</p>
        <p className="font-bold text-sm text-[#1F2A33]">{benName}</p>
        <p className="text-[#52606D]">
          {req.resourceType} · {req.quantity} units · <strong>{req.status}</strong>
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 pt-1">
        {req.status === "Pending" && (
          <button
            type="button"
            onClick={onApprove}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#2D5A4A] text-white font-semibold"
          >
            <Check className="w-3 h-3" aria-hidden="true" />
            Approve
          </button>
        )}
        {req.status !== "Rejected" && req.status !== "Delivered" && (
          <button
            type="button"
            onClick={onAllocate}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#D98324] text-white font-semibold"
          >
            <Share2 className="w-3 h-3" aria-hidden="true" />
            Allocate
          </button>
        )}
      </div>

      {req.status !== "Rejected" && req.status !== "Delivered" && (
        <div className="pt-1 border-t border-stone-200 flex gap-1">
          <select
            aria-label="Select volunteer"
            value={quickVol}
            onChange={(e) => onSelectQuickVol(e.target.value)}
            className="flex-1 px-1.5 py-1 rounded border border-stone-300 text-[11px] bg-white"
          >
            <option value="">Assign volunteer...</option>
            {volunteers.map((v) => {
              const u = users.find((usr) => usr._id === v.userId);
              return (
                <option key={v._id} value={v._id}>
                  {u?.name || v._id}
                </option>
              );
            })}
          </select>
          <button
            type="button"
            onClick={() => onAssign(quickVol)}
            disabled={!quickVol}
            className="px-2 py-1 rounded bg-stone-800 text-white font-semibold disabled:opacity-40"
          >
            Go
          </button>
        </div>
      )}
    </div>
  );
};
