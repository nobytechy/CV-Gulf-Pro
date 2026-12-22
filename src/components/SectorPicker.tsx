import { useMemo, useState } from "react";
import { suggestSector, uaeSectors } from "../lib/options";

const field = "w-full rounded-lg border border-navy-900/10 bg-sand-50 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold-600";

export function SectorPicker({
  value,
  onChange,
  jobTitle = "",
  onManual,
}: {
  value: string;
  onChange: (value: string) => void;
  jobTitle?: string;
  onManual?: () => void;
}) {
  const [query, setQuery] = useState("");
  const suggested = suggestSector(jobTitle || query);
  const known = uaeSectors.some((sector) => sector.en === value);
  const custom = value !== "" && !known;
  const shown = useMemo(() => {
    const hay = query.trim().toLowerCase();
    if (!hay) return uaeSectors;
    return uaeSectors.filter((sector) => `${sector.en} ${sector.ar} ${sector.titles.join(" ")}`.toLowerCase().includes(hay));
  }, [query]);

  return (
    <div className="space-y-2">
      <input aria-label="Search sectors" className={field} placeholder="Search a sector or a job title" value={query} onChange={(event) => setQuery(event.target.value)} />
      <select
        aria-label="UAE sector"
        className={field}
        value={known ? value : custom ? "__custom" : ""}
        onChange={(event) => {
          onManual?.();
          onChange(event.target.value === "__custom" ? "" : event.target.value);
        }}
      >
        <option value="">Select a sector</option>
        {shown.map((sector) => <option key={sector.id} value={sector.en}>{sector.en}</option>)}
        <option value="__custom">Other / Custom Sector</option>
      </select>
      {(custom || value === "") && (
        <input aria-label="Custom sector" className={field} placeholder="Other / custom sector" value={value} onChange={(event) => { onManual?.(); onChange(event.target.value); }} />
      )}
      {suggested && suggested.en !== value && (
        <button type="button" className="text-xs font-semibold text-gold-700" onClick={() => { onManual?.(); onChange(suggested.en); }}>
          Suggested for this title: {suggested.en}
        </button>
      )}
    </div>
  );
}
