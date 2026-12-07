"use client";

import Link from "next/link";
import { useState } from "react";
import { matchesTerritory, type TerritoryKind } from "@/config/map";

type ZoneGroup = {
  kind: TerritoryKind;
  label: string;
  zones: { code: string; name: string }[];
};

export function ZoneDirectory({ groups }: { groups: ZoneGroup[] }) {
  const [query, setQuery] = useState("");
  const search = query.trim();
  const results = groups.map((group) => ({
    ...group,
    zones: group.zones.filter((zone) => matchesTerritory(zone, search)),
  })).filter(({ zones }) => zones.length > 0);
  const count = results.reduce((total, group) => total + group.zones.length, 0);

  return (
    <>
      <label htmlFor="zone-directory-search" className="block text-sm font-semibold text-emerald-950">Buscar zona</label>
      <input id="zone-directory-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)}
        className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base focus-visible:outline-2 focus-visible:outline-emerald-800"
        placeholder="Nombre o código" />
      <p role="status" className="mt-2 text-sm text-stone-700">
        {search && (count === 0 ? "No hay zonas que coincidan con la búsqueda." : count === 1 ? "1 zona encontrada" : count + " zonas encontradas")}
      </p>
      <div className="mt-4 grid items-start gap-3 sm:grid-cols-2">
        {results.map(({ kind, label, zones }) => (
          <details key={kind + ":" + search} open={search ? true : undefined}
            className="rounded-lg border border-stone-200 bg-white px-4 py-3">
            <summary className="cursor-pointer text-sm font-semibold text-emerald-900">{label} ({zones.length})</summary>
            <ul className="mt-2 grid gap-x-3 sm:grid-cols-2">
              {zones.map(({ code, name }) => (
                <li key={code}>
                  <Link className="inline-block py-2 text-sm text-emerald-900 underline underline-offset-4"
                    href={{ pathname: "/mapa", query: { zona: kind + ":" + code } }} prefetch={false}>
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </>
  );
}
