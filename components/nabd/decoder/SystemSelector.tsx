"use client"

interface SystemSelectorProps {
  systems: string[]
  activeSystem: string
  onSelect: (system: string) => void
}

export default function SystemSelector({
  systems,
  activeSystem,
  onSelect,
}: SystemSelectorProps) {
  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="flex gap-2 min-w-max">
        {systems.map((system) => {
          const isActive = system === activeSystem
          return (
            <button
              key={system}
              type="button"
              onClick={() => onSelect(system)}
              className={`rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                isActive
                  ? "bg-[#008080] text-white border-[#008080] shadow-md"
                  : "bg-white text-slate-700 border-slate-200 hover:border-[#008080]/50 hover:text-[#008080]"
              }`}
              aria-pressed={isActive}
            >
              {system}
            </button>
          )
        })}
      </div>
    </div>
  )
}
