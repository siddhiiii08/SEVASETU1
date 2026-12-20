import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import L from "leaflet";
import {
  MapPin,
  Phone,
  PackageCheck,
  Truck,
  ExternalLink,
  Map as MapIcon,
  Building2,
  Camera,
  CheckCircle2,
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { Modal } from "../../components/Modal";
import { usePortal } from "../../context/PortalContext";
import { formatDate } from "../../utils/formatters";
import { calculateDistanceKm, buildGoogleMapsDirectionsUrl } from "../../utils/geo";

const PICKUP_PIN = L.divIcon({
  className: "sevasetu-modal-pickup",
  html: `<div style="width:26px;height:26px;border-radius:8px;background:#D98324;border:2px solid #FFFFFF;color:#FFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;">P</div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

const DEST_PIN = L.divIcon({
  className: "sevasetu-modal-dest",
  html: `<div style="width:24px;height:24px;border-radius:9999px;background:#2D5A4A;border:3px solid #FFFFFF;color:#FFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;">D</div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

interface MapModalRoute {
  title: string;
  pickupName: string;
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  destAddress: string;
  destLat: number;
  destLng: number;
  distanceKm: number;
}

export const MyTasksPage: React.FC = () => {
  const {
    currentUser,
    currentVolunteer,
    distributions,
    requests,
    beneficiaries,
    collectionCenters,
    advanceDistributionStatus,
    showToast,
  } = usePortal();

  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [mapModalRoute, setMapModalRoute] = useState<MapModalRoute | null>(null);

  // Delivery Follow-up Proof Modal State
  const [deliveringTaskId, setDeliveringTaskId] = useState<string | null>(null);
  const [deliveryPhoto, setDeliveryPhoto] = useState<string | null>(null);
  const [beneficiaryConfirmed, setBeneficiaryConfirmed] = useState(false);
  const [confirmationCode, setConfirmationCode] = useState("");

  const volLat = currentUser?.latitude || 15.8497;
  const volLng = currentUser?.longitude || 74.4977;

  const myTasks = useMemo(() => {
    return distributions
      .filter((d) => d.volunteerId === currentVolunteer?._id)
      .filter((d) => {
        if (filter === "active") return d.deliveryStatus !== "Delivered";
        if (filter === "completed") return d.deliveryStatus === "Delivered";
        return true;
      })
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
        const distanceFromMeKm = calculateDistanceKm(volLat, volLng, destLat, destLng);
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
          distanceFromMeKm,
          routeDistanceKm,
        };
      })
      .sort((a, b) => a.distanceFromMeKm - b.distanceFromMeKm);
  }, [
    distributions,
    currentVolunteer,
    filter,
    requests,
    beneficiaries,
    collectionCenters,
    volLat,
    volLng,
  ]);

  const openDeliveryModal = (taskId: string) => {
    setDeliveringTaskId(taskId);
    setDeliveryPhoto(null);
    setBeneficiaryConfirmed(false);
    setConfirmationCode("");
  };

  const handleDeliveryPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDeliveryPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliveringTaskId) return;
    if (!beneficiaryConfirmed) {
      showToast("error", "Confirmation required", "Tick the beneficiary confirmation checkbox.");
      return;
    }
    await advanceDistributionStatus(deliveringTaskId, "Delivered", {
      deliveryPhoto: deliveryPhoto || "/src/assets/images/hero_relief_distribution_1797145896583.jpg",
      beneficiaryConfirmed: true,
      confirmationCode: confirmationCode.trim() || undefined,
    });
    setDeliveringTaskId(null);
  };

  return (
    <DashboardLayout
      title="My Delivery Tasks"
      subtitle="Sorted nearest-first from your location. Collect allocated supplies, upload delivery photo proof, and confirm receipt."
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#E5DEC9] rounded-xl">
          {(
            [
              { key: "all", label: "All Tasks" },
              { key: "active", label: "Active" },
              { key: "completed", label: "Delivered" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                filter === tab.key
                  ? "bg-[#2D5A4A] text-white"
                  : "text-[#52606D] hover:text-[#1F2A33]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Link
          to="/volunteer/map"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438]"
        >
          <MapIcon className="w-4 h-4" aria-hidden="true" />
          <span>Open Full Route Map</span>
        </Link>
      </div>

      {myTasks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-10 text-center">
          <p className="text-lg font-semibold text-[#1F2A33]">No delivery tasks in this view</p>
          <p className="text-sm text-[#52606D] mt-1">
            When an administrator assigns a request to you, it will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {myTasks.map(
            ({
              task,
              req,
              ben,
              pickupCenter,
              destLat,
              destLng,
              pickupLat,
              pickupLng,
              distanceFromMeKm,
              routeDistanceKm,
            }) => {
              const isDelivered = task.deliveryStatus === "Delivered";
              const isCollected =
                task.deliveryStatus === "Collected" || task.deliveryStatus === "Out for Delivery";

              return (
                <div
                  key={task._id}
                  className="bg-white rounded-2xl border border-[#E5DEC9] p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono font-semibold text-[#52606D]">
                          Task {task._id} · Request {task.requestId}
                        </p>
                        <h2 className="text-xl font-bold text-[#1F2A33] mt-0.5">
                          {ben?.beneficiaryName || "Beneficiary"}
                        </h2>
                        <p className="text-xs font-medium text-[#52606D]">
                          {ben?.beneficiaryType || "Community"} ·{" "}
                          <span className="font-mono text-[#2D5A4A] font-semibold tabular-nums">
                            {distanceFromMeKm} km from you
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {req?.isPriority && <StatusBadge status="Priority" />}
                        {req?.urgency && req.urgency !== "Normal" && (
                          <StatusBadge status={req.urgency} />
                        )}
                        <StatusBadge status={task.deliveryStatus} />
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8] space-y-2 text-sm">
                      <p className="font-semibold text-[#1F2A33]">
                        Items: {task.resourceType} ·{" "}
                        <span className="tabular-nums">{task.quantity}</span> units
                      </p>
                      <p className="text-xs text-[#52606D]">
                        Assigned Date: {formatDate(task.distributionDate)} · Route:{" "}
                        <span className="font-mono font-semibold text-[#2D5A4A] tabular-nums">
                          {routeDistanceKm} km
                        </span>
                      </p>
                      <p className="text-[#1F2A33] flex items-start gap-2 pt-1 text-xs">
                        <Building2
                          className="w-4 h-4 text-[#D98324] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>
                          <strong className="font-semibold">Pickup:</strong>{" "}
                          {pickupCenter?.name || "Belagavi Central Depot"}
                        </span>
                      </p>
                      <p className="text-[#1F2A33] flex items-start gap-2 text-xs">
                        <MapPin
                          className="w-4 h-4 text-[#2D5A4A] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>
                          <strong className="font-semibold">Drop-off:</strong>{" "}
                          {req?.location || ben?.address || "Belagavi"}
                        </span>
                      </p>
                      {ben?.contactNumber && (
                        <p className="text-[#1F2A33] flex items-center gap-2 font-mono text-xs">
                          <Phone className="w-4 h-4 text-[#2D5A4A] shrink-0" aria-hidden="true" />
                          <span>{ben.contactNumber}</span>
                        </p>
                      )}
                    </div>

                    {isDelivered && (task.beneficiaryConfirmed || task.deliveryPhoto) && (
                      <div className="flex items-center gap-3 p-3 rounded-xl bg-[#E8F0EC] border border-[#2D5A4A]/25">
                        {task.deliveryPhoto && (
                          <img
                            src={task.deliveryPhoto}
                            alt="Delivery proof"
                            referrerPolicy="no-referrer"
                            className="w-14 h-12 rounded-lg object-cover border border-[#D8D0BC] shrink-0"
                          />
                        )}
                        <div className="text-xs text-[#214438]">
                          <p className="font-bold inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Receipt Confirmed by Beneficiary</span>
                          </p>
                          {task.confirmationCode && (
                            <p className="font-mono mt-0.5">Code: {task.confirmationCode}</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[#EFE9D8] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setMapModalRoute({
                            title: ben?.beneficiaryName || task.requestId,
                            pickupName: pickupCenter?.name || "SevaSetu Central Depot",
                            pickupAddress: pickupCenter?.address || "Club Road, Belagavi",
                            pickupLat,
                            pickupLng,
                            destAddress: req?.location || ben?.address || "Belagavi, Karnataka",
                            destLat,
                            destLng,
                            distanceKm: routeDistanceKm,
                          })
                        }
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2D5A4A] hover:underline"
                      >
                        <MapIcon className="w-4 h-4" aria-hidden="true" />
                        <span>Route Map</span>
                      </button>

                      <a
                        href={buildGoogleMapsDirectionsUrl(destLat, destLng, pickupLat, pickupLng)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#52606D] hover:text-[#2D5A4A] hover:underline"
                      >
                        <span>Google Maps</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>

                    {!isDelivered && (
                      <div className="flex flex-wrap items-center gap-2.5">
                        {!isCollected && (
                          <button
                            type="button"
                            onClick={() => advanceDistributionStatus(task._id, "Collected")}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FDF3E4] border border-[#D98324] text-[#7A440B] text-sm font-semibold hover:bg-[#FBE6C5] min-h-[44px]"
                          >
                            <Truck className="w-4 h-4" aria-hidden="true" />
                            <span>Mark as Collected</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openDeliveryModal(task._id)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] min-h-[44px]"
                        >
                          <PackageCheck className="w-4 h-4" aria-hidden="true" />
                          <span>Mark as Delivered</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            }
          )}
        </div>
      )}

      {/* Delivery Proof & Beneficiary Confirmation Modal */}
      <Modal
        isOpen={Boolean(deliveringTaskId)}
        onClose={() => setDeliveringTaskId(null)}
        title="Confirm Delivery & Follow-up"
        subtitle={`Task ${deliveringTaskId || ""}`}
      >
        <form onSubmit={handleConfirmDelivery} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-[#1F2A33]">
              Upload Delivery Photo (Recommended)
            </label>
            <label className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-[#2D5A4A] bg-[#FBF7F0] text-[#2D5A4A] text-sm font-semibold cursor-pointer hover:bg-[#E8F0EC] min-h-[46px]">
              <Camera className="w-4 h-4" />
              <span>{deliveryPhoto ? "Change Delivery Photo" : "Take / Upload Delivery Photo"}</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleDeliveryPhotoUpload}
                className="sr-only"
              />
            </label>
            {deliveryPhoto && (
              <img
                src={deliveryPhoto}
                alt="Uploaded delivery confirmation"
                className="w-40 h-28 object-cover rounded-xl border border-[#D8D0BC]"
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1F2A33]">
              OTP / Paper Receipt Code (Optional)
            </label>
            <input
              type="text"
              value={confirmationCode}
              onChange={(e) => setConfirmationCode(e.target.value)}
              placeholder="e.g., 4821 or Signed Slip #14"
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
            />
          </div>

          <label className="flex items-start gap-3 p-4 rounded-xl bg-[#E8F0EC] border border-[#2D5A4A]/30 cursor-pointer">
            <input
              type="checkbox"
              checked={beneficiaryConfirmed}
              onChange={(e) => setBeneficiaryConfirmed(e.target.checked)}
              className="w-5 h-5 mt-0.5 accent-[#2D5A4A]"
            />
            <span className="text-sm font-bold text-[#214438]">
              Beneficiary or institution caretaker confirmed receipt of all allocated supplies. *
            </span>
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setDeliveringTaskId(null)}
              className="px-5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-bold hover:bg-[#214438]"
            >
              Confirm Delivery
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(mapModalRoute)}
        onClose={() => setMapModalRoute(null)}
        title="Pickup to Delivery Route"
        subtitle={mapModalRoute?.title}
      >
        {mapModalRoute && (
          <div className="space-y-4">
            <div className="rounded-xl overflow-hidden border border-[#D8D0BC] h-72">
              <MapContainer
                bounds={[
                  [mapModalRoute.pickupLat, mapModalRoute.pickupLng],
                  [mapModalRoute.destLat, mapModalRoute.destLng],
                ]}
                boundsOptions={{ padding: [40, 40] }}
                scrollWheelZoom={false}
                className="w-full h-full"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Polyline
                  positions={[
                    [mapModalRoute.pickupLat, mapModalRoute.pickupLng],
                    [mapModalRoute.destLat, mapModalRoute.destLng],
                  ]}
                  pathOptions={{ color: "#2D5A4A", weight: 4 }}
                />
                <Marker
                  position={[mapModalRoute.pickupLat, mapModalRoute.pickupLng]}
                  icon={PICKUP_PIN}
                >
                  <Popup>{mapModalRoute.pickupName}</Popup>
                </Marker>
                <Marker
                  position={[mapModalRoute.destLat, mapModalRoute.destLng]}
                  icon={DEST_PIN}
                >
                  <Popup>{mapModalRoute.destAddress}</Popup>
                </Marker>
              </MapContainer>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8] text-xs space-y-1">
              <p>
                <span className="font-semibold text-[#D98324]">Pickup:</span>{" "}
                {mapModalRoute.pickupName} ({mapModalRoute.pickupAddress})
              </p>
              <p>
                <span className="font-semibold text-[#2D5A4A]">Delivery:</span>{" "}
                {mapModalRoute.destAddress}
              </p>
              <p className="font-mono font-bold text-[#1F2A33] tabular-nums">
                Estimated Route Distance: {mapModalRoute.distanceKm} km
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <a
                href={buildGoogleMapsDirectionsUrl(
                  mapModalRoute.destLat,
                  mapModalRoute.destLng,
                  mapModalRoute.pickupLat,
                  mapModalRoute.pickupLng
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-[#2D5A4A] text-[#2D5A4A] text-sm font-semibold hover:bg-[#E8F0EC]"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => setMapModalRoute(null)}
                className="px-5 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold"
              >
                Close Route Preview
              </button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};
