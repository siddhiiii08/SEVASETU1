import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  FilePlus2,
  Wifi,
  WifiOff,
  RefreshCw,
  Edit3,
  Trash2,
  MapPin,
  Users,
  MessageSquareWarning,
  Download,
  HardDrive,
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { FieldSurveyStatus } from "../../types/models";
import { formatDateTime } from "../../utils/formatters";

function downloadCsvRows(filename: string, rows: Record<string, string | number>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const lines = [
    headers.map(escape).join(","),
    ...rows.map((row) => headers.map((h) => escape(row[h] ?? "")).join(",")),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const MySurveysPage: React.FC = () => {
  const {
    currentVolunteer,
    fieldSurveys,
    beneficiaries,
    isOnline,
    offlineTestMode,
    setOfflineTestMode,
    pendingSyncCount,
    syncPendingSurveys,
    deleteFieldSurvey,
    showToast,
  } = usePortal();

  const [filter, setFilter] = useState<"all" | FieldSurveyStatus>("all");

  const volunteerSurveys = useMemo(() => {
    const mine = currentVolunteer
      ? fieldSurveys.filter((s) => s.volunteerId === currentVolunteer._id)
      : fieldSurveys;
    return mine.length > 0 ? mine : fieldSurveys;
  }, [fieldSurveys, currentVolunteer]);

  const mySurveys = useMemo(() => {
    return volunteerSurveys.filter((s) => (filter === "all" ? true : s.status === filter));
  }, [volunteerSurveys, filter]);

  const deviceStats = useMemo(() => {
    const pendingSync = volunteerSurveys.filter((s) => s.status === "Pending Sync").length;
    const drafts = volunteerSurveys.filter((s) => s.status === "Draft").length;
    const syncedOffline = volunteerSurveys.filter(
      (s) =>
        s.status !== "Pending Sync" &&
        s.status !== "Draft" &&
        (s.collectedOffline || (s.syncedAt && s.syncedAt !== s.createdAt))
    ).length;
    const assistedRegistered = beneficiaries.filter((b) => b.isAssisted).length;
    return { pendingSync, drafts, syncedOffline, assistedRegistered };
  }, [volunteerSurveys, beneficiaries]);

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      volunteerId: currentVolunteer?._id || "volunteer",
      surveys: volunteerSurveys,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sevasetu_offline_field_surveys_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("success", "Offline backup downloaded", "JSON file saved to your device.");
  };

  const handleExportCsv = () => {
    const rows = volunteerSurveys.map((s) => ({
      SurveyID: s._id,
      Status: s.status,
      CollectedOffline: s.collectedOffline || s.status === "Pending Sync" ? "Yes" : "No",
      BeneficiaryType: s.beneficiaryType,
      BeneficiaryName: s.beneficiaryName,
      Village: s.villageName,
      Taluk: s.taluk,
      District: s.district,
      PeopleAffected: s.peopleAffected,
      DurationDays: s.durationDays,
      HouseholdsLogged: s.households.length,
      ItemsNeeded: s.itemsNeeded.map((i) => `${i.quantity} ${i.itemName}`).join("; "),
      Urgency: s.urgency,
      Notes: s.notes || "",
      CreatedAt: s.createdAt,
      SyncedAt: s.syncedAt || "",
    }));
    downloadCsvRows(
      `sevasetu_field_surveys_${new Date().toISOString().slice(0, 10)}.csv`,
      rows
    );
    showToast("success", "CSV exported", "Field survey records exported.");
  };

  return (
    <DashboardLayout
      title="My Field Surveys"
      subtitle="View offline data stored on this device, track sync status, export backups, and review coordinator feedback."
      action={
        <Link
          to="/volunteer/new-survey"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] min-h-[44px]"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>New Field Survey</span>
        </Link>
      }
    >
      {/* Sync Queue & Device Storage Panel */}
      <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                pendingSyncCount > 0 || !isOnline
                  ? "bg-[#FDF3E4] text-[#9A5912]"
                  : "bg-[#E8F0EC] text-[#2D5A4A]"
              }`}
            >
              {isOnline ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
            </div>
            <div>
              <p className="text-base font-bold text-[#1F2A33]">
                {pendingSyncCount > 0
                  ? `${pendingSyncCount} Survey${pendingSyncCount > 1 ? "s" : ""} Collected Offline — Pending Sync`
                  : "All Offline Field Surveys Synced"}
              </p>
              <p className="text-xs text-[#52606D] mt-0.5">
                {isOnline
                  ? "Connection active — offline data is saved locally in browser storage and syncs automatically when reconnecting."
                  : "Offline mode active — surveys, assisted villagers, and new villages are saved safely on this device."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {pendingSyncCount > 0 && isOnline && (
              <button
                type="button"
                onClick={() => void syncPendingSurveys()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D98324] text-white text-xs font-bold hover:bg-[#B86D1B] min-h-[44px]"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Sync Now ({pendingSyncCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setOfflineTestMode(!offlineTestMode)}
              className="px-4 py-2.5 rounded-xl border border-[#D8D0BC] bg-[#FBF7F0] text-xs font-semibold text-[#1F2A33] min-h-[44px]"
            >
              {offlineTestMode ? "Reconnect (Auto-Sync Offline Data)" : "Simulate Offline"}
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-[#EFE9D8] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#2D5A4A]">
              <HardDrive className="w-4 h-4" />
              On-Device Storage:
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#FDF3E4] text-[#7A440B] font-bold tabular-nums">
              {deviceStats.pendingSync} Pending Sync
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#FBF7F0] border border-[#E5DEC9] text-[#1F2A33] font-semibold tabular-nums">
              {deviceStats.drafts} Drafts
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#E8F0EC] text-[#214438] font-semibold tabular-nums">
              {deviceStats.syncedOffline} Synced from Offline
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#FBF7F0] border border-[#E5DEC9] text-[#52606D] font-semibold tabular-nums">
              {deviceStats.assistedRegistered} Assisted Profiles
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D8D0BC] bg-white text-xs font-semibold text-[#1F2A33] hover:bg-[#FBF7F0] min-h-[38px]"
            >
              <Download className="w-3.5 h-3.5 text-[#2D5A4A]" />
              <span>Backup JSON</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D8D0BC] bg-white text-xs font-semibold text-[#1F2A33] hover:bg-[#FBF7F0] min-h-[38px]"
            >
              <Download className="w-3.5 h-3.5 text-[#D98324]" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E5DEC9] rounded-xl">
        {(
          ["all", "Draft", "Pending Sync", "Submitted", "Verified", "Rejected", "Delivered"] as const
        ).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors min-h-[40px] ${
              filter === tab ? "bg-[#2D5A4A] text-white" : "text-[#52606D] hover:text-[#1F2A33]"
            }`}
          >
            {tab === "all" ? "All" : tab}
          </button>
        ))}
      </div>

      {mySurveys.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-10 text-center">
          <p className="text-lg font-semibold text-[#1F2A33]">No surveys match this filter</p>
          <p className="text-sm text-[#52606D] mt-1">
            Tap &ldquo;New Field Survey&rdquo; to interview villagers or institutions and record needs.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {mySurveys.map((srv) => {
            const wasCollectedOffline =
              srv.collectedOffline ||
              (srv.syncedAt && srv.syncedAt.slice(0, 16) !== srv.createdAt.slice(0, 16));
            return (
              <article
                key={srv._id}
                className="bg-white rounded-2xl border border-[#E5DEC9] p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono font-semibold text-[#52606D]">
                        {srv._id} · {srv.beneficiaryType}
                      </p>
                      <h2 className="text-xl font-bold text-[#1F2A33] mt-0.5">
                        {srv.beneficiaryName}
                      </h2>
                      <p className="text-xs text-[#52606D] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#2D5A4A]" />
                        <span>
                          {srv.villageName}, {srv.taluk} · {formatDateTime(srv.createdAt)}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {wasCollectedOffline && srv.status !== "Pending Sync" && srv.status !== "Draft" && (
                        <span className="px-2 py-0.5 rounded-md bg-[#E8F0EC] text-[#214438] text-[11px] font-bold">
                          Synced from Offline
                        </span>
                      )}
                      {srv.urgency !== "Normal" && <StatusBadge status={srv.urgency} />}
                      <StatusBadge status={srv.status} />
                    </div>
                  </div>

                  {srv.status === "Pending Sync" && (
                    <p className="text-xs font-semibold text-[#854D0E] bg-[#FDF3E4] px-3 py-2 rounded-lg border border-[#D98324]/40">
                      Saved offline on this device — queued to auto-sync to NGO coordinators once online.
                    </p>
                  )}

                  {srv.syncedAt && srv.status !== "Pending Sync" && wasCollectedOffline && (
                    <p className="text-xs text-[#2D5A4A] bg-[#E8F0EC]/70 px-3 py-1.5 rounded-lg">
                      Collected offline and synced on {formatDateTime(srv.syncedAt)}.
                    </p>
                  )}

                  <div className="p-3.5 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8] text-xs space-y-1.5">
                    <p className="font-semibold text-[#1F2A33] flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#2D5A4A]" />
                      <span className="tabular-nums">
                        {srv.peopleAffected} people · {srv.durationDays} days
                        {srv.households.length > 0 && ` · ${srv.households.length} households`}
                      </span>
                    </p>
                    <p className="text-[#1F2A33]">
                      <strong>Items:</strong>{" "}
                      {srv.itemsNeeded.map((i) => `${i.quantity} ${i.itemName}`).join(", ")}
                    </p>
                    {srv.notes && <p className="text-[#52606D]">{srv.notes}</p>}
                  </div>

                  {(srv.adminFeedback || srv.rejectionReason) && (
                    <div className="p-3 rounded-xl bg-[#FCECE9] border border-[#B5483A]/30 text-xs text-[#8E2F23] flex items-start gap-2">
                      <MessageSquareWarning className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        <strong>Coordinator Note:</strong> {srv.rejectionReason || srv.adminFeedback}
                      </span>
                    </div>
                  )}

                  {srv.createdRequestIds && srv.createdRequestIds.length > 0 && (
                    <p className="text-xs font-semibold text-[#2D5A4A]">
                      Converted to Request(s):{" "}
                      <span className="font-mono">{srv.createdRequestIds.join(", ")}</span>
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-[#EFE9D8] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {(srv.status === "Draft" || srv.status === "Pending Sync") && (
                      <>
                        <Link
                          to={`/volunteer/new-survey/${srv._id}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2D5A4A] text-white text-xs font-bold hover:bg-[#214438] min-h-[40px]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Draft</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => deleteFieldSurvey(srv._id)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#D8D0BC] text-xs font-semibold text-[#B5483A] hover:bg-[#FCECE9] min-h-[40px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </>
                    )}
                  </div>

                  {srv.photos.length > 0 && (
                    <span className="text-xs text-[#52606D] tabular-nums">
                      {srv.photos.length} photo{srv.photos.length > 1 ? "s" : ""} attached
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
};
