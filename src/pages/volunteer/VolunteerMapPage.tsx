import React, { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import {
  MapPin,
  Phone,
  PackageCheck,
  Truck,
  ExternalLink,
  Building2,
  Navigation,
  ClipboardList,
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { calculateDistanceKm, buildGoogleMapsDirectionsUrl } from "../../utils/geo";

const VOLUNTEER_PIN = L.divIcon({
  className: "sevasetu-vol-pin",
  html: `<div style="width:24px;height:24px;border-radius:9999px;background:#2D5A4A;border:3px solid #FFFFFF;color:#FFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;box-shadow:0 3px 8px rgba(0,0,0,0.35);">V</div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const PICKUP_PIN = L.divIcon({
  className: "sevasetu-pickup-pin",
  html: `<div style="width:28px;height:28px;border-radius:8px;background:#D98324;border:2px solid #FFFFFF;color:#FFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;box-shadow:0 3px 8px rgba(0,0,0,0.3);">P</div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

const DELIVERY_PIN = L.divIcon({
  className: "sevasetu-delivery-pin",
  html: `<div style="width:26px;height:26px;border-radius:9999px;background:#B5483A;border:3px solid #FFFFFF;color:#FFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;box-shadow:0 3px 8px rgba(0,0,0,0.35);">D</div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

const FitRouteController: React.FC<{
  pickupLat: number;
  pickupLng: number;
  destLat: number;
  destLng: number;
}> = ({ pickupLat, pickupLng, destLat, destLng }) => {
  const map = useMap();
  useEffect(() => {
    const bounds = L.latLngBounds([
      [pickupLat, pickupLng],
      [destLat, destLng],
    ]);
    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13, animate: true });
  }, [pickupLat, pickupLng, destLat, destLng, map]);
  return null;
};

export const VolunteerMapPage: React.FC = () => {
  const {
    currentUser,
    currentVolunteer,
    distributions,
    requests,
    beneficiaries,
    collectionCenters,
    advanceDistributionStatus,
  } = usePortal();

  const [showCompleted, setShowCompleted] = useState(false);

  const volLat = currentUser?.latitude || 15.8497;
  const volLng = currentUser?.longitude || 74.4977;

  const enrichedTasks = useMemo(() => {
    return distributions
      .filter((d) => d.volunteerId === currentVolunteer?._id)
      .filter((d) => (showCompleted ? true : d.deliveryStatus !== "Delivered"))
      .map((task) => {
        const req = requests.find((r) => r._id === task.requestId) || null;
        const ben = req ? beneficiaries.find((b) => b._id === req.beneficiaryId) || null : null;
        const pickupCenter =
          collectionCenters.find((c) => c._id === task.collectionCenterId) ||
          collectionCenters[0] ||
          null;
        const destLat = req?.latitude ?? 15.8497;
        const destLng = req?.longitude ?? 74.4977;
        const pickupLat = pickupCenter?.latitude ?? 15.8497;
        const pickupLng = pickupCenter?.longitude ?? 74.4977;
        const distanceFromVolunteerKm = calculateDistanceKm(volLat, volLng, destLat, destLng);
        const routeDistanceKm = calculateDistanceKm(pickupLat, pickupLng, destLat, destLng);

        return {
          task,
          req,
          ben,
          pickupCenter,
          destLat,
          destLng,
          pickupLat,
          pickupLng,
          distanceFromVolunteerKm,
          routeDistanceKm,
        };
      })
      .sort((a, b) => a.distanceFromVolunteerKm - b.distanceFromVolunteerKm);
  }, [
    distributions,
    currentVolunteer,
    showCompleted,
    requests,
    beneficiaries,
    collectionCenters,
    volLat,
    volLng,
  ]);

  const [selectedTaskId, setSelectedTaskId] = useState<string>("");

  const activeSelection =
    enrichedTasks.find((t) => t.task._id === selectedTaskId) || enrichedTasks[0] || null;

  return (
    <DashboardLayout
      title="Volunteer Route Map"
      subtitle="Tasks are ordered nearest-first from your location. Tap any task to inspect the pickup-to-delivery route."
    >
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-[#E5DEC9] p-4">
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#52606D]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#2D5A4A] inline-block" /> Your Location
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#D98324] inline-block" /> Pickup Depot (P)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#B5483A] inline-block" /> Beneficiary Drop-off (D)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F2A33] cursor-pointer">
            <input
              type="checkbox"
              checked={showCompleted}
              onChange={(e) => setShowCompleted(e.target.checked)}
              className="w-4 h-4 accent-[#2D5A4A]"
            />
            <span>Include Delivered Tasks</span>
          </label>
          <Link
            to="/volunteer/tasks"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#D8D0BC] text-xs font-semibold text-[#1F2A33] hover:bg-[#FBF7F0]"
          >
            <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Card View</span>
          </Link>
        </div>
      </div>

      {enrichedTasks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-10 text-center space-y-3">
          <Navigation className="w-10 h-10 text-[#2D5A4A] mx-auto" aria-hidden="true" />
          <p className="text-lg font-semibold text-[#1F2A33]">No active delivery routes assigned</p>
          <p className="text-sm text-[#52606D]">
            Toggle &ldquo;Include Delivered Tasks&rdquo; above or check back when an administrator assigns a new delivery.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Route Map */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white rounded-2xl border border-[#E5DEC9] overflow-hidden">
              <div className="h-[460px] w-full">
                <MapContainer
                  center={[activeSelection?.destLat ?? volLat, activeSelection?.destLng ?? volLng]}
                  zoom={11}
                  scrollWheelZoom={true}
                  className="w-full h-full"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  {activeSelection && (
                    <FitRouteController
                      pickupLat={activeSelection.pickupLat}
                      pickupLng={activeSelection.pickupLng}
                      destLat={activeSelection.destLat}
                      destLng={activeSelection.destLng}
                    />
                  )}

                  <Marker position={[volLat, volLng]} icon={VOLUNTEER_PIN}>
                    <Popup>
                      <div className="text-xs space-y-1">
                        <p className="font-bold">{currentUser?.name || "Your Location"}</p>
                        <p>{currentUser?.location || "Volunteer Base"}</p>
                      </div>
                    </Popup>
                  </Marker>

                  {enrichedTasks.map((item) => {
                    const isSelected = activeSelection?.task._id === item.task._id;
                    return (
                      <React.Fragment key={item.task._id}>
                        <Polyline
                          positions={[
                            [item.pickupLat, item.pickupLng],
                            [item.destLat, item.destLng],
                          ]}
                          pathOptions={{
                            color: isSelected ? "#2D5A4A" : "#94A3B8",
                            weight: isSelected ? 4 : 2,
                            dashArray: isSelected ? undefined : "5 6",
                          }}
                        />

                        {item.pickupCenter && (
                          <Marker
                            position={[item.pickupLat, item.pickupLng]}
                            icon={PICKUP_PIN}
                            eventHandlers={{ click: () => setSelectedTaskId(item.task._id) }}
                          >
                            <Popup>
                              <div className="text-xs space-y-1">
                                <p className="font-bold text-[#D98324]">
                                  Pickup: {item.pickupCenter.name}
                                </p>
                                <p>{item.pickupCenter.address}</p>
                                <p className="font-semibold">
                                  {item.task.quantity} units of {item.task.resourceType}
                                </p>
                              </div>
                            </Popup>
                          </Marker>
                        )}

                        <Marker
                          position={[item.destLat, item.destLng]}
                          icon={DELIVERY_PIN}
                          eventHandlers={{ click: () => setSelectedTaskId(item.task._id) }}
                        >
                          <Popup>
                            <div className="text-xs space-y-1">
                              <p className="font-bold text-[#8E2F23]">
                                Deliver to: {item.ben?.beneficiaryName || item.task.requestId}
                              </p>
                              <p>{item.req?.location || item.ben?.address}</p>
                              <p className="font-mono font-semibold text-[#2D5A4A]">
                                Depot → Drop-off: {item.routeDistanceKm} km
                              </p>
                            </div>
                          </Popup>
                        </Marker>
                      </React.Fragment>
                    );
                  })}
                </MapContainer>
              </div>
            </div>

            {activeSelection && (
              <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#52606D]">
                      Selected Route · {activeSelection.task._id}
                    </p>
                    <h2 className="text-xl font-bold text-[#1F2A33] mt-0.5">
                      {activeSelection.ben?.beneficiaryName || activeSelection.task.requestId}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeSelection.req?.isPriority && <StatusBadge status="Priority" />}
                    <StatusBadge status={activeSelection.task.deliveryStatus} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#FBF7F0] p-4 rounded-xl border border-[#EFE9D8]">
                  <div className="space-y-1">
                    <p className="font-bold text-[#D98324] flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Pickup Point</span>
                    </p>
                    <p className="font-semibold text-[#1F2A33]">
                      {activeSelection.pickupCenter?.name || "Belagavi Central Depot"}
                    </p>
                    <p className="text-[#52606D]">
                      {activeSelection.pickupCenter?.address || "Club Road, Belagavi"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-[#B5483A] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Beneficiary Drop-off</span>
                    </p>
                    <p className="font-semibold text-[#1F2A33]">
                      {activeSelection.req?.location || activeSelection.ben?.address}
                    </p>
                    {activeSelection.ben?.contactNumber && (
                      <p className="font-mono text-[#52606D] flex items-center gap-1">
                        <Phone className="w-3 h-3" aria-hidden="true" />
                        <span>{activeSelection.ben.contactNumber}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-xs text-[#52606D] space-x-3">
                    <span className="font-mono font-bold text-[#2D5A4A] tabular-nums">
                      Route Distance: {activeSelection.routeDistanceKm} km
                    </span>
                    <span className="font-mono tabular-nums">
                      ({activeSelection.distanceFromVolunteerKm} km from you)
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={buildGoogleMapsDirectionsUrl(
                        activeSelection.destLat,
                        activeSelection.destLng,
                        activeSelection.pickupLat,
                        activeSelection.pickupLng
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#2D5A4A] text-[#2D5A4A] text-xs font-bold hover:bg-[#E8F0EC]"
                    >
                      <span>Open in Google Maps</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>

                    {activeSelection.task.deliveryStatus !== "Delivered" && (
                      <>
                        {activeSelection.task.deliveryStatus === "Allocated" && (
                          <button
                            type="button"
                            onClick={() =>
                              advanceDistributionStatus(activeSelection.task._id, "Collected")
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FDF3E4] border border-[#D98324] text-[#7A440B] text-xs font-bold hover:bg-[#FBE6C5]"
                          >
                            <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Mark Collected</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            advanceDistributionStatus(activeSelection.task._id, "Delivered")
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-xs font-bold hover:bg-[#214438]"
                        >
                          <PackageCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Mark Delivered</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Nearest-First Task Queue */}
          <div className="lg:col-span-5 space-y-3">
            <h2 className="text-base font-bold text-[#1F2A33]">
              Assigned Deliveries (Nearest First · {enrichedTasks.length})
            </h2>
            {enrichedTasks.map((item, idx) => {
              const isSelected = activeSelection?.task._id === item.task._id;
              return (
                <button
                  key={item.task._id}
                  type="button"
                  onClick={() => setSelectedTaskId(item.task._id)}
                  className={`w-full text-left bg-white rounded-2xl border p-4 space-y-2 transition-colors ${
                    isSelected
                      ? "border-[#2D5A4A] ring-2 ring-[#2D5A4A]/20"
                      : "border-[#E5DEC9] hover:border-[#2D5A4A]/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-[#52606D]">
                          #{idx + 1} · {item.task._id}
                        </span>
                        {item.req?.isPriority && <StatusBadge status="Priority" />}
                      </div>
                      <p className="text-base font-bold text-[#1F2A33] mt-0.5">
                        {item.ben?.beneficiaryName || item.task.requestId}
                      </p>
                    </div>
                    <StatusBadge status={item.task.deliveryStatus} />
                  </div>

                  <p className="text-xs text-[#1F2A33] font-medium">
                    {item.task.quantity} × {item.task.resourceType} · Pickup at{" "}
                    {item.pickupCenter?.name || "Central Depot"}
                  </p>

                  <div className="flex items-center justify-between text-xs text-[#52606D] pt-1">
                    <span className="truncate max-w-[210px]">
                      {item.req?.location || item.ben?.address}
                    </span>
                    <span className="font-mono font-semibold text-[#2D5A4A] tabular-nums shrink-0">
                      {item.routeDistanceKm} km route
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
