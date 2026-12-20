import React from "react";
import { Check, Clock, Truck, PackageCheck, ShieldCheck, Box } from "lucide-react";
import { RequestTimeline, RequestStatus } from "../types/models";
import { formatDateTime } from "../utils/formatters";

interface StepperProps {
  timeline: RequestTimeline;
  status: RequestStatus;
  volunteerName?: string | null;
  volunteerPhone?: string | null;
}

export const Stepper: React.FC<StepperProps> = ({
  timeline,
  status,
  volunteerName,
  volunteerPhone,
}) => {
  const steps = [
    {
      key: "submitted",
      label: "Submitted",
      description: "Request received by SevaSetu portal",
      timestamp: timeline.submitted,
      icon: Clock,
    },
    {
      key: "verified",
      label: "Verified",
      description: "Reviewed and approved by NGO coordinator",
      timestamp: timeline.verified,
      icon: ShieldCheck,
    },
    {
      key: "allocated",
      label: "Allocated",
      description: "Essential stock reserved from central depot",
      timestamp: timeline.allocated,
      icon: Box,
    },
    {
      key: "outForDelivery",
      label: "Out for Delivery",
      description: volunteerName
        ? `Assigned to volunteer ${volunteerName}`
        : "Prepared for volunteer dispatch",
      timestamp: timeline.outForDelivery,
      icon: Truck,
    },
    {
      key: "delivered",
      label: "Delivered",
      description: "Handed over safely to beneficiary",
      timestamp: timeline.delivered,
      icon: PackageCheck,
    },
  ];

  // Determine current active step index
  let activeIndex = 0;
  if (timeline.delivered || status === "Delivered") activeIndex = 4;
  else if (timeline.outForDelivery) activeIndex = 3;
  else if (timeline.allocated) activeIndex = 2;
  else if (timeline.verified || status === "Approved") activeIndex = 1;

  if (status === "Rejected") {
    return (
      <div className="rounded-xl border border-[#B5483A]/35 bg-[#FCECE9] p-5">
        <p className="text-base font-semibold text-[#8E2F23]">
          Request Status: Rejected during Verification
        </p>
        <p className="text-sm text-[#7A271D] mt-1">
          Submitted on {formatDateTime(timeline.submitted)}. Please review the coordinator note
          below or submit a clarified request.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ol className="relative space-y-5" aria-label="Request delivery progress">
        {steps.map((step, idx) => {
          const isCompleted = Boolean(step.timestamp) || idx < activeIndex;
          const isCurrent = idx === activeIndex && status !== "Delivered";
          const Icon = step.icon;

          return (
            <li key={step.key} className="relative flex items-start gap-4">
              {idx < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute left-5 top-11 w-0.5 h-[calc(100%-12px)] ${
                    isCompleted ? "bg-[#2D5A4A]" : "bg-[#E5DEC9]"
                  }`}
                />
              )}

              <div
                className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border-2 shrink-0 transition-colors ${
                  isCompleted
                    ? "bg-[#2D5A4A] border-[#2D5A4A] text-white"
                    : isCurrent
                    ? "bg-[#FDF3E4] border-[#D98324] text-[#9A5912]"
                    : "bg-white border-[#D8D0BC] text-[#7A8691]"
                }`}
              >
                {isCompleted ? <Check className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
              </div>

              <div className="flex-1 min-w-0 pt-0.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p
                    className={`text-base font-semibold ${
                      isCompleted || isCurrent ? "text-[#1F2A33]" : "text-[#6B7785]"
                    }`}
                  >
                    {step.label}
                    {isCurrent && (
                      <span className="ml-2 text-xs font-semibold text-[#9A5912] bg-[#FDF3E4] px-2 py-0.5 rounded border border-[#D98324]/30">
                        Current Stage
                      </span>
                    )}
                  </p>
                  <span className="text-xs font-mono tabular-nums text-[#52606D]">
                    {step.timestamp ? formatDateTime(step.timestamp) : "Awaiting step"}
                  </span>
                </div>
                <p className="text-sm text-[#52606D] mt-0.5">{step.description}</p>
              </div>
            </li>
          );
        })}
      </ol>

      {volunteerName && (
        <div className="mt-4 p-4 rounded-xl bg-[#E8F0EC]/70 border border-[#2D5A4A]/20 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#2D5A4A]">Assigned Delivery Volunteer</p>
            <p className="text-base font-semibold text-[#1F2A33]">{volunteerName}</p>
          </div>
          {volunteerPhone && (
            <p className="text-sm font-mono tabular-nums text-[#214438] font-medium">
              {volunteerPhone}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
