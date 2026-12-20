import React, { useState } from "react";
import { UserCheck, Link2, Unlink } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { Modal } from "../../components/Modal";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { Volunteer } from "../../types/models";

export const ManageVolunteersPage: React.FC = () => {
  const {
    volunteers,
    users,
    distributions,
    assignVolunteerToDistribution,
    unassignDistributionTask,
  } = usePortal();

  const [assignVol, setAssignVol] = useState<Volunteer | null>(null);
  const [selectedDistId, setSelectedDistId] = useState("");

  const assignableDistributions = distributions.filter(
    (d) => d.deliveryStatus !== "Delivered"
  );

  const openAssignModal = (vol: Volunteer) => {
    setAssignVol(vol);
    const firstAvailable =
      assignableDistributions.find((d) => d.volunteerId !== vol._id) ||
      assignableDistributions[0];
    setSelectedDistId(firstAvailable?._id || "");
  };

  const handleAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignVol || !selectedDistId) return;
    assignVolunteerToDistribution(selectedDistId, assignVol._id);
    setAssignVol(null);
  };

  return (
    <DashboardLayout
      title="Manage Volunteers"
      subtitle="View volunteer availability, skills, and active distribution task assignments."
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {volunteers.map((vol) => {
          const u = users.find((usr) => usr._id === vol.userId);
          const volTasks = distributions.filter((d) => d.volunteerId === vol._id);

          return (
            <div
              key={vol._id}
              className="bg-white rounded-2xl border border-[#E5DEC9] p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-[#1F2A33]">{u?.name || vol._id}</h2>
                    <p className="text-xs text-[#52606D] mt-0.5">
                      {u?.phone} · {u?.location}
                    </p>
                  </div>
                  <StatusBadge status={vol.availability} />
                </div>

                <p className="text-sm text-[#1F2A33]">
                  <span className="font-semibold">Skills:</span> {vol.skills}
                </p>

                <div className="pt-2 border-t border-[#EFE9D8]">
                  <p className="text-xs font-semibold text-[#52606D] mb-2">
                    Assigned Tasks ({volTasks.length})
                  </p>
                  {volTasks.length === 0 ? (
                    <p className="text-xs text-[#52606D]">No tasks currently assigned.</p>
                  ) : (
                    <ul className="space-y-2">
                      {volTasks.map((task) => (
                        <li
                          key={task._id}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#FBF7F0] border border-[#EFE9D8] text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-mono font-semibold text-[#2D5A4A]">
                              {task._id}
                            </span>{" "}
                            · {task.resourceType} ({task.quantity})
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <StatusBadge status={task.deliveryStatus} />
                            {task.deliveryStatus !== "Delivered" && (
                              <button
                                type="button"
                                onClick={() => unassignDistributionTask(task._id)}
                                title="Unassign task"
                                aria-label={`Unassign ${task._id}`}
                                className="p-1.5 rounded-md text-[#8E2F23] hover:bg-[#FCECE9]"
                              >
                                <Unlink className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => openAssignModal(vol)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-xs font-semibold hover:bg-[#214438]"
                >
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Assign Delivery Task</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        isOpen={Boolean(assignVol)}
        onClose={() => setAssignVol(null)}
        title="Assign Delivery Task"
        subtitle={
          assignVol
            ? `Volunteer: ${users.find((u) => u._id === assignVol.userId)?.name || assignVol._id}`
            : undefined
        }
      >
        {assignableDistributions.length === 0 ? (
          <div className="text-center py-6 space-y-2">
            <UserCheck className="w-8 h-8 text-[#2D5A4A] mx-auto" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#1F2A33]">
              No active deliveries awaiting assignment
            </p>
            <p className="text-xs text-[#52606D]">
              Allocate an approved request first to generate a delivery task.
            </p>
          </div>
        ) : (
          <form onSubmit={handleAssign} className="space-y-4">
            <div>
              <label htmlFor="assign-dist" className="block text-sm font-semibold text-[#1F2A33]">
                Select Active Distribution Record
              </label>
              <select
                id="assign-dist"
                value={selectedDistId}
                onChange={(e) => setSelectedDistId(e.target.value)}
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
              >
                {assignableDistributions.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d._id} — {d.requestId} ({d.resourceType}: {d.quantity} · {d.deliveryStatus})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setAssignVol(null)}
                className="px-4 py-2.5 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold"
              >
                Confirm Assignment
              </button>
            </div>
          </form>
        )}
      </Modal>
    </DashboardLayout>
  );
};
