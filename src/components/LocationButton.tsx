import React, { useState } from "react";
import { MapPin, Loader2, Navigation } from "lucide-react";

interface LocationButtonProps {
  onLocationCaptured: (formattedLocation: string, coords?: { lat: number; lng: number }) => void;
  label?: string;
}

export const LocationButton: React.FC<LocationButtonProps> = ({
  onLocationCaptured,
  label = "Use my current location",
}) => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleGetLocation = () => {
    setErrorMsg("");
    if (!navigator.geolocation) {
      setErrorMsg(
        "Geolocation is not supported by your browser. Please type your address manually."
      );
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(4));
        const lng = Number(position.coords.longitude.toFixed(4));
        const formatted = `GPS Captured (${lat}° N, ${lng}° E) — Belagavi Region`;
        onLocationCaptured(formatted, { lat, lng });
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setErrorMsg(
            "Location access was denied. Please enter your house number, street, or village name manually."
          );
        } else {
          setErrorMsg("Could not detect GPS signal. Please type your location below.");
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleGetLocation}
        disabled={loading}
        className="inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-[#E8F0EC] text-[#214438] border border-[#2D5A4A]/30 font-semibold text-sm hover:bg-[#D7E6DF] transition-colors min-h-[44px] disabled:opacity-60 whitespace-nowrap"
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          <Navigation className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span>{loading ? "Detecting location..." : label}</span>
      </button>

      {errorMsg && (
        <p className="text-xs text-[#8E2F23] flex items-start gap-1.5">
          <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </p>
      )}
    </div>
  );
};
