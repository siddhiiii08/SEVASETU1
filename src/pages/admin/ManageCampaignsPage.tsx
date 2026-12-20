import React, { useState } from "react";
import { MapContainer, TileLayer, Circle, Marker, Popup } from "react-leaflet";
import {
  Plus,
  Edit3,
  AlertTriangle,
  MessageSquarePlus,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { Modal } from "../../components/Modal";
import { LeafletMapPicker } from "../../components/LeafletMapPicker";
import { usePortal } from "../../context/PortalContext";
import {
  Campaign,
  CampaignNeededItem,
  CampaignUrgency,
  DisasterType,
  InventoryCategory,
} from "../../types/models";
import { DISASTER_TYPES, INVENTORY_CATEGORIES, formatDate } from "../../utils/formatters";

const BANNER_CHOICES = [
  {
    label: "Flood Relief Boats",
    url: "/src/assets/images/campaign_krishna_floods_1797147298986.jpg",
  },
  {
    label: "Cyclone Shelter Supplies",
    url: "/src/assets/images/campaign_coastal_cyclone_1797147298836.jpg",
  },
  {
    label: "Hill Landslide Outreach",
    url: "/src/assets/images/campaign_ghats_landslide_1797147301597.jpg",
  },
];

export const ManageCampaignsPage: React.FC = () => {
  const { campaigns, requests, donations, addCampaign, editCampaign, postCampaignUpdate } =
    usePortal();

  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(
    campaigns[0] || null
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Campaign form fields
  const [title, setTitle] = useState("");
  const [disasterType, setDisasterType] = useState<DisasterType>("Flood");
  const [area, setArea] = useState("");
  const [latitude, setLatitude] = useState(16.4307);
  const [longitude, setLongitude] = useState(74.6612);
  const [radiusKm, setRadiusKm] = useState(25);
  const [startDate, setStartDate] = useState("2026-12-12");
  const [endDate, setEndDate] = useState("2026-12-31");
  const [urgency, setUrgency] = useState<CampaignUrgency>("Critical");
  const [emergencyMode, setEmergencyMode] = useState(false);
  const [bannerImage, setBannerImage] = useState(BANNER_CHOICES[0].url);
  const [description, setDescription] = useState("");
  const [neededItems, setNeededItems] = useState<CampaignNeededItem[]>([
    { itemName: "Clean Drinking Water", category: "Water", targetQuantity: 1000, receivedQuantity: 0 },
    { itemName: "Woollen Blankets", category: "Blankets", targetQuantity: 500, receivedQuantity: 0 },
  ]);

  // Field update modal
  const [updateTarget, setUpdateTarget] = useState<Campaign | null>(null);
  const [updateTitle, setUpdateTitle] = useState("");
  const [updateMsg, setUpdateMsg] = useState("");

  const openCreateModal = () => {
    setEditingId(null);
    setTitle("");
    setDisasterType("Flood");
    setArea("");
    setLatitude(15.8497);
    setLongitude(74.4977);
    setRadiusKm(20);
    setStartDate("2026-12-12");
    setEndDate("2027-01-10");
    setUrgency("High");
    setEmergencyMode(false);
    setBannerImage(BANNER_CHOICES[0].url);
    setDescription("");
    setNeededItems([
      { itemName: "Drinking Water Cans", category: "Water", targetQuantity: 1000, receivedQuantity: 0 },
      { itemName: "Dry Ration Kits", category: "Food", targetQuantity: 800, receivedQuantity: 0 },
    ]);
    setFormOpen(true);
  };

  const openEditModal = (c: Campaign) => {
    setEditingId(c._id);
    setTitle(c.title);
    setDisasterType(c.disasterType);
    setArea(c.area);
    setLatitude(c.latitude);
    setLongitude(c.longitude);
    setRadiusKm(c.radiusKm);
    setStartDate(c.startDate);
    setEndDate(c.endDate);
    setUrgency(c.urgency);
    setEmergencyMode(c.emergencyMode);
    setBannerImage(c.bannerImage);
    setDescription(c.description);
    setNeededItems(c.neededItems);
    setFormOpen(true);
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !area.trim() || !description.trim()) return;

    if (editingId) {
      await editCampaign(editingId, {
        title: title.trim(),
        disasterType,
        area: area.trim(),
        latitude,
        longitude,
        radiusKm,
        startDate,
        endDate,
        urgency,
        emergencyMode,
        bannerImage,
        description: description.trim(),
        neededItems,
      });
    } else {
      const created = await addCampaign({
        title: title.trim(),
        disasterType,
        area: area.trim(),
        latitude,
        longitude,
        radiusKm,
        startDate,
        endDate,
        urgency,
        emergencyMode,
        bannerImage,
        description: description.trim(),
        neededItems,
        status: "Active",
      });
      setSelectedCampaign(created);
    }
    setFormOpen(false);
  };

  const handlePostUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateTarget || !updateTitle.trim() || !updateMsg.trim()) return;
    postCampaignUpdate(updateTarget._id, updateTitle.trim(), updateMsg.trim());
    setUpdateTarget(null);
    setUpdateTitle("");
    setUpdateMsg("");
  };

  const activeDetail =
    campaigns.find((c) => c._id === selectedCampaign?._id) || campaigns[0] || null;

  const linkedRequests = activeDetail
    ? requests.filter((r) => r.campaignId === activeDetail._id)
    : [];
  const fulfilledRequests = linkedRequests.filter((r) => r.status === "Delivered").length;
  const linkedDonations = activeDetail
    ? donations.filter((d) => d.campaignId === activeDetail._id)
    : [];

  return (
    <DashboardLayout
      title="Disaster & Emergency Campaigns"
      subtitle="Create campaigns, toggle site-wide Emergency Mode, monitor item targets, and post field updates."
      action={
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Campaign</span>
        </button>
      }
    >
      {/* Campaign selector cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {campaigns.map((c) => {
          const isSelected = activeDetail?._id === c._id;
          return (
            <div
              key={c._id}
              className={`rounded-2xl border p-5 bg-white transition-colors flex flex-col justify-between gap-4 ${
                isSelected ? "border-[#2D5A4A] ring-2 ring-[#2D5A4A]/20" : "border-[#E5DEC9]"
              }`}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge status={c.urgency} />
                  <StatusBadge status={c.status} />
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCampaign(c)}
                  className="text-left block w-full"
                >
                  <h2 className="text-lg font-bold text-[#1F2A33] hover:text-[#2D5A4A]">
                    {c.title}
                  </h2>
                </button>
                <p className="text-xs text-[#52606D]">
                  {c.disasterType} · {c.area}
                </p>
                {c.emergencyMode && (
                  <p className="text-xs font-bold text-[#B5483A] inline-flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    Site-wide Emergency Banner Active
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[#EFE9D8] flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(c)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D0BC] text-xs font-semibold hover:bg-[#FBF7F0]"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => editCampaign(c._id, { emergencyMode: !c.emergencyMode })}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                    c.emergencyMode
                      ? "bg-[#FCECE9] border-[#B5483A]/40 text-[#8E2F23]"
                      : "bg-[#FBF7F0] border-[#D8D0BC] text-[#1F2A33]"
                  }`}
                >
                  {c.emergencyMode ? "Disable Emergency" : "Emergency Mode"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    editCampaign(c._id, {
                      status: c.status === "Active" ? "Closed" : "Active",
                      emergencyMode: c.status === "Active" ? false : c.emergencyMode,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D0BC] text-xs font-semibold hover:bg-[#FBF7F0]"
                >
                  {c.status === "Active" ? (
                    <>
                      <XCircle className="w-3.5 h-3.5 text-[#B5483A]" aria-hidden="true" />
                      <span>Close</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2D5A4A]" aria-hidden="true" />
                      <span>Reopen</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Campaign Dashboard */}
      {activeDetail && (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EFE9D8]">
            <div>
              <p className="text-xs font-mono font-semibold text-[#52606D]">{activeDetail._id}</p>
              <h2 className="text-2xl font-bold text-[#1F2A33]">
                {activeDetail.title} — Campaign Dashboard
              </h2>
              <p className="text-xs text-[#52606D] mt-0.5">
                {formatDate(activeDetail.startDate)} to {formatDate(activeDetail.endDate)} · Radius{" "}
                {activeDetail.radiusKm} km
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUpdateTarget(activeDetail)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FDF3E4] border border-[#D98324] text-[#7A440B] text-sm font-semibold hover:bg-[#FBE6C5]"
            >
              <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
              <span>Post Field Update</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8]">
              <p className="text-xs text-[#52606D]">Donations Received</p>
              <p className="text-2xl font-bold text-[#2D5A4A] tabular-nums mt-1">
                {linkedDonations.length}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8]">
              <p className="text-xs text-[#52606D]">Requests Received</p>
              <p className="text-2xl font-bold text-[#1F2A33] tabular-nums mt-1">
                {linkedRequests.length}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8]">
              <p className="text-xs text-[#52606D]">Requests Fulfilled</p>
              <p className="text-2xl font-bold text-[#2D5A4A] tabular-nums mt-1">
                {fulfilledRequests}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8]">
              <p className="text-xs text-[#52606D]">Volunteers Assigned</p>
              <p className="text-2xl font-bold text-[#D98324] tabular-nums mt-1">
                {activeDetail.volunteersAssigned.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 space-y-4">
              <h3 className="text-lg font-bold text-[#1F2A33]">Donations Received vs Target</h3>
              {activeDetail.neededItems.map((ni) => {
                const pct = Math.min(
                  100,
                  Math.round((ni.receivedQuantity / (ni.targetQuantity || 1)) * 100)
                );
                return (
                  <div key={ni.itemName} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold">{ni.itemName}</span>
                      <span className="font-mono text-xs tabular-nums text-[#52606D]">
                        {ni.receivedQuantity} / {ni.targetQuantity} ({pct}%)
                      </span>
                    </div>
                    <div className="h-3 rounded-full bg-[#F4EFE4] overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full bg-[#2D5A4A] rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-6">
              <h3 className="text-lg font-bold text-[#1F2A33] mb-3">Affected Area Map</h3>
              <div className="rounded-xl overflow-hidden border border-[#D8D0BC] h-64">
                <MapContainer
                  key={activeDetail._id}
                  center={[activeDetail.latitude, activeDetail.longitude]}
                  zoom={10}
                  scrollWheelZoom={false}
                  className="w-full h-full"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <Circle
                    center={[activeDetail.latitude, activeDetail.longitude]}
                    radius={activeDetail.radiusKm * 1000}
                    pathOptions={{ color: "#B5483A", fillColor: "#B5483A", fillOpacity: 0.16 }}
                  />
                  <Marker position={[activeDetail.latitude, activeDetail.longitude]}>
                    <Popup>{activeDetail.title}</Popup>
                  </Marker>
                </MapContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Campaign Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? "Edit Disaster Campaign" : "Create New Disaster Campaign"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveCampaign} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="camp-title" className="block text-xs font-semibold text-[#1F2A33]">
                Campaign Title *
              </label>
              <input
                id="camp-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Gokak Monsoon Flood Relief"
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label htmlFor="camp-type" className="block text-xs font-semibold text-[#1F2A33]">
                Disaster Type *
              </label>
              <select
                id="camp-type"
                value={disasterType}
                onChange={(e) => setDisasterType(e.target.value as DisasterType)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
              >
                {DISASTER_TYPES.map((dt) => (
                  <option key={dt} value={dt}>
                    {dt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="camp-area" className="block text-xs font-semibold text-[#1F2A33]">
                Affected Area (District / State) *
              </label>
              <input
                id="camp-area"
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g., Gokak & Ghataprabha Basin, Belagavi"
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label htmlFor="camp-rad" className="block text-xs font-semibold text-[#1F2A33]">
                Impact Radius (km)
              </label>
              <input
                id="camp-rad"
                type="number"
                min={2}
                max={250}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value) || 10)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="camp-start" className="block text-xs font-semibold text-[#1F2A33]">
                Start Date
              </label>
              <input
                id="camp-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label htmlFor="camp-end" className="block text-xs font-semibold text-[#1F2A33]">
                End Date
              </label>
              <input
                id="camp-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label htmlFor="camp-urg" className="block text-xs font-semibold text-[#1F2A33]">
                Urgency Level
              </label>
              <select
                id="camp-urg"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as CampaignUrgency)}
                className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="camp-desc" className="block text-xs font-semibold text-[#1F2A33]">
              Situation Description *
            </label>
            <textarea
              id="camp-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
            />
          </div>

          {/* Needed Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1F2A33]">
                Needed Items & Target Quantities
              </span>
              <button
                type="button"
                onClick={() =>
                  setNeededItems((prev) => [
                    ...prev,
                    {
                      itemName: "First Aid Kits",
                      category: "Medicines",
                      targetQuantity: 300,
                      receivedQuantity: 0,
                    },
                  ])
                }
                className="text-xs font-semibold text-[#2D5A4A] hover:underline"
              >
                + Add Needed Item
              </button>
            </div>
            {neededItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <input
                  type="text"
                  value={item.itemName}
                  onChange={(e) =>
                    setNeededItems((prev) =>
                      prev.map((ni, i) => (i === idx ? { ...ni, itemName: e.target.value } : ni))
                    )
                  }
                  placeholder="Item name"
                  className="col-span-5 px-3 py-2 rounded-lg border border-[#D8D0BC] text-xs"
                />
                <select
                  value={item.category}
                  onChange={(e) =>
                    setNeededItems((prev) =>
                      prev.map((ni, i) =>
                        i === idx
                          ? { ...ni, category: e.target.value as InventoryCategory }
                          : ni
                      )
                    )
                  }
                  className="col-span-4 px-2 py-2 rounded-lg border border-[#D8D0BC] text-xs bg-white"
                >
                  {INVENTORY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={item.targetQuantity}
                  onChange={(e) =>
                    setNeededItems((prev) =>
                      prev.map((ni, i) =>
                        i === idx
                          ? { ...ni, targetQuantity: Math.max(1, Number(e.target.value) || 1) }
                          : ni
                      )
                    )
                  }
                  className="col-span-3 px-2.5 py-2 rounded-lg border border-[#D8D0BC] text-xs tabular-nums"
                />
              </div>
            ))}
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#1F2A33] mb-1.5">
              Pin Affected Center on Map
            </span>
            <LeafletMapPicker
              latitude={latitude}
              longitude={longitude}
              address={area}
              radiusKm={radiusKm}
              onChange={(c) => {
                setLatitude(c.latitude);
                setLongitude(c.longitude);
              }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label htmlFor="camp-banner" className="block text-xs font-semibold text-[#1F2A33]">
                Banner Photo
              </label>
              <select
                id="camp-banner"
                value={bannerImage}
                onChange={(e) => setBannerImage(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-xs bg-white"
              >
                {BANNER_CHOICES.map((b) => (
                  <option key={b.url} value={b.url}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-[#8E2F23] pt-4 cursor-pointer">
              <input
                type="checkbox"
                checked={emergencyMode}
                onChange={(e) => setEmergencyMode(e.target.checked)}
                className="w-4 h-4 accent-[#B5483A]"
              />
              <span>Activate Red Emergency Banner</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-bold"
            >
              {editingId ? "Save Changes" : "Launch Campaign"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Post Field Update Modal */}
      <Modal
        isOpen={Boolean(updateTarget)}
        onClose={() => setUpdateTarget(null)}
        title="Post Campaign Field Update"
        subtitle={updateTarget?.title}
      >
        <form onSubmit={handlePostUpdate} className="space-y-4">
          <div>
            <label htmlFor="upd-title" className="block text-xs font-semibold text-[#1F2A33]">
              Update Headline *
            </label>
            <input
              id="upd-title"
              type="text"
              required
              value={updateTitle}
              onChange={(e) => setUpdateTitle(e.target.value)}
              placeholder="e.g., 300 Water Cans Delivered to Athani Shelter"
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
            />
          </div>
          <div>
            <label htmlFor="upd-msg" className="block text-xs font-semibold text-[#1F2A33]">
              Details *
            </label>
            <textarea
              id="upd-msg"
              rows={3}
              required
              value={updateMsg}
              onChange={(e) => setUpdateMsg(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setUpdateTarget(null)}
              className="px-4 py-2.5 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold"
            >
              Publish Update
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
