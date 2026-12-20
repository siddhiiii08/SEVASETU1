import React, { useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { MapContainer, TileLayer, Circle, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import {
  MapPin,
  Clock,
  CheckCircle2,
  HeartHandshake,
  Users,
  AlertTriangle,
  Building2,
} from "lucide-react";
import { PublicLayout } from "../../layouts/PublicLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { daysRemaining, formatDate, formatDateTime, RESOURCE_TYPES } from "../../utils/formatters";
import { calculateDistanceKm } from "../../utils/geo";

const CENTER_ICON = L.divIcon({
  className: "sevasetu-center-pin",
  html: `<div style="width:26px;height:26px;border-radius:8px;background:#2D5A4A;border:2px solid #FFFFFF;color:#FFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;box-shadow:0 2px 6px rgba(0,0,0,0.3);">C</div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

const REQ_ICON = L.divIcon({
  className: "sevasetu-req-pin",
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#D98324;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

export const CampaignDetailPage: React.FC = () => {
  const { campaignId } = useParams<{ campaignId: string }>();
  const {
    campaigns,
    publicDonations,
    requests,
    collectionCenters,
    currentUser,
    submitDonation,
    volunteerForCampaign,
    showToast,
  } = usePortal();

  const campaign = campaigns.find((c) => c._id === campaignId) || campaigns[0];

  // Quick Donate form state (works with or without login)
  const [donorName, setDonorName] = useState(currentUser?.name || "");
  const [donorPhone, setDonorPhone] = useState(currentUser?.phone || "");
  const [donorEmail, setDonorEmail] = useState(currentUser?.email || "");
  const [anonymous, setAnonymous] = useState(false);
  const [donationMode, setDonationMode] = useState<"items" | "amount">("items");
  const [resourceType, setResourceType] = useState<string>(
    campaign?.neededItems[0]?.category === "Water"
      ? "Drinking Water"
      : campaign?.neededItems[0]?.category || "Food"
  );
  const [quantity, setQuantity] = useState("20");
  const [monetaryAmount, setMonetaryAmount] = useState("1500");
  const [dropoffType, setDropoffType] = useState<"Pickup" | "Drop-off">("Drop-off");
  const [collectionCenterId, setCollectionCenterId] = useState(collectionCenters[0]?._id || "");
  const [pickupAddress, setPickupAddress] = useState(currentUser?.address || "");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [donatedId, setDonatedId] = useState<string | null>(null);

  const nearbyCenters = useMemo(() => {
    if (!campaign) return [];
    return collectionCenters
      .map((c) => ({
        center: c,
        distanceKm: calculateDistanceKm(
          campaign.latitude,
          campaign.longitude,
          c.latitude,
          c.longitude
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [campaign, collectionCenters]);

  const campaignDonations = useMemo(
    () => publicDonations.filter((d) => d.campaignId === campaign?._id),
    [publicDonations, campaign]
  );

  const campaignRequests = useMemo(
    () => requests.filter((r) => r.campaignId === campaign?._id),
    [requests, campaign]
  );

  if (!campaign) {
    return (
      <PublicLayout>
        <div className="max-w-4xl mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold">Campaign not found</h1>
          <Link to="/campaigns" className="mt-4 inline-block text-[#2D5A4A] underline">
            Back to all campaigns
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const handleQuickDonate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser && (!donorName.trim() || !donorPhone.trim())) {
      showToast("error", "Missing contact info", "Please enter your name and phone number.");
      return;
    }
    const qty = donationMode === "items" ? Number(quantity) : 1;
    if (donationMode === "items" && (!Number.isFinite(qty) || qty <= 0)) {
      showToast("error", "Invalid quantity", "Please enter a positive item quantity.");
      return;
    }
    if (dropoffType === "Pickup" && !pickupAddress.trim()) {
      showToast("error", "Pickup address needed", "Enter your address or switch to Drop-off.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitDonation({
        campaignId: campaign._id,
        resourceType: donationMode === "amount" ? "Other" : resourceType,
        quantity: qty,
        monetaryAmount: donationMode === "amount" ? Number(monetaryAmount) || 500 : undefined,
        donationDate: new Date().toISOString().split("T")[0],
        note:
          donationMode === "amount"
            ? `Monetary relief contribution: INR ${monetaryAmount}. ${note}`.trim()
            : note.trim(),
        pickupAddress:
          dropoffType === "Drop-off"
            ? collectionCenters.find((c) => c._id === collectionCenterId)?.address ||
              "Collection Center Drop-off"
            : pickupAddress.trim(),
        dropoffType,
        collectionCenterId,
        anonymous,
        donorName: donorName.trim() || currentUser?.name || "Community Supporter",
        donorPhone: donorPhone.trim(),
        donorEmail: donorEmail.trim(),
      });
      setDonatedId(created._id);
    } catch (err) {
      showToast(
        "error",
        "Donation failed",
        err instanceof Error ? err.message : "Could not record your contribution."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Banner & Header */}
        <div className="bg-white rounded-2xl border border-[#E5DEC9] overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto bg-[#E8F0EC]">
              <img
                src={campaign.bannerImage}
                alt={campaign.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={campaign.urgency} />
                  <StatusBadge status={campaign.status} />
                  {campaign.emergencyMode && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#B5483A] text-white text-xs font-bold">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      Emergency Mode Active
                    </span>
                  )}
                </div>

                <h1 className="text-3xl sm:text-4xl font-bold text-[#1F2A33]">{campaign.title}</h1>
                <p className="text-sm font-medium text-[#52606D] flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#2D5A4A]" aria-hidden="true" />
                    {campaign.area} ({campaign.radiusKm} km radius)
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-4 h-4 text-[#D98324]" aria-hidden="true" />
                    {daysRemaining(campaign.endDate)} days left
                  </span>
                </p>

                <p className="text-base text-[#1F2A33] leading-relaxed">{campaign.description}</p>
              </div>

              <div className="pt-4 border-t border-[#EFE9D8] flex flex-wrap items-center gap-3">
                <a
                  href="#quick-donate"
                  className="px-6 py-3 rounded-xl bg-[#D98324] text-white text-sm font-bold hover:bg-[#B86D1B]"
                >
                  Donate to This Campaign
                </a>
                <Link
                  id="request-relief"
                  to={
                    currentUser?.role === "Beneficiary"
                      ? `/beneficiary/new-request?campaignId=${campaign._id}`
                      : `/register?role=Beneficiary&campaignId=${campaign._id}`
                  }
                  className="px-5 py-3 rounded-xl bg-[#FCECE9] border border-[#B5483A]/40 text-[#8E2F23] text-sm font-bold hover:bg-[#F7D7D2]"
                >
                  Request Disaster Relief (Priority)
                </Link>
                <button
                  type="button"
                  onClick={() => volunteerForCampaign(campaign._id)}
                  className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl border border-[#2D5A4A] text-[#2D5A4A] text-sm font-semibold hover:bg-[#E8F0EC]"
                >
                  <Users className="w-4 h-4" aria-hidden="true" />
                  <span>Volunteer ({campaign.volunteersAssigned.length})</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main 2-column content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Needed Items, Map, Updates, Recent Donors */}
          <div className="lg:col-span-7 space-y-6">
            {/* Needed Items Progress */}
            <section className="bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-4">
              <h2 className="text-xl font-bold text-[#1F2A33]">Needed Relief Supplies</h2>
              <div className="space-y-4">
                {campaign.neededItems.map((ni) => {
                  const pct = Math.min(
                    100,
                    Math.round((ni.receivedQuantity / (ni.targetQuantity || 1)) * 100)
                  );
                  return (
                    <div key={ni.itemName} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-[#1F2A33]">{ni.itemName}</span>
                        <span className="font-mono text-xs tabular-nums text-[#52606D]">
                          {ni.receivedQuantity} / {ni.targetQuantity} ({pct}%)
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-[#F4EFE4] overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full bg-[#2D5A4A] rounded-full transition-all"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Affected Area Map */}
            <section className="bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-[#1F2A33]">Affected Area & Collection Centers</h2>
                  <p className="text-xs text-[#52606D]">
                    Red zone shows {campaign.radiusKm} km impact radius · Green C markers show
                    nearest collection centers · Amber dots show linked requests
                  </p>
                </div>
              </div>

              <div className="rounded-xl overflow-hidden border border-[#D8D0BC] h-80">
                <MapContainer
                  center={[campaign.latitude, campaign.longitude]}
                  zoom={10}
                  scrollWheelZoom={false}
                  className="w-full h-full"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <Circle
                    center={[campaign.latitude, campaign.longitude]}
                    radius={campaign.radiusKm * 1000}
                    pathOptions={{ color: "#B5483A", fillColor: "#B5483A", fillOpacity: 0.16 }}
                  />
                  {collectionCenters.map((c) => (
                    <Marker key={c._id} position={[c.latitude, c.longitude]} icon={CENTER_ICON}>
                      <Popup>
                        <div className="text-xs space-y-1">
                          <p className="font-bold">{c.name}</p>
                          <p>{c.address}</p>
                          <p className="font-semibold text-[#2D5A4A]">
                            {calculateDistanceKm(
                              campaign.latitude,
                              campaign.longitude,
                              c.latitude,
                              c.longitude
                            )}{" "}
                            km from zone center
                          </p>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                  {campaignRequests.map((req) => (
                    <Marker
                      key={req._id}
                      position={[req.latitude, req.longitude]}
                      icon={REQ_ICON}
                    >
                      <Popup>
                        <div className="text-xs space-y-1">
                          <p className="font-bold">
                            {req._id} ({req.resourceType})
                          </p>
                          <p>Qty: {req.quantity}</p>
                          <p>Status: {req.status}</p>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                </MapContainer>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {nearbyCenters.slice(0, 2).map(({ center, distanceKm }) => (
                  <div
                    key={center._id}
                    className="p-3.5 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8] text-xs space-y-1"
                  >
                    <p className="font-bold text-[#1F2A33] flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#2D5A4A]" aria-hidden="true" />
                      <span>{center.name}</span>
                    </p>
                    <p className="text-[#52606D]">{center.openingHours}</p>
                    <p className="font-mono font-semibold text-[#2D5A4A] tabular-nums">
                      {distanceKm} km from affected zone
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Updates Timeline */}
            <section className="bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-4">
              <h2 className="text-xl font-bold text-[#1F2A33]">Field Updates Timeline</h2>
              {campaign.updates.length === 0 ? (
                <p className="text-sm text-[#52606D]">No updates posted yet.</p>
              ) : (
                <div className="space-y-4">
                  {campaign.updates.map((upd) => (
                    <div
                      key={upd.id}
                      className="p-4 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8] space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-[#1F2A33]">{upd.title}</h3>
                        <span className="text-xs font-mono tabular-nums text-[#52606D]">
                          {formatDateTime(upd.date)}
                        </span>
                      </div>
                      <p className="text-sm text-[#52606D]">{upd.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Recent Donors List */}
            <section className="bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-4">
              <h2 className="text-xl font-bold text-[#1F2A33]">
                Recent Contributors ({campaignDonations.length})
              </h2>
              {campaignDonations.length === 0 ? (
                <p className="text-sm text-[#52606D]">Be the first donor to contribute to this campaign.</p>
              ) : (
                <ul className="divide-y divide-[#EFE9D8]">
                  {campaignDonations.map((d) => (
                    <li
                      key={d._id}
                      className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#1F2A33]">
                          {d.anonymous ? "Anonymous Supporter" : d.donorName || "Community Donor"}
                        </p>
                        <p className="text-xs text-[#52606D]">
                          {d.monetaryAmount
                            ? `INR ${d.monetaryAmount.toLocaleString("en-IN")} relief contribution`
                            : `${d.quantity} units of ${d.resourceType}`}
                          {" · "}
                          {formatDate(d.donationDate)}
                        </p>
                      </div>
                      <StatusBadge status={d.status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Right Column: Quick Donate Form (Works without full registration) */}
          <div id="quick-donate" className="lg:col-span-5 bg-white rounded-2xl border border-[#E5DEC9] p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-[#1F2A33]">Quick Donate</h2>
                <p className="text-sm text-[#52606D] mt-1">
                  Donate essentials or funds directly — no account required.
                </p>
              </div>
              <HeartHandshake className="w-7 h-7 text-[#D98324] shrink-0" aria-hidden="true" />
            </div>

            {!currentUser && (
              <p className="text-xs bg-[#FBF7F0] border border-[#EFE9D8] rounded-xl p-3 text-[#52606D]">
                Have an account?{" "}
                <Link to="/login" className="font-semibold text-[#2D5A4A] underline">
                  Sign in here
                </Link>{" "}
                to track pickup & collection notifications in your dashboard.
              </p>
            )}

            {donatedId ? (
              <div className="p-6 rounded-xl bg-[#E8F0EC] border border-[#2D5A4A]/30 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#2D5A4A] mx-auto" aria-hidden="true" />
                <h3 className="text-xl font-bold text-[#1F2A33]">Thank You!</h3>
                <p className="text-sm text-[#214438]">
                  Donation reference <span className="font-mono font-bold">{donatedId}</span> is
                  logged for {campaign.title}.
                </p>
                <button
                  type="button"
                  onClick={() => setDonatedId(null)}
                  className="px-5 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold"
                >
                  Make Another Contribution
                </button>
              </div>
            ) : (
              <form onSubmit={handleQuickDonate} className="space-y-4">
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#FBF7F0] border border-[#E5DEC9]">
                  <button
                    type="button"
                    onClick={() => setDonationMode("items")}
                    className={`py-2 rounded-lg text-sm font-semibold ${
                      donationMode === "items" ? "bg-[#2D5A4A] text-white" : "text-[#52606D]"
                    }`}
                  >
                    Donate Items
                  </button>
                  <button
                    type="button"
                    onClick={() => setDonationMode("amount")}
                    className={`py-2 rounded-lg text-sm font-semibold ${
                      donationMode === "amount" ? "bg-[#2D5A4A] text-white" : "text-[#52606D]"
                    }`}
                  >
                    Monetary Support
                  </button>
                </div>

                {!currentUser && (
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="qd-name" className="block text-xs font-semibold text-[#1F2A33]">
                        Your Name *
                      </label>
                      <input
                        id="qd-name"
                        type="text"
                        required
                        value={donorName}
                        onChange={(e) => setDonorName(e.target.value)}
                        placeholder="Full name"
                        className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="qd-phone"
                          className="block text-xs font-semibold text-[#1F2A33]"
                        >
                          Phone Number *
                        </label>
                        <input
                          id="qd-phone"
                          type="tel"
                          required
                          value={donorPhone}
                          onChange={(e) => setDonorPhone(e.target.value)}
                          placeholder="+91 98..."
                          className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="qd-email"
                          className="block text-xs font-semibold text-[#1F2A33]"
                        >
                          Email (Optional)
                        </label>
                        <input
                          id="qd-email"
                          type="email"
                          value={donorEmail}
                          onChange={(e) => setDonorEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {donationMode === "items" ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="qd-res" className="block text-xs font-semibold text-[#1F2A33]">
                        Item Type
                      </label>
                      <select
                        id="qd-res"
                        value={resourceType}
                        onChange={(e) => setResourceType(e.target.value)}
                        className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
                      >
                        {RESOURCE_TYPES.map((rt) => (
                          <option key={rt} value={rt}>
                            {rt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="qd-qty" className="block text-xs font-semibold text-[#1F2A33]">
                        Quantity
                      </label>
                      <input
                        id="qd-qty"
                        type="number"
                        min={1}
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-sm tabular-nums"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="qd-amt" className="block text-xs font-semibold text-[#1F2A33]">
                      Relief Contribution Amount (INR)
                    </label>
                    <input
                      id="qd-amt"
                      type="number"
                      min={100}
                      step={100}
                      value={monetaryAmount}
                      onChange={(e) => setMonetaryAmount(e.target.value)}
                      className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-base font-bold tabular-nums"
                    />
                  </div>
                )}

                {donationMode === "items" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDropoffType("Drop-off")}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-semibold ${
                          dropoffType === "Drop-off"
                            ? "border-[#2D5A4A] bg-[#E8F0EC] text-[#214438]"
                            : "border-[#D8D0BC]"
                        }`}
                      >
                        Drop at Center
                      </button>
                      <button
                        type="button"
                        onClick={() => setDropoffType("Pickup")}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-semibold ${
                          dropoffType === "Pickup"
                            ? "border-[#2D5A4A] bg-[#E8F0EC] text-[#214438]"
                            : "border-[#D8D0BC]"
                        }`}
                      >
                        Request Pickup
                      </button>
                    </div>

                    {dropoffType === "Drop-off" ? (
                      <div>
                        <label
                          htmlFor="qd-center"
                          className="block text-xs font-semibold text-[#1F2A33]"
                        >
                          Select Collection Center
                        </label>
                        <select
                          id="qd-center"
                          value={collectionCenterId}
                          onChange={(e) => setCollectionCenterId(e.target.value)}
                          className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-xs bg-white"
                        >
                          {nearbyCenters.map(({ center, distanceKm }) => (
                            <option key={center._id} value={center._id}>
                              {center.name} ({distanceKm} km from zone)
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label
                          htmlFor="qd-addr"
                          className="block text-xs font-semibold text-[#1F2A33]"
                        >
                          Pickup Address *
                        </label>
                        <input
                          id="qd-addr"
                          type="text"
                          value={pickupAddress}
                          onChange={(e) => setPickupAddress(e.target.value)}
                          placeholder="Street, locality, Belagavi"
                          className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="qd-note" className="block text-xs font-semibold text-[#1F2A33]">
                    Note (Optional)
                  </label>
                  <input
                    id="qd-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Pack details or availability window"
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-[#52606D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={anonymous}
                    onChange={(e) => setAnonymous(e.target.checked)}
                    className="w-4 h-4 accent-[#2D5A4A]"
                  />
                  <span>Hide my name on the public campaign donors list (donate anonymously)</span>
                </label>

                <button
                  type="submit"
                  disabled={submitting || campaign.status === "Closed"}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#D98324] text-white text-base font-bold hover:bg-[#B86D1B] transition-colors min-h-[48px] disabled:opacity-60"
                >
                  {campaign.status === "Closed"
                    ? "Campaign Closed"
                    : submitting
                    ? "Submitting..."
                    : "Confirm Donation"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};
