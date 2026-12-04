"use client";

import { useId } from "react";
import { noiseReportUrl } from "@/config/noise";
import noise from "@/data/medellin-noise-2022.json";

const level = new Intl.NumberFormat("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function NeighborhoodNoise({ code, names, neighborhood, onNeighborhoodChange }: {
  code: string;
  names: readonly string[];
  neighborhood?: string;
  onNeighborhoodChange: (name: string) => void;
}) {
  const id = useId();
  const selected = neighborhood && names.includes(neighborhood) ? neighborhood : names[0];
  const matches = noise.filter(({ name }) => name === selected);
  const reading = matches.length === 1 ? matches[0] : undefined;

  return (
    <section aria-labelledby={id + "-title"} className="mt-3 border-t border-emerald-200 pt-3">
      <h3 id={id + "-title"} className="font-semibold">Ruido ambiental por barrio</h3>
      <label htmlFor={id} className="mt-2 block text-xs font-medium">Barrio de la Comuna {Number(code)}</label>
      <select id={id} value={selected} onChange={(event) => onNeighborhoodChange(event.target.value)}
        className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-2 py-2 text-sm">
        {names.map((name) => <option key={name}>{name}</option>)}
      </select>
      {reading ? (
        <dl className="mt-2 grid grid-cols-2 divide-x divide-emerald-200 rounded-lg bg-white py-2">
          <div className="px-3"><dt className="text-xs text-stone-600">Día</dt><dd className="font-semibold tabular-nums">{reading.day > 0 ? level.format(reading.day) + " dB(A)" : "Sin dato"}</dd></div>
          <div className="px-3"><dt className="text-xs text-stone-600">Noche</dt><dd className="font-semibold tabular-nums">{reading.night > 0 ? level.format(reading.night) + " dB(A)" : "Sin dato"}</dd></div>
        </dl>
      ) : <p className="mt-2 text-xs text-stone-700">Sin lectura conciliada para este barrio.</p>}
      <p className="mt-2 text-xs leading-relaxed text-stone-700">
        Estimación por barrio de 2022. El nivel puede variar entre calles y viviendas.{" "}
        <a className="underline" href={noiseReportUrl + "#page=" + (reading?.page ?? 30)}>Informe del Área Metropolitana</a>.
      </p>
    </section>
  );
}
