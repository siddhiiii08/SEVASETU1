import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Utensils,
  Droplets,
  Pill,
  Shirt,
  BedDouble,
  Package,
  Sparkles,
  Minus,
  Plus,
  CheckCircle2,
  MapPin,
  AlertTriangle,
  Flame,
  Calculator,
  Users,
  CalendarDays,
  Mic,
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { VoiceInputButton } from "../../components/VoiceInputButton";
import { LeafletMapPicker } from "../../components/LeafletMapPicker";
import { BeneficiaryTypeSelector } from "../../components/BeneficiaryTypeSelector";
import { usePortal } from "../../context/PortalContext";
import { BeneficiaryType, HelpRequest, UrgencyLevel } from "../../types/models";
import {
  normalizeBeneficiaryType,
  suggestQuantityForBeneficiary,
} from "../../utils/formatters";

const RESOURCE_OPTIONS = [
  { id: "Food", label: "Food & Rations", icon: Utensils },
  { id: "Drinking Water", label: "Drinking Water", icon: Droplets },
  { id: "Medicines", label: "Medicines", icon: Pill },
  { id: "Clothing", label: "Clothing", icon: Shirt },
  { id: "Blankets", label: "Blankets", icon: BedDouble },
  { id: "Hygiene", label: "Hygiene Kits", icon: Sparkles },
  { id: "Other", label: "Other Essentials", icon: Package },
];

