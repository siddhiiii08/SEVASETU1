import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Eye, Check, X, Share2, Mic, AlertTriangle } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { DataTable, Column } from "../../components/DataTable";
import { StatusBadge } from "../../components/StatusBadge";
import { Modal } from "../../components/Modal";
import { usePortal } from "../../context/PortalContext";
import { HelpRequest } from "../../types/models";
import {
  BENEFICIARY_TYPES,
  formatDate,
  formatDateTime,
  RESOURCE_TYPES,
} from "../../utils/formatters";

export const ManageRequestsPage: React.FC = () => {
  const { requests, beneficiaries, campaigns, approveRequest, rejectRequest } = usePortal();
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [resourceFilter, setResourceFilter] = useState("All");
  const [beneficiaryTypeFilter, setBeneficiaryTypeFilter] = useState("All");

  const [detailReq, setDetailReq] = useState<HelpRequest | null>(null);
  const [rejectTarget, setRejectTarget] = useState<HelpRequest | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Sort Critical / disaster / priority requests to the top of the admin queue
  const filtered = useMemo(() => {
    return requests
      .filter((r) => (statusFilter === "All" ? true : r.status === statusFilter))
      .filter((r) => (resourceFilter === "All" ? true : r.resourceType === resourceFilter))
      .filter((r) => {
        if (beneficiaryTypeFilter === "All") return true;
        const ben = beneficiaries.find((b) => b._id === r.beneficiaryId);
        return ben?.beneficiaryType === beneficiaryTypeFilter;
      })
      .filter((r) => {
        if (!search.trim()) return true;
        const ben = beneficiaries.find((b) => b._id === r.beneficiaryId);
        const q = search.toLowerCase();
        return (
          r._id.toLowerCase().includes(q) ||
          r.resourceType.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q) ||
          (ben?.beneficiaryName.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => {
        const score = (r: HelpRequest) =>
          r.urgency === "Critical" ? 3 : r.campaignId || r.isPriority ? 2 : r.urgency === "Urgent" ? 1 : 0;
        const diff = score(b) - score(a);
        if (diff !== 0) return diff;
        return b.requestDate.localeCompare(a.requestDate);
      });
  }, [requests, beneficiaries, statusFilter, resourceFilter, beneficiaryTypeFilter, search]);

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || !rejectReason.trim()) return;
    await rejectRequest(rejectTarget._id, rejectReason.trim());
    setRejectTarget(null);
    setRejectReason("");
  };

  const columns: Column<HelpRequest>[] = [
    {
      key: "id",
      header: "Request ID",
      render: (r) => {
        const camp = r.campaignId ? campaigns.find((c) => c._id === r.campaignId) : null;
        return (
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono font-semibold text-[#2D5A4A]">{r._id}</span>
              {(r.campaignId || r.isPriority) && <StatusBadge status="Priority" />}
              {r.submittedVia === "Volunteer Field Visit" && (
                <StatusBadge status="Field Verified" />
              )}
            </div>
            {camp && (
              <p className="text-[11px] font-semibold text-[#8E2F23] mt-0.5 truncate max-w-[170px]">
                {camp.title}
              </p>
            )}
            <p className="text-xs text-[#52606D] tabular-nums">{formatDate(r.requestDate)}</p>
          </div>
        );
      },
    },
    {
      key: "beneficiary",
      header: "Beneficiary",
      render: (r) => {
        const ben = beneficiaries.find((b) => b._id === r.beneficiaryId);
        return (
          <div>
            {ben ? (
              <Link
                to={`/admin/beneficiaries/${ben._id}`}
                className="font-semibold text-[#1F2A33] hover:text-[#2D5A4A] hover:underline"
              >
                {ben.beneficiaryName}
              </Link>
            ) : (
              <p className="font-semibold text-[#1F2A33]">—</p>
            )}
            <p className="text-xs text-[#52606D]">{ben?.beneficiaryType}</p>
          </div>
        );
      },
    },
    {
      key: "item",
      header: "Resource & Qty",
      render: (r) => (
        <div>
          <p className="font-semibold text-[#1F2A33]">
            {r.resourceType} · <span className="tabular-nums">{r.quantity}</span>
          </p>
          {(r.peopleToServe || r.durationDays) && (
            <p className="text-[11px] text-[#2D5A4A] font-semibold tabular-nums">
              {r.peopleToServe ? `${r.peopleToServe} people` : ""}
              {r.durationDays ? ` · ${r.durationDays} days` : ""}
            </p>
          )}
          <p className="text-xs text-[#52606D] max-w-[200px] truncate">{r.location}</p>
        </div>
      ),
    },
    {
      key: "urgency",
      header: "Urgency",
      render: (r) => <StatusBadge status={r.urgency} />,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDetailReq(r)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D0BC] text-xs font-semibold hover:bg-[#FBF7F0]"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>View</span>
          </button>

          {r.status === "Pending" && (
            <>
              <button
                type="button"
                onClick={() => approveRequest(r._id)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2D5A4A] text-white text-xs font-semibold hover:bg-[#214438]"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Approve</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRejectTarget(r);
                  setRejectReason("");
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FCECE9] border border-[#B5483A]/40 text-[#8E2F23] text-xs font-semibold hover:bg-[#F7D7D2]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reject</span>
              </button>
            </>
          )}

          {r.status === "Approved" && (
            <button
              type="button"
              onClick={() => navigate(`/admin/allocate?requestId=${r._id}`)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#D98324] text-white text-xs font-semibold hover:bg-[#B86D1B]"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Allocate</span>
            </button>
          )}
        </div>
      ),
    },
  ];

  const detailBeneficiary = detailReq
    ? beneficiaries.find((b) => b._id === detailReq.beneficiaryId)
    : null;

  return (
    <DashboardLayout
      title="Manage Requests"
      subtitle="Priority disaster and field-verified requests are surfaced at the top of the verification queue."
    >
      <div className="bg-white rounded-xl border border-[#E5DEC9] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#52606D] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search requests"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, beneficiary, location..."
            className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
          />
        </div>

        <select
          aria-label="Filter by beneficiary type"
          value={beneficiaryTypeFilter}
          onChange={(e) => setBeneficiaryTypeFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
        >
          <option value="All">All Beneficiary Types</option>
          {BENEFICIARY_TYPES.map((bt) => (
            <option key={bt} value={bt}>
              {bt}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Delivered">Delivered</option>
          <option value="Rejected">Rejected</option>
        </select>

        <select
          aria-label="Filter by resource"
          value={resourceFilter}
          onChange={(e) => setResourceFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
        >
          <option value="All">All Essentials</option>
          {RESOURCE_TYPES.map((rt) => (
            <option key={rt} value={rt}>
              {rt}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        keyExtractor={(r) => r._id}
        emptyTitle="No requests match your filters"
        rowHighlight={(r) => (r.campaignId && r.status === "Pending" ? "bg-[#FCECE9]/45" : "")}
      />

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(detailReq)}
        onClose={() => setDetailReq(null)}
        title={detailReq ? `Request ${detailReq._id}` : ""}
        subtitle={
          detailBeneficiary
            ? `${detailBeneficiary.beneficiaryName} (${detailBeneficiary.beneficiaryType})`
            : undefined
        }
      >
        {detailReq && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={detailReq.status} size="md" />
              <StatusBadge status={detailReq.urgency} size="md" />
              {detailReq.isPriority && <StatusBadge status="Priority" size="md" />}
              {detailReq.submittedVia === "Volunteer Field Visit" && (
                <StatusBadge status="Field Verified" size="md" />
              )}
              {detailReq.voiceInputUsed && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FDF3E4] border border-[#D98324]/30 text-xs font-semibold text-[#7A440B]">
                  <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                  Voice-converted text
                </span>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8] space-y-2">
              <p>
                <span className="font-semibold">Resource:</span> {detailReq.resourceType} (
                {detailReq.quantity} units)
                {detailReq.peopleToServe ? ` · Serves ${detailReq.peopleToServe} people` : ""}
                {detailReq.durationDays ? ` for ${detailReq.durationDays} days` : ""}
              </p>
              <p>
                <span className="font-semibold">Location:</span> {detailReq.location} (
                <span className="font-mono text-xs">
                  {detailReq.latitude}° N, {detailReq.longitude}° E
                </span>
                )
              </p>
              <p>
                <span className="font-semibold">Contact:</span>{" "}
                {detailBeneficiary?.contactNumber || "—"}
              </p>
              <p>
                <span className="font-semibold">Description / Voice Note:</span>{" "}
                {detailReq.description}
              </p>
              {detailReq.situationFlags && detailReq.situationFlags.length > 0 && (
                <p className="text-xs font-semibold text-[#8E2F23] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Situation Flags: {detailReq.situationFlags.join(", ")}</span>
                </p>
              )}
              {detailReq.situationNotes && (
                <p className="text-xs text-[#52606D]">
                  <span className="font-semibold">Field Notes:</span> {detailReq.situationNotes}
                </p>
              )}
              {detailReq.rejectionReason && (
                <p className="text-[#8E2F23]">
                  <span className="font-semibold">Rejection Reason:</span>{" "}
                  {detailReq.rejectionReason}
                </p>
              )}
            </div>

            {detailReq.photos && detailReq.photos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {detailReq.photos.map((photo, idx) => (
                  <img
                    key={idx}
                    src={photo}
                    alt={`Request attachment ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-28 h-20 object-cover rounded-xl border border-[#D8D0BC]"
                  />
                ))}
              </div>
            )}

            <div>
              <h3 className="font-semibold text-[#1F2A33] mb-2">Timeline History</h3>
              <ul className="space-y-1.5 text-xs text-[#52606D] font-mono tabular-nums">
                <li>Submitted: {formatDateTime(detailReq.timeline.submitted)}</li>
                <li>Verified: {formatDateTime(detailReq.timeline.verified)}</li>
                <li>Allocated: {formatDateTime(detailReq.timeline.allocated)}</li>
                <li>Out for Delivery: {formatDateTime(detailReq.timeline.outForDelivery)}</li>
                <li>Delivered: {formatDateTime(detailReq.timeline.delivered)}</li>
              </ul>
            </div>

            <div className="pt-3 border-t border-[#EFE9D8] flex flex-wrap justify-between gap-3">
              {detailBeneficiary && (
                <Link
                  to={`/admin/beneficiaries/${detailBeneficiary._id}`}
                  className="px-4 py-2 rounded-xl border border-[#2D5A4A] text-[#2D5A4A] font-semibold text-xs flex items-center"
                >
                  Open Beneficiary Profile →
                </Link>
              )}
              <div className="flex gap-2 ml-auto">
                {detailReq.status === "Pending" && (
                  <button
                    type="button"
                    onClick={async () => {
                      await approveRequest(detailReq._id);
                      setDetailReq(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#2D5A4A] text-white font-semibold"
                  >
                    Approve Request
                  </button>
                )}
                {detailReq.status === "Approved" && (
                  <button
                    type="button"
                    onClick={() => {
                      const id = detailReq._id;
                      setDetailReq(null);
                      navigate(`/admin/allocate?requestId=${id}`);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#D98324] text-white font-semibold"
                  >
                    Proceed to Allocate
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDetailReq(null)}
                  className="px-4 py-2 rounded-xl border border-[#D8D0BC] font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject Request ${rejectTarget?._id || ""}`}
        subtitle="Provide a clear reason so the beneficiary receives helpful guidance."
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <div>
            <label htmlFor="reject-reason" className="block text-sm font-semibold text-[#1F2A33]">
              Rejection Reason *
            </label>
            <textarea
              id="reject-reason"
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g., Duplicate entry or outside current supply guidelines..."
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-sm"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="px-4 py-2.5 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#B5483A] text-white text-sm font-semibold"
            >
              Confirm Rejection
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
