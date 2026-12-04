"use client";

import { useEffect, useRef, useState } from "react";
import { CopyPageLink } from "@/components/copy-page-link";
import type { MapPoint } from "@/config/transport";

const source = "https://datosabiertos.bogota.gov.co/dataset/mapa-estrategico-de-ruido-";
type Band = { status: "available"; label: string } | { status: "outside" | "unavailable" };
type Readings = { day: Band; night: Band };
type Schedule = "ordinaria" | "dominical";

export function BogotaNoiseResult({ point, initialSchedule }: { point: MapPoint; initialSchedule: Schedule }) {
  const { lat, lon } = point;
  const [schedule, setSchedule] = useState(initialSchedule);
  const [readings, setReadings] = useState<Readings | null>();
  const completed = useRef<Partial<Record<Schedule, Readings>>>({});

  useEffect(() => {
    if (completed.current[schedule]) return;
    const controller = new AbortController();
    fetch("/api/ruido/bogota?" + new URLSearchParams({ lat: lat.toFixed(6), lon: lon.toFixed(6), jornada: schedule }), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw Error("Consulta de ruido no disponible");
        const next: Readings = await response.json();
        if (controller.signal.aborted) return;
        if (next.day.status !== "unavailable" && next.night.status !== "unavailable") {
          completed.current[schedule] = next;
        }
        setReadings(next);
      })
      .catch(() => { if (!controller.signal.aborted) setReadings(null); });
    return () => controller.abort();
  }, [lat, lon, schedule]);

  return (
    <section aria-label="Ruido en el punto elegido" className="mt-4 rounded-xl border border-stone-200 bg-white p-4">
      <h2 className="font-semibold text-emerald-950">Ruido en el punto elegido</h2>
      <p className="mt-1 text-sm text-stone-700">Estimación de ruido ambiental exterior, ciclo 2018–2021.</p>
      <label className="mt-3 flex w-fit flex-wrap items-center gap-2 text-sm font-medium">
        Jornada del estudio
        <select className="rounded-md border border-stone-300 bg-white px-2 py-1" value={schedule} onChange={(event) => {
          const next = event.target.value === "dominical" ? "dominical" : "ordinaria";
          setReadings(completed.current[next]);
          setSchedule(next);
        }}>
          <option value="ordinaria">Ordinaria</option>
          <option value="dominical">Dominical</option>
        </select>
      </label>
      <div className="mt-3">
        <CopyPageLink key={schedule} label="Copiar enlace del punto"
          parameters={{ ruidoLat: lat.toFixed(6), ruidoLon: lon.toFixed(6), jornada: schedule }} />
      </div>
      {readings === undefined && <p role="status" className="mt-2 text-sm">Consultando las capas oficiales…</p>}
      {readings === null && <p role="status" className="mt-2 text-sm">No se pudo consultar el ruido en este punto.</p>}
      {readings && (
        <dl className="mt-2 grid gap-3 text-sm sm:grid-cols-2" aria-live="polite">
          {([{ title: "Día", band: readings.day, period: "diurno" }, { title: "Noche", band: readings.night, period: "nocturno" }]).map(({ title, band, period }) => (
            <div key={period} className="rounded-lg border border-stone-200 p-3">
              <dt className="text-stone-700">{title}</dt>
              <dd className="font-semibold tabular-nums">{band.status === "available" ? band.label + " dB(A)" : band.status === "outside" ? "Fuera de cobertura" : "Lectura no disponible"}</dd>
              <dd><a className="text-xs underline underline-offset-2" href={source + period + "-jornada-" + (schedule === "dominical" ? "dominical" : "ordinario") + "-db-a"}>Fuente {period === "diurno" ? "diurna" : "nocturna"}</a></dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