export const NewRequestPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialCampaignId = searchParams.get("campaignId") || "";
  const initialTypeParam = searchParams.get("type") || "";
  const focusVoice = searchParams.get("voice") === "1";
  const voiceCardRef = useRef<HTMLDivElement | null>(null);

  const {
    currentUser,
    currentBeneficiary,
    campaigns,
    language,
    submitRequest,
    showToast,
  } = usePortal();

  const activeCampaigns = campaigns.filter((c) => c.status === "Active");

  const defaultType: BeneficiaryType = initialTypeParam
    ? normalizeBeneficiaryType(initialTypeParam)
    : currentBeneficiary?.beneficiaryType || "Individual";

  const [beneficiaryType, setBeneficiaryType] = useState<BeneficiaryType>(defaultType);
  const [peopleToServe, setPeopleToServe] = useState<number>(
    currentBeneficiary?.numberOfPeople ||
      (defaultType === "Old-Age Home"
        ? 45
        : defaultType === "Orphanage"
        ? 35
        : defaultType === "Ashram / Shelter"
        ? 50
        : defaultType === "Village / Rural Community"
        ? 120
        : defaultType === "Family"
        ? 5
        : 1)
  );
  const [durationDays, setDurationDays] = useState<number>(7);
  const [campaignId, setCampaignId] = useState<string>(initialCampaignId);
  const [resourceType, setResourceType] = useState("Food");
  const [quantity, setQuantity] = useState(2);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState(
    currentBeneficiary?.address || currentUser?.address || ""
  );
  const [latitude, setLatitude] = useState<number>(currentUser?.latitude || 15.8497);
  const [longitude, setLongitude] = useState<number>(currentUser?.longitude || 74.4977);
  const [urgency, setUrgency] = useState<UrgencyLevel>(
    initialCampaignId ? "Urgent" : "Normal"
  );
  const [voiceInputUsed, setVoiceInputUsed] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmedRequest, setConfirmedRequest] = useState<HelpRequest | null>(null);

  useEffect(() => {
    if (initialCampaignId) {
      setCampaignId(initialCampaignId);
      setUrgency("Urgent");
    }
  }, [initialCampaignId]);

  useEffect(() => {
    if (focusVoice && voiceCardRef.current) {
      voiceCardRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [focusVoice]);

  const suggestion = useMemo(
    () => suggestQuantityForBeneficiary(resourceType, peopleToServe, durationDays),
    [resourceType, peopleToServe, durationDays]
  );

  const handleCategorySwitch = (nextType: BeneficiaryType) => {
    setBeneficiaryType(nextType);
    if (nextType === "Individual") setPeopleToServe(1);
    else if (nextType === "Family") setPeopleToServe(5);
    else if (nextType === "Old-Age Home") setPeopleToServe(45);
    else if (nextType === "Orphanage") setPeopleToServe(35);
    else if (nextType === "Ashram / Shelter") setPeopleToServe(50);
    else if (nextType === "Village / Rural Community") setPeopleToServe(120);
  };

  const selectedCampaign = activeCampaigns.find((c) => c._id === campaignId) || null;

  const handleCampaignSelect = (nextId: string) => {
    setCampaignId(nextId);
    if (nextId) {
      setUrgency("Urgent");
    }
  };

  const handleVoiceTranscript = (text: string) => {
    setVoiceInputUsed(true);
    setDescription((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!resourceType) nextErrors.resourceType = "Please choose an essential item type.";
    if (!quantity || quantity < 1) nextErrors.quantity = "Quantity must be at least 1.";
    if (!peopleToServe || peopleToServe < 1) {
      nextErrors.peopleToServe = "Enter at least 1 person to be served.";
    }
    if (!description.trim() || description.trim().length < 8) {
      nextErrors.description = "Please describe what you need (or use the voice input button).";
    }
    if (!location.trim()) {
      nextErrors.location = "Please enter your delivery address or pick a spot on the map.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showToast("error", "Please check the form", "Some required fields need your attention.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitRequest({
        resourceType,
        quantity,
        description: description.trim(),
        location: location.trim(),
        latitude,
        longitude,
        urgency: campaignId && urgency === "Normal" ? "Urgent" : urgency,
        campaignId: campaignId || null,
        voiceInputUsed,
        peopleToServe,
        durationDays,
        beneficiaryTypeOverride: beneficiaryType,
        beneficiaryDetails: { numberOfPeople: peopleToServe },
      });
      setConfirmedRequest(created);
    } catch (err) {
      showToast(
        "error",
        "Could not submit request",
        err instanceof Error ? err.message : "Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedRequest) {
    const linkedCamp = confirmedRequest.campaignId
      ? campaigns.find((c) => c._id === confirmedRequest.campaignId)
      : null;

    return (
      <DashboardLayout title="Request Submitted">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-[#2D5A4A]/30 p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-[#E8F0EC] text-[#2D5A4A] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
          </div>
          <h2 className="text-3xl font-bold text-[#1F2A33]">Your request has been received</h2>
          <p className="text-base text-[#52606D]">
            {linkedCamp
              ? `Your disaster relief request is linked to "${linkedCamp.title}" and placed at the top of the coordinator priority queue.`
              : "Our coordinator team will verify your request shortly. Keep your Request ID handy to track delivery progress."}
          </p>

          <div className="bg-[#FBF7F0] border border-[#E5DEC9] rounded-xl p-5 inline-block text-left w-full max-w-md">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#52606D]">Request Reference ID</p>
                <p className="text-2xl font-mono font-bold text-[#2D5A4A] mt-0.5">
                  {confirmedRequest._id}
                </p>
              </div>
              {confirmedRequest.isPriority && (
                <span className="px-2.5 py-1 rounded-md bg-[#B5483A] text-white text-xs font-bold">
                  Priority Relief
                </span>
              )}
            </div>
            <div className="mt-3 pt-3 border-t border-[#E5DEC9] text-sm text-[#1F2A33] space-y-1">
              <p>
                <span className="font-semibold">Beneficiary Type:</span> {beneficiaryType}
              </p>
              <p>
                <span className="font-semibold">Item:</span> {confirmedRequest.resourceType} (
                {confirmedRequest.quantity} units for {confirmedRequest.peopleToServe || peopleToServe}{" "}
                people · {confirmedRequest.durationDays || durationDays} days)
              </p>
              <p>
                <span className="font-semibold">Urgency:</span> {confirmedRequest.urgency}
              </p>
              <p>
                <span className="font-semibold">Location:</span> {confirmedRequest.location}
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to={`/beneficiary/track/${confirmedRequest._id}`}
              className="px-6 py-3.5 rounded-xl bg-[#2D5A4A] text-white font-semibold text-base hover:bg-[#214438] transition-colors"
            >
              Track This Request
            </Link>
            <button
              type="button"
              onClick={() => {
                setConfirmedRequest(null);
                setDescription("");
                setVoiceInputUsed(false);
              }}
              className="px-6 py-3.5 rounded-xl border border-[#D8D0BC] bg-white text-[#1F2A33] font-semibold text-base hover:bg-[#FBF7F0]"
            >
              Submit Another Request
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Submit New Help Request"
      subtitle="Supports individual requests as well as bulk supplies for families, care homes, shelters, and villages."
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="max-w-4xl bg-white rounded-2xl border border-[#E5DEC9] p-6 sm:p-8 space-y-8"
      >
        {/* Prominent Voice Input Quick-Start */}
        <div
          ref={voiceCardRef}
          className={`p-5 rounded-xl border-2 space-y-3 transition-colors ${
            focusVoice
              ? "bg-[#FDF3E4] border-[#D98324]"
              : "bg-[#FBF7F0] border-[#D98324]/45"
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FDF3E4] border border-[#D98324]/40 text-[#9A5912] flex items-center justify-center shrink-0">
              <Mic className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1F2A33]">
                Speak Your Request (English / ಕನ್ನಡ / हिन्दी)
              </h2>
              <p className="text-sm text-[#52606D] mt-0.5">
                Tap the microphone to speak what you need, or upload a short voice recording. Your
                spoken words automatically fill in the request description in Step 5 below.
              </p>
            </div>
          </div>

          <VoiceInputButton
            onTranscript={handleVoiceTranscript}
            language={language}
            showLanguagePicker
            label="Tap & Speak Your Request"
          />

          {description.trim() && (
            <div className="rounded-lg bg-white border border-[#E5DEC9] px-3.5 py-2.5 text-sm text-[#1F2A33]">
              <span className="font-semibold text-[#2D5A4A]">Captured request details: </span>
              <span>{description}</span>
            </div>
          )}
        </div>

        {/* Disaster Relief Campaign Link */}
        {activeCampaigns.length > 0 && (
          <div className="p-5 rounded-xl bg-[#FBF7F0] border border-[#D8D0BC] space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FCECE9] text-[#B5483A] flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex-1">
                <label
                  htmlFor="req-campaign"
                  className="block text-base font-bold text-[#1F2A33]"
                >
                  Affected by a Disaster? Request Disaster Relief (Priority)
                </label>
                <p className="text-xs text-[#52606D] mt-0.5">
                  Linking your request to an active disaster campaign flags it as Priority at the
                  top of the NGO verification queue.
                </p>
              </div>
            </div>
            <select
              id="req-campaign"
              value={campaignId}
              onChange={(e) => handleCampaignSelect(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm font-medium focus:border-[#2D5A4A]"
            >
              <option value="">General Essential Support (Not linked to a disaster)</option>
              {activeCampaigns.map((camp) => (
                <option key={camp._id} value={camp._id}>
                  [PRIORITY] {camp.title} — {camp.area}
                </option>
              ))}
            </select>
            {selectedCampaign && (
              <p className="text-xs font-semibold text-[#8E2F23] bg-[#FCECE9] px-3.5 py-2 rounded-lg">
                Priority Disaster Relief active for {selectedCampaign.title} ({selectedCampaign.area}).
              </p>
            )}
          </div>
        )}

        {/* Category Selector */}
        <div>
          <label className="block text-lg font-bold text-[#1F2A33] mb-1">
            1. Who is this request for? *
          </label>
          <p className="text-sm text-[#52606D] mb-3">
            Choose whether you are requesting for an individual, family, institution, or village.
          </p>
          <BeneficiaryTypeSelector value={beneficiaryType} onChange={handleCategorySwitch} compact />
        </div>

        {/* Bulk Scale: People & Duration */}
        <div className="p-5 rounded-xl bg-[#FBF7F0] border border-[#E5DEC9] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="req-people"
                className="flex items-center gap-2 text-sm font-bold text-[#1F2A33]"
              >
                <Users className="w-4 h-4 text-[#2D5A4A]" aria-hidden="true" />
                <span>Number of people to be served *</span>
              </label>
              <input
                id="req-people"
                type="number"
                min={1}
                max={10000}
                value={peopleToServe}
                onChange={(e) => setPeopleToServe(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base font-semibold tabular-nums"
              />
              {errors.peopleToServe && (
                <p className="mt-1 text-xs text-[#B5483A]">{errors.peopleToServe}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="req-days"
                className="flex items-center gap-2 text-sm font-bold text-[#1F2A33]"
              >
                <CalendarDays className="w-4 h-4 text-[#2D5A4A]" aria-hidden="true" />
                <span>Duration needed (days) *</span>
              </label>
              <input
                id="req-days"
                type="number"
                min={1}
                max={90}
                value={durationDays}
                onChange={(e) => setDurationDays(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base font-semibold tabular-nums"
              />
            </div>
          </div>

          {/* Auto-suggested quantity banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#E5DEC9]">
            <div className="flex items-start gap-2.5 text-sm text-[#1F2A33]">
              <Calculator className="w-4 h-4 text-[#2D5A4A] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  Suggested {resourceType} quantity:{" "}
                  <span className="text-[#2D5A4A] font-bold tabular-nums">
                    {suggestion.quantity} units
                  </span>
                </p>
                <p className="text-xs text-[#52606D]">{suggestion.rationale}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setQuantity(suggestion.quantity)}
              className="px-4 py-2.5 rounded-xl bg-[#E8F0EC] text-[#214438] text-xs font-bold hover:bg-[#D5E6DD] whitespace-nowrap min-h-[40px]"
            >
              Use Suggested ({suggestion.quantity})
            </button>
          </div>
        </div>

        {/* Resource Icon Cards */}
        <div>
          <label className="block text-lg font-bold text-[#1F2A33] mb-3">
            2. What essential item do you need? *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {RESOURCE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const selected = resourceType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setResourceType(opt.id)}
                  aria-pressed={selected}
                  className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center text-center gap-2.5 min-h-[100px] transition-colors ${
                    selected
                      ? "border-[#2D5A4A] bg-[#E8F0EC] text-[#214438]"
                      : "border-[#D8D0BC] bg-[#FBF7F0] text-[#1F2A33] hover:border-[#2D5A4A]/50"
                  }`}
                >
                  <Icon
                    className={`w-7 h-7 ${selected ? "text-[#2D5A4A]" : "text-[#52606D]"}`}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-bold leading-snug">{opt.label}</span>
                </button>
              );
            })}
          </div>
          {errors.resourceType && (
            <p className="mt-2 text-sm text-[#B5483A]">{errors.resourceType}</p>
          )}
        </div>

        {/* Quantity Stepper & Urgency */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label htmlFor="req-qty" className="block text-lg font-bold text-[#1F2A33] mb-2">
              3. Quantity Needed (Editable) *
            </label>
            <p className="text-xs text-[#52606D] mb-3">
              Supports bulk institutional or village quantities (kits, 20L water cans, blankets)
            </p>
            <div className="inline-flex items-center border border-[#D8D0BC] rounded-xl bg-[#FBF7F0] overflow-hidden">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-4 py-3.5 hover:bg-[#E8F0EC] text-[#1F2A33] min-w-[52px] min-h-[52px] flex items-center justify-center"
              >
                <Minus className="w-5 h-5" />
              </button>
              <input
                id="req-qty"
                type="number"
                min={1}
                max={5000}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="w-24 text-center text-xl font-bold tabular-nums bg-white py-3 border-x border-[#D8D0BC]"
              />
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(5000, q + 1))}
                className="px-4 py-3.5 hover:bg-[#E8F0EC] text-[#1F2A33] min-w-[52px] min-h-[52px] flex items-center justify-center"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            {errors.quantity && <p className="mt-2 text-sm text-[#B5483A]">{errors.quantity}</p>}
          </div>

          <div>
            <span className="block text-lg font-bold text-[#1F2A33] mb-2">4. Urgency Level</span>
            <p className="text-xs text-[#52606D] mb-3">
              Choose Urgent or Critical if residents are without food, clean water, or medical care.
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {(["Normal", "Urgent", "Critical"] as UrgencyLevel[]).map((lvl) => {
                const disabled = Boolean(campaignId) && lvl === "Normal";
                const active = urgency === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={disabled}
                    onClick={() => setUrgency(lvl)}
                    aria-pressed={active}
                    className={`py-3.5 px-3 rounded-xl border-2 text-sm font-semibold min-h-[52px] inline-flex items-center justify-center gap-1.5 disabled:opacity-45 ${
                      active
                        ? lvl === "Normal"
                          ? "border-[#2D5A4A] bg-[#E8F0EC] text-[#214438]"
                          : "border-[#B5483A] bg-[#FCECE9] text-[#8E2F23]"
                        : "border-[#D8D0BC] bg-white text-[#1F2A33]"
                    }`}
                  >
                    {lvl !== "Normal" && <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />}
                    <span>{lvl}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Voice Input + Editable Description */}
        <div className="space-y-3">
          <label htmlFor="req-desc" className="block text-lg font-bold text-[#1F2A33]">
            5. Describe What You Need *
          </label>
          <p className="text-sm text-[#52606D]">
            Prefer speaking instead of typing? Choose your language, tap speak, and edit any text.
          </p>

          <VoiceInputButton
            onTranscript={handleVoiceTranscript}
            language={language}
            showLanguagePicker
          />

          <textarea
            id="req-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Example: Bulk rice and dal rations for 60 residents for 7 days, plus diabetic medicines."
            className="w-full px-4 py-3.5 rounded-xl border border-[#D8D0BC] bg-white text-base leading-relaxed focus:border-[#2D5A4A]"
          />
          {voiceInputUsed && (
            <p className="text-xs font-medium text-[#2D5A4A]">
              Voice speech captured — please check the text above and edit anything if needed.
            </p>
          )}
          {errors.description && (
            <p className="text-sm text-[#B5483A]">{errors.description}</p>
          )}
        </div>

        {/* Interactive Leaflet Map + Delivery Address */}
        <div className="space-y-3">
          <label htmlFor="req-location" className="block text-lg font-bold text-[#1F2A33]">
            6. Delivery Address & Map Pin *
          </label>
          <p className="text-sm text-[#52606D]">
            Search your village/area, tap &ldquo;Use my current location&rdquo;, or drag the green pin so
            volunteers find you accurately.
          </p>

          <LeafletMapPicker
            latitude={latitude}
            longitude={longitude}
            address={location}
            onChange={({ latitude: nextLat, longitude: nextLng, address: nextAddr }) => {
              setLatitude(nextLat);
              setLongitude(nextLng);
              if (nextAddr) {
                setLocation(nextAddr);
              }
            }}
          />

          <div className="pt-1">
            <label htmlFor="req-location" className="block text-xs font-semibold text-[#1F2A33] mb-1">
              House Number, Institution Name, Landmark & Full Address *
            </label>
            <div className="relative">
              <MapPin
                className="w-4 h-4 text-[#2D5A4A] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="req-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="House / institution name, street, landmark, village/ward"
                className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-[#D8D0BC] bg-white text-base focus:border-[#2D5A4A]"
              />
            </div>
          </div>
          {errors.location && <p className="text-sm text-[#B5483A]">{errors.location}</p>}
        </div>

        <div className="pt-4 border-t border-[#EFE9D8] flex flex-wrap items-center justify-end gap-4">
          <Link
            to="/beneficiary/dashboard"
            className="px-6 py-3.5 rounded-xl border border-[#D8D0BC] text-base font-semibold text-[#1F2A33] hover:bg-[#FBF7F0]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-8 py-4 rounded-xl bg-[#2D5A4A] text-white text-base font-bold hover:bg-[#214438] transition-colors min-h-[54px] disabled:opacity-60"
          >
            {submitting ? "Submitting Request..." : "Submit Help Request"}
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
};
