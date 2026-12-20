import React from "react";
import {
  User,
  Users,
  HeartHandshake,
  Baby,
  Home,
  Trees,
} from "lucide-react";
import { BeneficiaryType } from "../types/models";

interface BeneficiaryTypeSelectorProps {
  value: BeneficiaryType;
  onChange: (type: BeneficiaryType) => void;
  compact?: boolean;
}

export const BENEFICIARY_CATEGORY_CARDS: {
  type: BeneficiaryType;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    type: "Individual",
    title: "Individual",
    subtitle: "Senior citizen, single parent, or person needing support",
    icon: User,
  },
  {
    type: "Family",
    title: "Family",
    subtitle: "Household with children or elders needing daily rations",
    icon: Users,
  },
  {
    type: "Old-Age Home",
    title: "Old-Age Home",
    subtitle: "Care home serving elderly & bedridden residents",
    icon: HeartHandshake,
  },
  {
    type: "Orphanage",
    title: "Orphanage",
    subtitle: "Children's home needing nutrition, clothes & medicines",
    icon: Baby,
  },
  {
    type: "Ashram / Shelter",
    title: "Ashram / Shelter",
    subtitle: "Charitable shelter, night refuge, or community ashram",
    icon: Home,
  },
  {
    type: "Village / Rural Community",
    title: "Village / Rural Community",
    subtitle: "Gram Panchayat, hamlet, or flood-hit village ward",
    icon: Trees,
  },
];

export const BeneficiaryTypeSelector: React.FC<BeneficiaryTypeSelectorProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 ${
        compact ? "gap-2.5" : "gap-3.5"
      }`}
    >
      {BENEFICIARY_CATEGORY_CARDS.map((card) => {
        const Icon = card.icon;
        const selected = value === card.type;
        return (
          <button
            key={card.type}
            type="button"
            onClick={() => onChange(card.type)}
            aria-pressed={selected}
            className={`text-left rounded-xl border-2 transition-colors flex items-start gap-3.5 ${
              compact ? "p-3.5 min-h-[72px]" : "p-4 min-h-[92px]"
            } ${
              selected
                ? "border-[#2D5A4A] bg-[#E8F0EC] text-[#214438]"
                : "border-[#D8D0BC] bg-[#FBF7F0] text-[#1F2A33] hover:border-[#2D5A4A]/60"
            }`}
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                selected ? "bg-[#2D5A4A] text-white" : "bg-white text-[#2D5A4A] border border-[#E5DEC9]"
              }`}
            >
              <Icon className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-snug">{card.title}</p>
              <p className="text-xs text-[#52606D] mt-0.5 leading-snug">{card.subtitle}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
};
