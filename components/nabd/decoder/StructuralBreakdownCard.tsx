"use client"

interface StructuralBreakdownCardProps {
  term: string
  prefix: string
  prefixMeaning: string
  root: string
  rootMeaning: string
  suffix: string
  suffixMeaning: string
}

function MorphSegment({
  title,
  value,
  meaning,
  bgClass,
}: {
  title: string
  value: string
  meaning: string
  bgClass: string
}) {
  return (
    <div className={`flex-1 p-3 sm:p-4 ${bgClass}`}>
      <p className="text-[10px] sm:text-xs uppercase tracking-wider text-slate-500 font-bold">
        {title}
      </p>
      <p className="mt-1 text-sm sm:text-base font-extrabold text-slate-900">{value || "—"}</p>
      <p className="mt-1 text-xs sm:text-sm text-slate-600">{meaning || "No definition provided."}</p>
    </div>
  )
}

export default function StructuralBreakdownCard({
  term,
  prefix,
  prefixMeaning,
  root,
  rootMeaning,
  suffix,
  suffixMeaning,
}: StructuralBreakdownCardProps) {
  return (
    <article className="rounded-2xl border border-[#008080]/20 bg-white shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 bg-[#008080]/5">
        <p className="text-xs uppercase tracking-wide text-[#008080] font-bold">Term Decoder</p>
        <h3 className="text-lg font-black text-slate-900 mt-0.5">{term}</h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <MorphSegment
          title="Prefix"
          value={prefix}
          meaning={prefixMeaning}
          bgClass="bg-[#008080]/5"
        />
        <MorphSegment
          title="Root"
          value={root}
          meaning={rootMeaning}
          bgClass="bg-slate-50"
        />
        <MorphSegment
          title="Suffix"
          value={suffix}
          meaning={suffixMeaning}
          bgClass="bg-[#008080]/5"
        />
      </div>
    </article>
  )
}
