import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, MapPin } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { calculateDistanceKm } from "../../utils/geo";
import { CollectionCenter } from "../../types/models";

export const AllocateResourcesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const preselectedId = searchParams.get("requestId") || "";

  const {
    requests,
    beneficiaries,
    inventory,
    collectionCenters,
    volunteers,
    users,
    allocateToRequest,
  } = usePortal();

  const approvedRequests = useMemo(
    () => requests.filter((r) => r.status === "Approved"),
    [requests]
  );

  const [selectedRequestId, setSelectedRequestId] = useState(
    preselectedId || approvedRequests[0]?._id || ""
  );
  const selectedRequest = approvedRequests.find((r) => r._id === selectedRequestId) || null;

  const matchingInventory = useMemo(() => {
    if (!selectedRequest) return inventory;
    const exact = inventory.filter(
      (i) =>
        i.resourceType === selectedRequest.resourceType ||
        (selectedRequest.resourceType === "Drinking Water" && i.category === "Water")
    );
    const list = exact.length > 0 ? exact : inventory;
    return [...list].sort((a, b) => {
      const ca = collectionCenters.find((c) => c._id === a.collectionCenterId);
      const cb = collectionCenters.find((c) => c._id === b.collectionCenterId);
      if (!ca || !cb) return 0;
      const da = calculateDistanceKm(
        selectedRequest.latitude,
        selectedRequest.longitude,
        ca.latitude,
        ca.longitude
      );
      const db = calculateDistanceKm(
        selectedRequest.latitude,
        selectedRequest.longitude,
        cb.latitude,
        cb.longitude
      );
      return da - db;
    });
  }, [inventory, selectedRequest, collectionCenters]);

  const [selectedItemId, setSelectedItemId] = useState(matchingInventory[0]?._id || "");
  const [quantity, setQuantity] = useState<number>(selectedRequest?.quantity || 1);
  const [selectedVolunteerId, setSelectedVolunteerId] = useState(volunteers[0]?._id || "");
  const [errorMsg, setErrorMsg] = useState("");
  const [suggestedCenter, setSuggestedCenter] = useState<{
    center: CollectionCenter;
    distanceKm: number;
    available: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (preselectedId) {
      setSelectedRequestId(preselectedId);
    }
  }, [preselectedId]);

  useEffect(() => {
    if (selectedRequest) {
      setQuantity(selectedRequest.quantity);
      if (matchingInventory[0]) setSelectedItemId(matchingInventory[0]._id);
    }
  }, [selectedRequest, matchingInventory]);

  // Rank volunteers by proximity to selected request
  const rankedVolunteers = useMemo(() => {
    return volunteers
      .map((vol) => {
        const u = users.find((usr) => usr._id === vol.userId);
        const km =
          selectedRequest && u
            ? calculateDistanceKm(
                selectedRequest.latitude,
                selectedRequest.longitude,
                u.latitude,
                u.longitude
              )
            : 0;
        return { vol, user: u, km };
      })
      .sort((a, b) => a.km - b.km);
  }, [volunteers, users, selectedRequest]);

  const activeInvItem = inventory.find((i) => i._id === selectedItemId) || null;
  const stockInsufficient = activeInvItem ? quantity > activeInvItem.availableQuantity : false;

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuggestedCenter(null);
    if (!selectedRequestId || !selectedItemId || !selectedVolunteerId) {
      setErrorMsg("Please select an approved request, inventory item, and volunteer.");
      return;
    }

    setSubmitting(true);
    const res = await allocateToRequest({
      requestId: selectedRequestId,
      inventoryItemId: selectedItemId,
      quantity,
      volunteerId: selectedVolunteerId,
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || "Allocation failed.");
      if (res.suggestedCenter) setSuggestedCenter(res.suggestedCenter);
    } else {
      navigate("/admin/distributions");
    }
  };

  return (
    <DashboardLayout
      title="Allocate Resources"
      subtitle="Match approved requests with the nearest collection center stock and closest volunteer."
    >
      {approvedRequests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-10 text-center">
          <CheckCircle2 className="w-10 h-10 text-[#2D5A4A] mx-auto" aria-hidden="true" />
          <p className="mt-3 text-lg font-semibold text-[#1F2A33]">
            No approved requests awaiting allocation
          </p>
          <p className="text-sm text-[#52606D] mt-1">
            Approve pending requests in Manage Requests first.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleAllocate}
          className="max-w-3xl bg-white rounded-2xl border border-[#E5DEC9] p-6 sm:p-8 space-y-6"
        >
          {errorMsg && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-[#FCECE9] border border-[#B5483A]/40 text-sm text-[#8E2F23] space-y-2"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
              {suggestedCenter && (
                <button
                  type="button"
                  onClick={() => {
                    const altItem = inventory.find(
                      (i) =>
                        i.collectionCenterId === suggestedCenter.center._id &&
                        i.availableQuantity >= quantity
                    );
                    if (altItem) {
                      setSelectedItemId(altItem._id);
                      setErrorMsg("");
                      setSuggestedCenter(null);
                    }
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#2D5A4A] text-white text-xs font-semibold"
                >
                  Switch to {suggestedCenter.center.name} ({suggestedCenter.distanceKm} km)
                </button>
              )}
            </div>
          )}

          {/* 1. Pick Approved Request */}
          <div>
            <label htmlFor="alloc-req" className="block text-sm font-semibold text-[#1F2A33]">
              1. Select Approved Request *
            </label>
            <select
              id="alloc-req"
              value={selectedRequestId}
              onChange={(e) => setSelectedRequestId(e.target.value)}
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base"
            >
              {approvedRequests.map((req) => {
                const ben = beneficiaries.find((b) => b._id === req.beneficiaryId);
                return (
                  <option key={req._id} value={req._id}>
                    {req._id} — {ben?.beneficiaryName} ({req.resourceType}: {req.quantity} needed)
                  </option>
                );
              })}
            </select>

            {selectedRequest && (
              <div className="mt-3 p-4 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8] flex flex-wrap items-center justify-between gap-2 text-sm">
                <div>
                  <p className="font-semibold text-[#1F2A33] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#2D5A4A]" aria-hidden="true" />
                    {selectedRequest.location}
                  </p>
                  <p className="text-xs text-[#52606D] mt-0.5">{selectedRequest.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  {selectedRequest.isPriority && <StatusBadge status="Priority" />}
                  <StatusBadge status={selectedRequest.urgency} />
                </div>
              </div>
            )}
          </div>

          {/* 2. Inventory Item sorted by nearest Collection Center */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="alloc-inv" className="block text-sm font-semibold text-[#1F2A33]">
                2. Depot Stock Item (Sorted by Nearest Center) *
              </label>
              <select
                id="alloc-inv"
                value={selectedItemId}
                onChange={(e) => {
                  setErrorMsg("");
                  setSelectedItemId(e.target.value);
                }}
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
              >
                {matchingInventory.map((item) => {
                  const center = collectionCenters.find((c) => c._id === item.collectionCenterId);
                  const distKm =
                    selectedRequest && center
                      ? calculateDistanceKm(
                          selectedRequest.latitude,
                          selectedRequest.longitude,
                          center.latitude,
                          center.longitude
                        )
                      : 0;
                  return (
                    <option key={item._id} value={item._id}>
                      {item.itemName} — {item.availableQuantity} {item.unit} ({item.storageLocation},{" "}
                      {distKm} km)
                    </option>
                  );
                })}
              </select>
              {activeInvItem && (
                <p className="mt-1.5 text-xs font-medium text-[#2D5A4A] tabular-nums">
                  Available: {activeInvItem.availableQuantity} {activeInvItem.unit} · Allocated:{" "}
                  {activeInvItem.allocatedQuantity}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="alloc-qty" className="block text-sm font-semibold text-[#1F2A33]">
                3. Quantity to Allocate *
              </label>
              <input
                id="alloc-qty"
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => {
                  setErrorMsg("");
                  setQuantity(Math.max(1, Number(e.target.value) || 1));
                }}
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base tabular-nums"
              />
              {stockInsufficient && activeInvItem && (
                <p className="mt-1.5 text-xs font-semibold text-[#B5483A]">
                  Insufficient stock at this center! Only {activeInvItem.availableQuantity}{" "}
                  {activeInvItem.unit} available.
                </p>
              )}
            </div>
          </div>

          {/* 3. Volunteer Assignment ranked by Haversine distance */}
          <div>
            <label htmlFor="alloc-vol" className="block text-sm font-semibold text-[#1F2A33]">
              4. Assign Delivery Volunteer (Nearest First) *
            </label>
            <select
              id="alloc-vol"
              value={selectedVolunteerId}
              onChange={(e) => setSelectedVolunteerId(e.target.value)}
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base"
            >
              {rankedVolunteers.map(({ vol, user, km }) => (
                <option key={vol._id} value={vol._id}>
                  {user?.name || vol._id} — {km} km away · {vol.availability} (
                  {vol.assignedTask.length} tasks)
                </option>
              ))}
            </select>
          </div>

          <div className="pt-4 border-t border-[#EFE9D8] flex justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate("/admin/requests")}
              className="px-5 py-3 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-7 py-3.5 rounded-xl bg-[#2D5A4A] text-white text-base font-bold hover:bg-[#214438] disabled:opacity-60"
            >
              {submitting ? "Allocating..." : "Confirm Allocation & Assign"}
            </button>
          </div>
        </form>
      )}
    </DashboardLayout>
  );
};
