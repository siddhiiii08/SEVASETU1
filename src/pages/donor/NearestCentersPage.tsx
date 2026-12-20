import React, { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import {
  Navigation,
  Phone,
  Clock,
  Building2,
  ExternalLink,
  Truck,
  Package,
  Loader2,
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { usePortal } from "../../context/PortalContext";
import { calculateDistanceKm, buildGoogleMapsDirectionsUrl } from "../../utils/geo";

const USER_PIN = L.divIcon({
  className: "sevasetu-donor-pin",
  html: `<div style="width:24px;height:24px;border-radius:9999px;background:#D98324;border:3px solid #FFFFFF;box-shadow:0 3px 8px rgba(0,0,0,0.35);"></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const CENTER_PIN = L.divIcon({
  className: "sevasetu-center-pin",
  html: `<div style="width:30px;height:30px;border-radius:10px;background:#2D5A4A;border:2px solid #FFFFFF;color:#FFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;box-shadow:0 3px 8px rgba(0,0,0,0.3);">C</div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

const MapFocusController: React.FC<{ lat: number; lng: number }> = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], 11, { animate: true });
  }, [lat, lng, map]);
  return null;
};

export const NearestCentersPage: React.FC = () => {
  const { currentUser, collectionCenters, inventory, showToast } = usePortal();

  const [userLat, setUserLat] = useState<number>(currentUser?.latitude || 15.8497);
  const [userLng, setUserLng] = useState<number>(currentUser?.longitude || 74.4977);
  const [selectedCenterId, setSelectedCenterId] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const rankedCenters = useMemo(() => {
    return collectionCenters
      .map((center) => {
        const itemsAtCenter = inventory.filter((i) => i.collectionCenterId === center._id);
        const totalUnits = itemsAtCenter.reduce((sum, i) => sum + i.availableQuantity, 0);
        const distanceKm = calculateDistanceKm(userLat, userLng, center.latitude, center.longitude);
        return {
          center,
          distanceKm,
          itemCount: itemsAtCenter.length,
          totalUnits,
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [collectionCenters, inventory, userLat, userLng]);

  const selectedCenter =
    rankedCenters.find((r) => r.center._id === selectedCenterId) || rankedCenters[0] || null;

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      showToast("error", "Geolocation unsupported", "Your browser does not support GPS lookup.");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLat(Number(pos.coords.latitude.toFixed(4)));
        setUserLng(Number(pos.coords.longitude.toFixed(4)));
        setGpsLoading(false);
        showToast("success", "Updated your location", "Collection centers re-sorted nearest first.");
      },
      () => {
        setGpsLoading(false);
        showToast("error", "GPS unavailable", "Showing distances from your saved profile address.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <DashboardLayout
      title="Find Nearest Collection Center"
      subtitle="Drop off supplies directly at a relief depot or schedule a volunteer pickup from your home."
    >
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-[#E5DEC9] p-4">
        <div className="text-sm text-[#52606D]">
          Showing distances from{" "}
          <span className="font-mono font-semibold text-[#1F2A33] tabular-nums">
            {userLat}° N, {userLng}° E
          </span>{" "}
          ({currentUser?.location || "Belagavi"})
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleUseGps}
            disabled={gpsLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E8F0EC] border border-[#2D5A4A]/30 text-[#214438] text-sm font-semibold hover:bg-[#D7E6DF] min-h-[44px]"
          >
            {gpsLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Navigation className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Use My Current Location</span>
          </button>
          <Link
            to="/donor/donate?mode=pickup"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D98324] text-white text-sm font-semibold hover:bg-[#B86D1B] min-h-[44px]"
          >
            <Truck className="w-4 h-4" aria-hidden="true" />
            <span>Request Home Pickup</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Map */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5DEC9] overflow-hidden">
          <div className="h-[460px] w-full">
            <MapContainer
              center={[userLat, userLng]}
              zoom={10}
              scrollWheelZoom={true}
              className="w-full h-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapFocusController
                lat={selectedCenter?.center.latitude ?? userLat}
                lng={selectedCenter?.center.longitude ?? userLng}
              />

              <Marker position={[userLat, userLng]} icon={USER_PIN}>
                <Popup>
                  <div className="text-xs space-y-1">
                    <p className="font-bold">Your Location</p>
                    <p>{currentUser?.address || "Belagavi Region"}</p>
                  </div>
                </Popup>
              </Marker>

              {selectedCenter && (
                <Polyline
                  positions={[
                    [userLat, userLng],
                    [selectedCenter.center.latitude, selectedCenter.center.longitude],
                  ]}
                  pathOptions={{ color: "#2D5A4A", weight: 3, dashArray: "6 6" }}
                />
              )}

              {rankedCenters.map(({ center, distanceKm, totalUnits }) => (
                <Marker
                  key={center._id}
                  position={[center.latitude, center.longitude]}
                  icon={CENTER_PIN}
                  eventHandlers={{
                    click: () => setSelectedCenterId(center._id),
                  }}
                >
                  <Popup>
                    <div className="text-xs space-y-1.5 min-w-[180px]">
                      <p className="font-bold text-[#1F2A33]">{center.name}</p>
                      <p className="text-[#52606D]">{center.address}</p>
                      <p className="font-semibold text-[#2D5A4A] tabular-nums">
                        {distanceKm} km away · {totalUnits} units in stock
                      </p>
                      <a
                        href={buildGoogleMapsDirectionsUrl(
                          center.latitude,
                          center.longitude,
                          userLat,
                          userLng
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#2D5A4A] font-semibold underline"
                      >
                        Get directions
                      </a>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
          <div className="px-4 py-2.5 bg-[#FBF7F0] border-t border-[#EFE9D8] flex flex-wrap items-center gap-4 text-xs text-[#52606D]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#D98324] inline-block" /> Your Location
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#2D5A4A] inline-block" /> Collection Center
            </span>
          </div>
        </div>

        {/* Ranked Centers List */}
        <div className="lg:col-span-5 space-y-4">
          {rankedCenters.map(({ center, distanceKm, itemCount, totalUnits }, idx) => {
            const isSelected = selectedCenter?.center._id === center._id;
            return (
              <div
                key={center._id}
                onClick={() => setSelectedCenterId(center._id)}
                className={`bg-white rounded-2xl border p-5 space-y-3 cursor-pointer transition-colors ${
                  isSelected
                    ? "border-[#2D5A4A] ring-2 ring-[#2D5A4A]/20"
                    : "border-[#E5DEC9] hover:border-[#2D5A4A]/50"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      {idx === 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-[#E8F0EC] text-[#214438] text-[11px] font-bold">
                          Nearest
                        </span>
                      )}
                      <h2 className="text-base font-bold text-[#1F2A33] flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-[#2D5A4A]" aria-hidden="true" />
                        <span>{center.name}</span>
                      </h2>
                    </div>
                    <p className="text-xs text-[#52606D] mt-1">{center.address}</p>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#2D5A4A] tabular-nums shrink-0">
                    {distanceKm} km
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-[#52606D] bg-[#FBF7F0] rounded-xl p-3 border border-[#EFE9D8]">
                  <p className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#2D5A4A] shrink-0" aria-hidden="true" />
                    <span>{center.openingHours}</span>
                  </p>
                  <p className="flex items-center gap-1.5 font-mono">
                    <Phone className="w-3.5 h-3.5 text-[#2D5A4A] shrink-0" aria-hidden="true" />
                    <span>{center.phone}</span>
                  </p>
                  <p className="col-span-2 flex items-center gap-1.5 text-[#1F2A33]">
                    <Package className="w-3.5 h-3.5 text-[#D98324] shrink-0" aria-hidden="true" />
                    <span className="tabular-nums">
                      Currently holding {totalUnits} relief units across {itemCount} item lines
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    to={`/donor/donate?centerId=${center._id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="px-4 py-2 rounded-xl bg-[#2D5A4A] text-white text-xs font-semibold hover:bg-[#214438]"
                  >
                    Drop Off Here
                  </Link>
                  <a
                    href={buildGoogleMapsDirectionsUrl(
                      center.latitude,
                      center.longitude,
                      userLat,
                      userLng
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#D8D0BC] text-xs font-semibold text-[#1F2A33] hover:bg-[#FBF7F0]"
                  >
                    <span>Get Directions</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
};
