"use client";

import {
  Activity,
  Baby,
  Bone,
  Brain,
  Droplets,
  Eye,
  GitBranchPlus,
  HeartPulse,
  Wind,
  ScanFace,
  ShieldCheck,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import type { BodySystem } from "@/types/dictionary";

interface BodySystemFilterProps {
  systems: BodySystem[];
  selectedSystemId: string | null;
  onSelect: (systemId: string | null) => void;
}

const iconMap: Record<string, LucideIcon> = {
  nervous: Brain,
  digestive: Utensils,
  cardiovascular: HeartPulse,
  respiratory: Wind,
  musculoskeletal: Bone,
  endocrine: Activity,
  urinary: Droplets,
  reproductive: Baby,
  immune: ShieldCheck,
  integumentary: ScanFace,
  lymphatic: GitBranchPlus,
  sensory: Eye,
};

export default function BodySystemFilter({
  systems,
  selectedSystemId,
  onSelect,
}: BodySystemFilterProps) {
  return (
    <section aria-label="Filter by body system" className="w-full">
      <div className="flex gap-2 overflow-x-auto pb-2 md:hidden">
        <FilterChip
          label="All Systems"
          isSelected={selectedSystemId === null}
          colorHex="#0f766e"
          onClick={() => onSelect(null)}
          icon={Activity}
        />
        {systems.map((system) => {
          const Icon = iconMap[system.name_en.toLowerCase()] ?? Activity;
          return (
            <FilterChip
              key={system.id}
              label={system.name_en}
              isSelected={selectedSystemId === system.id}
              colorHex={system.color_hex}
              onClick={() => onSelect(system.id)}
              icon={Icon}
            />
          );
        })}
      </div>

      <div className="hidden md:flex md:flex-wrap md:gap-2">
        <FilterChip
          label="All Systems"
          isSelected={selectedSystemId === null}
          colorHex="#0f766e"
          onClick={() => onSelect(null)}
          icon={Activity}
        />
        {systems.map((system) => {
          const Icon = iconMap[system.name_en.toLowerCase()] ?? Activity;
          return (
            <FilterChip
              key={system.id}
              label={system.name_en}
              isSelected={selectedSystemId === system.id}
              colorHex={system.color_hex}
              onClick={() => onSelect(system.id)}
              icon={Icon}
            />
          );
        })}
      </div>
    </section>
  );
}

interface FilterChipProps {
  label: string;
  isSelected: boolean;
  colorHex: string;
  onClick: () => void;
  icon: LucideIcon;
}

function FilterChip({ label, isSelected, colorHex, onClick, icon: Icon }: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      style={{
        borderColor: colorHex,
        backgroundColor: isSelected ? colorHex : "transparent",
        color: isSelected ? "#ffffff" : colorHex,
      }}
      aria-pressed={isSelected}
      aria-label={`Filter by ${label}`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
