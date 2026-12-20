import React, { useState, useEffect, useMemo, useRef } from "react";
import { MapContainer, TileLayer, Marker, Circle, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { Search, Navigation, Loader2, MapPin } from "lucide-react";
import {
  searchAddressNominatim,
  reverseGeocodeNominatim,
  GeocodeResult,
} from "../utils/geo";

const PIN_ICON = L.divIcon({
  className: "sevasetu-picker-pin",
  html: `<div style="width:28px;height:28px;border-radius:9999px;background:#2D5A4A;border:3px solid #FFFFFF;box-shadow:0 3px 8px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#FBF7F0;"></div></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

interface MapRecenterProps {
  lat: number;
  lng: number;
  onSelect: (lat: number, lng: number) => void;
}

const MapInteractionController: React.FC<MapRecenterProps> = ({ lat, lng, onSelect }) => {
  const map = useMap();

  useEffect(() => {
    map.setView([lat, lng], map.getZoom(), { animate: true });
  }, [lat, lng, map]);

  useMapEvents({
    click(e) {
      onSelect(Number(e.latlng.lat.toFixed(4)), Number(e.latlng.lng.toFixed(4)));
    },
  });

  return null;
};

interface LeafletMapPickerProps {
  latitude: number;
  longitude: number;
  address: string;
  radiusKm?: number;
  onChange: (coords: { latitude: number; longitude: number; address?: string }) => void;
}

export const LeafletMapPicker: React.FC<LeafletMapPickerProps> = ({
  latitude,
  longitude,
  address,
  radiusKm,
  onChange,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMsg, setGeoMsg] = useState("");
  const markerRef = useRef<L.Marker | null>(null);

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker) {
          const pos = marker.getLatLng();
          const newLat = Number(pos.lat.toFixed(4));
          const newLng = Number(pos.lng.toFixed(4));
          void handleReverseAndSet(newLat, newLng);
        }
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleReverseAndSet = async (newLat: number, newLng: number) => {
    onChange({ latitude: newLat, longitude: newLng });
    const resolved = await reverseGeocodeNominatim(newLat, newLng);
    if (resolved) {
      onChange({ latitude: newLat, longitude: newLng, address: resolved });
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    setGeoMsg("");
    const found = await searchAddressNominatim(searchQuery);
    setResults(found);
    if (found.length === 0) {
      setGeoMsg("No matching place found on OpenStreetMap. Try a city or landmark name.");
    }
    setSearching(false);
  };

  const handleUseCurrentLocation = () => {
    setGeoMsg("");
    if (!navigator.geolocation) {
      setGeoMsg("Geolocation not supported by this browser. Drag the pin or search an address.");
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        await handleReverseAndSet(lat, lng);
        setGeoLoading(false);
      },
      () => {
        setGeoLoading(false);
        setGeoMsg("Could not read GPS permission. Click on the map or search an address instead.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-3">
      {/* Address Search & GPS bar */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#52606D] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleSearch();
                }
              }}
              placeholder="Search place or village (e.g., Chikkodi, Belagavi)"
              className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#D8D0BC] bg-white text-sm"
            />
          </div>
          <button
            type="button"
            onClick={handleSearch}
            disabled={searching}
            className="px-4 py-2.5 rounded-xl border border-[#D8D0BC] bg-[#FBF7F0] text-sm font-semibold hover:bg-[#EFE9D8] whitespace-nowrap"
          >
            {searching ? "Searching..." : "Find"}
          </button>
        </div>

        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={geoLoading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#E8F0EC] border border-[#2D5A4A]/30 text-[#214438] text-sm font-semibold hover:bg-[#D7E6DF] whitespace-nowrap min-h-[44px]"
        >
          {geoLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Navigation className="w-4 h-4" aria-hidden="true" />
          )}
          <span>Use my current location</span>
        </button>
      </div>

      {/* Nominatim Search Results */}
      {results.length > 0 && (
        <ul className="rounded-xl border border-[#D8D0BC] bg-white divide-y divide-[#EFE9D8] max-h-44 overflow-y-auto">
          {results.map((res, idx) => (
            <li key={`${res.latitude}-${res.longitude}-${idx}`}>
              <button
                type="button"
                onClick={() => {
                  onChange({
                    latitude: res.latitude,
                    longitude: res.longitude,
                    address: res.displayName,
                  });
                  setResults([]);
                }}
                className="w-full text-left px-4 py-2.5 text-xs hover:bg-[#FBF7F0] flex items-start gap-2"
              >
                <MapPin className="w-3.5 h-3.5 text-[#2D5A4A] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{res.displayName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {geoMsg && <p className="text-xs text-[#8E2F23]">{geoMsg}</p>}

      {/* Interactive Leaflet Map */}
      <div className="rounded-xl overflow-hidden border border-[#D8D0BC] h-64 sm:h-72 relative">
        <MapContainer
          center={[latitude, longitude]}
          zoom={12}
          scrollWheelZoom={false}
          className="w-full h-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapInteractionController
            lat={latitude}
            lng={longitude}
            onSelect={(lat, lng) => {
              void handleReverseAndSet(lat, lng);
            }}
          />
          <Marker
            position={[latitude, longitude]}
            draggable={true}
            icon={PIN_ICON}
            ref={markerRef}
            eventHandlers={eventHandlers}
          />
          {radiusKm && radiusKm > 0 && (
            <Circle
              center={[latitude, longitude]}
              radius={radiusKm * 1000}
              pathOptions={{ color: "#B5483A", fillColor: "#B5483A", fillOpacity: 0.14 }}
            />
          )}
        </MapContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52606D] bg-[#FBF7F0] px-3.5 py-2.5 rounded-xl border border-[#EFE9D8]">
        <span>Drag the green pin or tap anywhere on the map to refine coordinates.</span>
        <span className="font-mono tabular-nums font-semibold text-[#2D5A4A]">
          {latitude}° N, {longitude}° E
        </span>
      </div>
      {address && <p className="text-xs text-[#52606D] truncate">Selected: {address}</p>}
    </div>
  );
};
