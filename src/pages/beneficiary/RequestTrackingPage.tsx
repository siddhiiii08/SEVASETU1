import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { Stepper } from "../../components/Stepper";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { formatDateTime } from "../../utils/formatters";
import { MapPin, Calendar, Package } from "lucide-react";

export const RequestTrackingPage: React.FC = () => {
  const { requestId } = useParams<{ requestId?: string }>();
  const navigate = useNavigate();
  const { currentBeneficiary, requests, distributions, volunteers, users } = usePortal();

  const myRequests = requests.filter((r) => r.beneficiaryId === currentBeneficiary?._id);
  const [selectedId, setSelectedId] = useState<string>(
    requestId || myRequests[0]?._id || ""
  );

  useEffect(() => {
    if (requestId) {
      setSelectedId(requestId);
    } else if (!selectedId && myRequests[0]) {
      setSelectedId(myRequests[0]._id);
    }
  }, [requestId, myRequests, selectedId]);

  const activeRequest =
    myRequests.find((r) => r._id === selectedId) || myRequests[0] || null;

  const activeDistribution = activeRequest
    ? distributions.find((d) => d.requestId === activeRequest._id)
    : null;
  const assignedVol = activeDistribution
    ? volunteers.find((v) => v._id === activeDistribution.volunteerId)
    : null;
  const volUser = assignedVol
    ? users.find((u) => u._id === assignedVol.userId)
    : null;

  return (
    <DashboardLayout
      title="Track Request Progress"
      subtitle="Follow your request step by step from submission to doorstep delivery."
    >
      {myRequests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-10 text-center">
          <p className="text-lg font-semibold text-[#1F2A33]">You have no requests to track yet</p>
          <Link
            to="/beneficiary/new-request"
            className="mt-4 inline-block px-6 py-3 rounded-xl bg-[#2D5A4A] text-white font-semibold"
          >
            Submit Your First Request
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Request selector */}
          <div className="bg-white rounded-xl border border-[#E5DEC9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label htmlFor="track-select" className="text-sm font-semibold text-[#1F2A33]">
              Select Request to Track:
            </label>
            <select
              id="track-select"
              value={activeRequest?._id || ""}
              onChange={(e) => {
                setSelectedId(e.target.value);
                navigate(`/beneficiary/track/${e.target.value}`);
              }}
              className="px-4 py-2.5 rounded-xl border border-[#D8D0BC] bg-[#FBF7F0] text-sm font-semibold min-w-[260px]"
            >
              {myRequests.map((r) => (
                <option key={r._id} value={r._id}>
                  {r._id} — {r.resourceType} ({r.status})
                </option>
              ))}
            </select>
          </div>

          {activeRequest && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Timeline Stepper */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5DEC9] p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-[#EFE9D8]">
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#52606D]">
                      {activeRequest._id}
                    </p>
                    <h2 className="text-2xl font-bold text-[#1F2A33] mt-0.5">
                      Delivery Timeline
                    </h2>
                  </div>
                  <StatusBadge status={activeRequest.status} size="md" />
                </div>

                <Stepper
                  timeline={activeRequest.timeline}
                  status={activeRequest.status}
                  volunteerName={volUser?.name || null}
                  volunteerPhone={volUser?.phone || null}
                />

                {activeRequest.rejectionReason && (
                  <div className="mt-5 p-4 rounded-xl bg-[#FCECE9] border border-[#B5483A]/30">
                    <p className="text-xs font-semibold text-[#8E2F23]">Coordinator Note</p>
                    <p className="text-sm text-[#7A271D] mt-1">{activeRequest.rejectionReason}</p>
                  </div>
                )}
              </div>

              {/* Request Details Summary */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-5">
                <h2 className="text-xl font-bold text-[#1F2A33]">Request Details</h2>

                <div className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <Package className="w-5 h-5 text-[#2D5A4A] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-xs text-[#52606D]">Requested Essential</p>
                      <p className="text-base font-semibold text-[#1F2A33]">
                        {activeRequest.resourceType} · {activeRequest.quantity} units
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Calendar className="w-5 h-5 text-[#2D5A4A] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-xs text-[#52606D]">Submitted On</p>
                      <p className="font-medium text-[#1F2A33] tabular-nums">
                        {formatDateTime(activeRequest.requestDate)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-[#2D5A4A] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-xs text-[#52606D]">Delivery Location</p>
                      <p className="font-medium text-[#1F2A33]">{activeRequest.location}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EFE9D8]">
                    <p className="text-xs text-[#52606D]">Description</p>
                    <p className="mt-1 text-[#1F2A33] leading-relaxed">
                      {activeRequest.description}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};
