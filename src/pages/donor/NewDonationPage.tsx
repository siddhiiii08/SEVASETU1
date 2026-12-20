import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, MapPin, Building2, Flame } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { usePortal } from "../../context/PortalContext";
import { RESOURCE_TYPES } from "../../utils/formatters";
import { Donation } from "../../types/models";

export const NewDonationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialCampaignId = searchParams.get("campaignId") || "";
  const initialCenterId = searchParams.get("centerId") || "";
  const initialMode = searchParams.get("mode") === "pickup" ? "Pickup" : "Drop-off";

  const {
    currentUser,
    campaigns,
    collectionCenters,
    submitDonation,
    showToast,
  } = usePortal();

  const activeCampaigns = campaigns.filter((c) => c.status === "Active");

  const [campaignId, setCampaignId] = useState<string>(initialCampaignId);
  const [resourceType, setResourceType] = useState<string>("Food");
  const [quantity, setQuantity] = useState<string>("10");
  const [donationDate, setDonationDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [dropoffType, setDropoffType] = useState<"Pickup" | "Drop-off">(
    initialCenterId ? "Drop-off" : initialMode
  );
  const [collectionCenterId, setCollectionCenterId] = useState<string>(
    initialCenterId || collectionCenters[0]?._id || ""
  );
  const [pickupAddress, setPickupAddress] = useState<string>(currentUser?.address || "");
  const [note, setNote] = useState<string>("");
  const [anonymous, setAnonymous] = useState<boolean>(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<Donation | null>(null);

  useEffect(() => {
    if (initialCenterId) {
      setCollectionCenterId(initialCenterId);
      setDropoffType("Drop-off");
    } else if (!collectionCenterId && collectionCenters[0]?._id) {
      setCollectionCenterId(collectionCenters[0]._id);
    }
  }, [initialCenterId, collectionCenterId, collectionCenters]);

  useEffect(() => {
    if (!pickupAddress && currentUser?.address) {
      setPickupAddress(currentUser.address);
    }
  }, [currentUser, pickupAddress]);

  const selectedCenter = collectionCenters.find((c) => c._id === collectionCenterId) || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qtyNum = Number(quantity);
    const nextErrors: Record<string, string> = {};

    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      nextErrors.quantity = "Quantity must be a positive number greater than 0.";
    }
    if (!donationDate) {
      nextErrors.donationDate = "Please select a donation or drop-off date.";
    }
    if (dropoffType === "Pickup" && !pickupAddress.trim()) {
      nextErrors.pickupAddress = "Please enter your pickup address.";
    }
    if (dropoffType === "Drop-off" && !collectionCenterId) {
      nextErrors.collectionCenterId = "Please choose a collection center.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showToast("error", "Please fix form errors", "Check the highlighted donation details.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitDonation({
        resourceType,
        quantity: qtyNum,
        donationDate,
        note: note.trim(),
        pickupAddress:
          dropoffType === "Drop-off"
            ? selectedCenter?.address || "Collection Center Drop-off"
            : pickupAddress.trim(),
        campaignId: campaignId || null,
        dropoffType,
        collectionCenterId: dropoffType === "Drop-off" ? collectionCenterId : null,
        anonymous,
      });
      setConfirmed(created);
    } catch (err) {
      showToast(
        "error",
        "Donation failed",
        err instanceof Error ? err.message : "Could not record donation."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <DashboardLayout title="Donation Pledge Received">
        <div className="max-w-xl mx-auto bg-white rounded-2xl border border-[#2D5A4A]/30 p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-[#E8F0EC] text-[#2D5A4A] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
          </div>
          <h2 className="text-3xl font-bold text-[#1F2A33]">Thank you for your generosity</h2>
          <p className="text-base text-[#52606D]">
            Reference ID <span className="font-mono font-bold text-[#2D5A4A]">{confirmed._id}</span>{" "}
            has been logged for {confirmed.quantity} units of {confirmed.resourceType} (
            {confirmed.dropoffType}).
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/donor/donations"
              className="px-6 py-3 rounded-xl bg-[#2D5A4A] text-white font-semibold"
            >
              View My Donations
            </Link>
            <button
              type="button"
              onClick={() => {
                setConfirmed(null);
                setNote("");
                setQuantity("10");
              }}
              className="px-6 py-3 rounded-xl border border-[#D8D0BC] font-semibold"
            >
              Donate Another Item
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Donate Essential Supplies"
      subtitle="Contribute to an active disaster campaign or general community relief via pickup or drop-off."
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="max-w-2xl bg-white rounded-2xl border border-[#E5DEC9] p-6 sm:p-8 space-y-6"
      >
        {/* Campaign Link */}
        {activeCampaigns.length > 0 && (
          <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#E5DEC9] space-y-2">
            <label
              htmlFor="don-campaign"
              className="flex items-center gap-2 text-sm font-bold text-[#1F2A33]"
            >
              <Flame className="w-4 h-4 text-[#D98324]" aria-hidden="true" />
              <span>Support a Specific Disaster Campaign (Optional)</span>
            </label>
            <select
              id="don-campaign"
              value={campaignId}
              onChange={(e) => setCampaignId(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
            >
              <option value="">General Community Relief Pool</option>
              {activeCampaigns.map((camp) => (
                <option key={camp._id} value={camp._id}>
                  {camp.title} ({camp.area})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="don-type" className="block text-sm font-semibold text-[#1F2A33]">
              Resource Type *
            </label>
            <select
              id="don-type"
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value)}
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base"
            >
              {RESOURCE_TYPES.map((rt) => (
                <option key={rt} value={rt}>
                  {rt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="don-qty" className="block text-sm font-semibold text-[#1F2A33]">
              Quantity (Units / Kits / Cans) *
            </label>
            <input
              id="don-qty"
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base tabular-nums"
            />
            {errors.quantity && <p className="mt-1 text-xs text-[#B5483A]">{errors.quantity}</p>}
          </div>
        </div>

        {/* Pickup vs Drop-off */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="block text-sm font-semibold text-[#1F2A33]">
              Handover Method *
            </span>
            <Link
              to="/donor/centers"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D5A4A] hover:underline"
            >
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Find nearest collection center on map</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDropoffType("Drop-off")}
              className={`py-3 px-4 rounded-xl border-2 text-sm font-semibold min-h-[48px] ${
                dropoffType === "Drop-off"
                  ? "border-[#2D5A4A] bg-[#E8F0EC] text-[#214438]"
                  : "border-[#D8D0BC] bg-white text-[#1F2A33]"
              }`}
            >
              Drop at Collection Center
            </button>
            <button
              type="button"
              onClick={() => setDropoffType("Pickup")}
              className={`py-3 px-4 rounded-xl border-2 text-sm font-semibold min-h-[48px] ${
                dropoffType === "Pickup"
                  ? "border-[#2D5A4A] bg-[#E8F0EC] text-[#214438]"
                  : "border-[#D8D0BC] bg-white text-[#1F2A33]"
              }`}
            >
              Request Volunteer Pickup
            </button>
          </div>

          {dropoffType === "Drop-off" ? (
            <div className="space-y-2">
              <label htmlFor="don-center" className="block text-sm font-semibold text-[#1F2A33]">
                Select Drop-off Collection Center *
              </label>
              <select
                id="don-center"
                value={collectionCenterId}
                onChange={(e) => setCollectionCenterId(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
              >
                {collectionCenters.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} — {c.address}
                  </option>
                ))}
              </select>
              {selectedCenter && (
                <div className="p-3 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8] text-xs text-[#52606D] flex items-start gap-2">
                  <Building2 className="w-4 h-4 text-[#2D5A4A] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#1F2A33]">
                      {selectedCenter.contactPerson} · {selectedCenter.phone}
                    </p>
                    <p>Hours: {selectedCenter.openingHours}</p>
                  </div>
                </div>
              )}
              {errors.collectionCenterId && (
                <p className="text-xs text-[#B5483A]">{errors.collectionCenterId}</p>
              )}
            </div>
          ) : (
            <div>
              <label htmlFor="don-address" className="block text-sm font-semibold text-[#1F2A33]">
                Pickup Address *
              </label>
              <textarea
                id="don-address"
                rows={2}
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
                placeholder="Street, locality, and landmark for volunteer pickup"
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
              />
              {errors.pickupAddress && (
                <p className="mt-1 text-xs text-[#B5483A]">{errors.pickupAddress}</p>
              )}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="don-date" className="block text-sm font-semibold text-[#1F2A33]">
            Preferred {dropoffType === "Drop-off" ? "Drop-off" : "Pickup"} Date *
          </label>
          <input
            id="don-date"
            type="date"
            value={donationDate}
            onChange={(e) => setDonationDate(e.target.value)}
            className="mt-1.5 w-full sm:w-64 px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
          />
          {errors.donationDate && (
            <p className="mt-1 text-xs text-[#B5483A]">{errors.donationDate}</p>
          )}
        </div>

        <div>
          <label htmlFor="don-note" className="block text-sm font-semibold text-[#1F2A33]">
            Optional Note (Expiry, Pack Size, Special Instructions)
          </label>
          <textarea
            id="don-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., Sealed 5kg rice packets, pickup preferred after 10 AM"
            className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm text-[#52606D] cursor-pointer">
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
            className="w-4 h-4 accent-[#2D5A4A]"
          />
          <span>Hide my name on public campaign &amp; transparency feeds</span>
        </label>

        <div className="pt-3 flex justify-end gap-3">
          <Link
            to="/donor/dashboard"
            className="px-5 py-3 rounded-xl border border-[#D8D0BC] text-base font-semibold"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-7 py-3.5 rounded-xl bg-[#2D5A4A] text-white text-base font-bold hover:bg-[#214438] min-h-[48px]"
          >
            {submitting ? "Submitting..." : "Submit Donation"}
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
};
