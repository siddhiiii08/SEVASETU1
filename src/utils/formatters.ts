import { BeneficiaryType } from "../types/models";

export function formatDate(dateString?: string | null): string {
  if (!dateString) return "—";
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return dateString;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(dateString?: string | null): string {
  if (!dateString) return "Pending";
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return dateString;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function daysRemaining(endDate: string): number {
  const now = new Date("2026-12-12T00:00:00");
  const end = new Date(endDate);
  if (Number.isNaN(end.getTime())) return 0;
  const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

export function daysSince(dateString?: string | null): number | null {
  if (!dateString) return null;
  const now = new Date("2026-12-12T00:00:00");
  const past = new Date(dateString);
  if (Number.isNaN(past.getTime())) return null;
  const diff = Math.floor((now.getTime() - past.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

export function isExpiringSoon(expiryDate?: string | null, windowDays = 30): boolean {
  if (!expiryDate) return false;
  const ref = new Date("2026-12-12T00:00:00");
  const exp = new Date(expiryDate);
  if (Number.isNaN(exp.getTime())) return false;
  const diffDays = Math.ceil((exp.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays <= windowDays;
}

export function getInventoryStatus(item: {
  availableQuantity: number;
  reorderLevel: number;
  expiryDate?: string | null;
}): "Out of stock" | "Expiring soon" | "Low stock" | "In stock" {
  if (item.availableQuantity <= 0) return "Out of stock";
  if (isExpiringSoon(item.expiryDate, 30)) return "Expiring soon";
  if (item.availableQuantity <= item.reorderLevel) return "Low stock";
  return "In stock";
}

export function exportRowsToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const BENEFICIARY_TYPES: BeneficiaryType[] = [
  "Individual",
  "Family",
  "Old-Age Home",
  "Orphanage",
  "Ashram / Shelter",
  "Village / Rural Community",
];

export const SITUATION_FLAGS = [
  "No electricity",
  "No clean water",
  "Flooded",
  "Road blocked",
  "Elderly alone",
  "Children without food",
  "Medical emergency",
] as const;

export function normalizeBeneficiaryType(raw?: string): BeneficiaryType {
  if (!raw) return "Individual";
  const lower = raw.toLowerCase();
  if (lower.includes("old")) return "Old-Age Home";
  if (lower.includes("orphan")) return "Orphanage";
  if (lower.includes("ashram") || lower.includes("shelter")) return "Ashram / Shelter";
  if (lower.includes("village") || lower.includes("rural")) return "Village / Rural Community";
  if (lower.includes("family")) return "Family";
  return "Individual";
}

/**
 * Auto-suggests bulk quantities based on people to serve and duration in days.
 * Returns { quantity, rationale } so users can inspect & override freely.
 */
export function suggestQuantityForBeneficiary(
  resourceType: string,
  peopleToServe: number,
  durationDays: number
): { quantity: number; rationale: string } {
  const people = Math.max(1, peopleToServe || 1);
  const days = Math.max(1, durationDays || 1);

  switch (resourceType) {
    case "Drinking Water": {
      // ~3 litres/person/day -> 20L cans
      const litresNeeded = people * days * 3;
      const cans = Math.max(1, Math.ceil(litresNeeded / 20));
      return {
        quantity: cans,
        rationale: `${litresNeeded} L total (3 L/person/day) ≈ ${cans} twenty-litre water cans`,
      };
    }
    case "Food": {
      // 1 family/person ration pack covers ~5 person-days
      const packs = Math.max(1, Math.ceil((people * days) / 5));
      return {
        quantity: packs,
        rationale: `~1 dry ration kit per 5 person-days for ${people} people × ${days} days`,
      };
    }
    case "Medicines": {
      const packs = Math.max(1, Math.ceil(people / 4));
      return {
        quantity: packs,
        rationale: `1 multi-dose medical/ORS kit per 4 residents`,
      };
    }
    case "Blankets":
      return {
        quantity: people,
        rationale: `1 warm blanket per person (${people} residents)`,
      };
    case "Clothing":
      return {
        quantity: people,
        rationale: `1 clothing set per person (${people} people)`,
      };
    case "Hygiene": {
      const packs = Math.max(1, Math.ceil((people * Math.ceil(days / 7)) / 3));
      return {
        quantity: packs,
        rationale: `1 family hygiene kit per 3 people per week`,
      };
    }
    default: {
      const packs = Math.max(1, Math.ceil(people / 4));
      return {
        quantity: packs,
        rationale: `Estimated ${packs} essential utility units for ${people} people`,
      };
    }
  }
}

export const RESOURCE_TYPES = [
  "Food",
  "Drinking Water",
  "Medicines",
  "Clothing",
  "Blankets",
  "Hygiene",
  "Other",
] as const;

export const INVENTORY_CATEGORIES = [
  "Food",
  "Water",
  "Medicines",
  "Clothing",
  "Blankets",
  "Hygiene",
  "Other",
] as const;

export const DISASTER_TYPES = [
  "Flood",
  "Earthquake",
  "Cyclone",
  "Fire",
  "Drought",
  "Landslide",
  "Pandemic",
] as const;

export function mapResourceToInventoryCategory(resourceType: string): string {
  if (resourceType === "Drinking Water") return "Water";
  return resourceType;
}
