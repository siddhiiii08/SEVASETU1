import React, { useState, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import {
  CheckCircle2,
  XCircle,
  MessageSquarePlus,
  Users,
  MapPin,
  Mic,
  AlertTriangle,
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { Modal } from "../../components/Modal";
import { usePortal } from "../../context/PortalContext";
import { FieldSurvey } from "../../types/models";
import { formatDateTime } from "../../utils/formatters";

const SURVEY_PIN = L.divIcon({
  className: "sevasetu-survey-pin",
  html: `<div style="width:22px;height:22px;border-radius:9999px;background:#2D5A4A;border:3px solid #FFF;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

export const FieldSurveyReviewPage: React.FC = () => {
  const { fieldSurveys, volunteers, users, reviewFieldSurvey } = usePortal();

  const [tab, setTab] = useState<"Submitted" | "All" | "Verified" | "Rejected" | "Delivered">(
    "Submitted"
  );
  const [selectedSurvey, setSelectedSurvey] = useState<FieldSurvey | null>(null);
  const [actionModal, setActionModal] = useState<{
    surveyId: string;
    mode: "reject" | "request_info";
  } | null>(null);
  const [noteInput, setNoteInput] = useState("");

  const getVolunteerInfo = (volunteerId: string) => {
    const vol = volunteers.find((v) => v._id === volunteerId);
    const usr = vol ? users.find((u) => u._id === vol.userId) : null;
    return {
      name: usr?.name || volunteerId,
      phone: usr?.phone || "—",
    };
  };

  const filteredSurveys = useMemo(() => {
    return fieldSurveys.filter((s) => {
      if (tab === "All") return true;
      return s.status === tab;
    });
  }, [fieldSurveys, tab]);

  const submittedCount = fieldSurveys.filter((s) => s.status === "Submitted").length;
  const pendingDeviceSyncCount = fieldSurveys.filter((s) => s.status === "Pending Sync").length;

  const handleConfirmAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionModal) return;
    await reviewFieldSurvey(actionModal.surveyId, actionModal.mode, noteInput.trim());
    setActionModal(null);
    setNoteInput("");
  };

  return (
    <DashboardLayout
      title="Field Survey Review"
      subtitle="Verify needs gathered by volunteers during village and shelter visits, and convert approved surveys into relief requests."
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E5DEC9] rounded-xl">
          {(
            [
              { key: "Submitted", label: `Pending Review (${submittedCount})` },
              { key: "Verified", label: "Verified" },
              { key: "Delivered", label: "Delivered" },
              { key: "Rejected", label: "Rejected" },
              { key: "All", label: "All Surveys" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors min-h-[40px] ${
                tab === item.key ? "bg-[#2D5A4A] text-white" : "text-[#52606D] hover:text-[#1F2A33]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {pendingDeviceSyncCount > 0 && (
          <span className="px-3.5 py-2 rounded-xl bg-[#FDF3E4] border border-[#D98324]/40 text-xs font-semibold text-[#7A440B] tabular-nums">
            {pendingDeviceSyncCount} offline survey{pendingDeviceSyncCount > 1 ? "s" : ""} queued on
            volunteer device (awaiting sync)
          </span>
        )}
      </div>

      {filteredSurveys.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-10 text-center">
          <p className="text-lg font-semibold text-[#1F2A33]">No surveys in this queue</p>
          <p className="text-sm text-[#52606D] mt-1">
            Surveys submitted by field volunteers appear here for verification and conversion.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredSurveys.map((srv) => {
            const vol = getVolunteerInfo(srv.volunteerId);
            const fromOffline =
              srv.collectedOffline ||
              (srv.syncedAt && srv.syncedAt.slice(0, 16) !== srv.createdAt.slice(0, 16));
            return (
              <article
                key={srv._id}
                className="bg-white rounded-2xl border border-[#E5DEC9] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold text-[#52606D]">
                        {srv._id}
                      </span>
                      <span className="text-xs font-semibold text-[#2D5A4A] bg-[#E8F0EC] px-2.5 py-0.5 rounded-md">
                        {srv.beneficiaryType}
                      </span>
                      {fromOffline && (
                        <span className="text-xs font-semibold text-[#7A440B] bg-[#FDF3E4] px-2.5 py-0.5 rounded-md">
                          Collected Offline · Synced
                        </span>
                      )}
                      <span className="text-xs text-[#52606D]">
                        Submitted {formatDateTime(srv.createdAt)} by <strong>{vol.name}</strong> (
                        {vol.phone})
                      </span>
                    </div>
                    <h2 className="text-xl font-bold text-[#1F2A33] mt-1">{srv.beneficiaryName}</h2>
                    <p className="text-sm text-[#52606D] flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-4 h-4 text-[#2D5A4A]" />
                      <span>
                        {srv.villageName}, {srv.taluk}, {srv.district} · Contact:{" "}
                        {srv.contactPerson} ({srv.phone})
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {srv.urgency !== "Normal" && <StatusBadge status={srv.urgency} />}
                    <StatusBadge status={srv.status} />
                  </div>
                </div>

                {/* Summary grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-8 space-y-3">
                    <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8] space-y-2 text-sm">
                      <p className="font-semibold text-[#1F2A33] flex items-center gap-2 tabular-nums">
                        <Users className="w-4 h-4 text-[#2D5A4A]" />
                        <span>
                          {srv.peopleAffected} people affected · {srv.durationDays} days supply
                          {srv.households.length > 0 && ` · ${srv.households.length} households logged`}
                        </span>
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {srv.itemsNeeded.map((i) => (
                          <span
                            key={i.itemName}
                            className="px-3 py-1 rounded-lg bg-white border border-[#D8D0BC] text-xs font-bold tabular-nums"
                          >
                            {i.itemName}: {i.quantity}
                          </span>
                        ))}
                      </div>
                      {srv.situationFlags.length > 0 && (
                        <p className="text-xs font-semibold text-[#8E2F23] flex items-center gap-1.5 pt-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Flags: {srv.situationFlags.join(" · ")}</span>
                        </p>
                      )}
                      {srv.notes && <p className="text-sm text-[#1F2A33] pt-1">{srv.notes}</p>}
                      {srv.voiceTranscript && (
                        <p className="text-xs text-[#52606D] flex items-start gap-1.5 bg-white p-2.5 rounded-lg border border-[#EFE9D8]">
                          <Mic className="w-3.5 h-3.5 text-[#D98324] shrink-0 mt-0.5" />
                          <span>Voice transcript: &ldquo;{srv.voiceTranscript}&rdquo;</span>
                        </p>
                      )}
                    </div>

                    {srv.photos.length > 0 && (
                      <div className="flex flex-wrap gap-2.5">
                        {srv.photos.map((photo, idx) => (
                          <img
                            key={idx}
                            src={photo}
                            alt={`Field survey ${srv._id} attachment ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-28 h-20 object-cover rounded-xl border border-[#D8D0BC]"
                          />
                        ))}
                      </div>
                    )}

                    {srv.createdRequestIds && srv.createdRequestIds.length > 0 && (
                      <p className="text-xs font-bold text-[#2D5A4A]">
                        Converted to Verified Request(s):{" "}
                        <span className="font-mono">{srv.createdRequestIds.join(", ")}</span>
                      </p>
                    )}
                  </div>

                  {/* Mini GPS Map */}
                  <div className="lg:col-span-4 rounded-xl overflow-hidden border border-[#D8D0BC] h-44">
                    <MapContainer
                      center={[srv.latitude, srv.longitude]}
                      zoom={12}
                      scrollWheelZoom={false}
                      className="w-full h-full"
                    >
                      <TileLayer
                        attribution="&copy; OpenStreetMap"
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <Marker position={[srv.latitude, srv.longitude]} icon={SURVEY_PIN}>
                        <Popup>{srv.villageName}</Popup>
                      </Marker>
                    </MapContainer>
                  </div>
                </div>

                {/* Review Actions */}
                <div className="pt-3 border-t border-[#EFE9D8] flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedSurvey(srv)}
                    className="text-xs font-semibold text-[#2D5A4A] hover:underline"
                  >
                    Inspect Household Breakdown ({srv.households.length}) →
                  </button>

                  {srv.status === "Submitted" && (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setNoteInput("");
                          setActionModal({ surveyId: srv._id, mode: "request_info" });
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#D98324] text-[#7A440B] text-xs font-bold hover:bg-[#FDF3E4] min-h-[42px]"
                      >
                        <MessageSquarePlus className="w-4 h-4" />
                        <span>Request More Info</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNoteInput("");
                          setActionModal({ surveyId: srv._id, mode: "reject" });
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#B5483A] text-[#8E2F23] text-xs font-bold hover:bg-[#FCECE9] min-h-[42px]"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Reject</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void reviewFieldSurvey(srv._id, "approve")}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-xs font-bold hover:bg-[#214438] min-h-[42px]"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approve & Convert to Request(s)</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Household Breakdown Modal */}
      <Modal
        isOpen={Boolean(selectedSurvey)}
        onClose={() => setSelectedSurvey(null)}
        title={selectedSurvey?.beneficiaryName || "Survey Details"}
        subtitle={
          selectedSurvey ? `${selectedSurvey._id} · ${selectedSurvey.villageName}` : undefined
        }
      >
        {selectedSurvey && (
          <div className="space-y-4">
            <p className="text-sm text-[#52606D]">
              Consent Confirmed:{" "}
              <strong>{selectedSurvey.consentGiven ? "Yes" : "No"}</strong> · GPS:{" "}
              <span className="font-mono">
                {selectedSurvey.latitude}, {selectedSurvey.longitude}
              </span>
            </p>
            {selectedSurvey.households.length === 0 ? (
              <p className="text-sm text-[#52606D] bg-[#FBF7F0] p-4 rounded-xl border border-[#EFE9D8]">
                Single-group or institutional survey ({selectedSurvey.peopleAffected} people affected).
              </p>
            ) : (
              <div className="divide-y divide-[#EFE9D8] border border-[#E5DEC9] rounded-xl overflow-hidden">
                {selectedSurvey.households.map((hh) => (
                  <div key={hh.id} className="p-3.5 text-sm bg-white">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#1F2A33]">{hh.headName}</span>
                      <span className="text-xs text-[#52606D] tabular-nums">
                        {hh.membersCount} members ({hh.childrenCount} children, {hh.elderlyCount}{" "}
                        elderly)
                      </span>
                    </div>
                    <p className="text-xs text-[#2D5A4A] font-semibold mt-1">
                      Needs: {hh.itemsNeeded.map((i) => `${i.quantity} ${i.itemName}`).join(", ")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reject / Request More Info Modal */}
      <Modal
        isOpen={Boolean(actionModal)}
        onClose={() => setActionModal(null)}
        title={
          actionModal?.mode === "reject"
            ? "Reject Field Survey"
            : "Request More Information from Volunteer"
        }
        subtitle={`Survey ${actionModal?.surveyId || ""}`}
      >
        <form onSubmit={handleConfirmAction} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#1F2A33]">
              {actionModal?.mode === "reject"
                ? "Reason for Rejection *"
                : "What additional details should the volunteer verify? *"}
            </label>
            <textarea
              rows={3}
              required
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder={
                actionModal?.mode === "reject"
                  ? "e.g., Duplicate entry already covered by Ward 2 request"
                  : "e.g., Please confirm exact number of bedridden elders and contact phone"
              }
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-sm"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setActionModal(null)}
              className="px-5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-6 py-2.5 rounded-xl text-white text-sm font-bold ${
                actionModal?.mode === "reject" ? "bg-[#B5483A]" : "bg-[#D98324]"
              }`}
            >
              Send Update
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
