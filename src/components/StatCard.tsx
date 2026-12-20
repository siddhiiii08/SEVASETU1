import React from "react";

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  tone?: "default" | "forest" | "marigold" | "brick";
  icon?: React.ReactNode;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  helper,
  tone = "default",
  icon,
}) => {
  const toneStyles = {
    default: "bg-white border-[#E5DEC9]",
    forest: "bg-[#E8F0EC]/70 border-[#2D5A4A]/25",
    marigold: "bg-[#FDF3E4] border-[#D98324]/30",
    brick: "bg-[#FCECE9] border-[#B5483A]/30",
  };

  return (
    <div
      className={`rounded-xl border p-5 transition-colors duration-150 ${toneStyles[tone]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-[#52606D] leading-snug">{label}</p>
        {icon && <div className="text-[#2D5A4A] shrink-0">{icon}</div>}
      </div>
      <p className="mt-2 text-3xl font-bold text-[#1F2A33] tabular-nums tracking-tight">
        {value}
      </p>
      {helper && <p className="mt-1.5 text-xs text-[#52606D] leading-normal">{helper}</p>}
    </div>
  );
};
