"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { MapPoint } from "@/config/transport";
import { formatTransportDistance, nearestTransportStops } from "@/services/transport-proximity";
import type { CityStation } from "./city-map";
import { BogotaNoiseResult } from "./bogota-noise-result";

type MapQuery = "stations" | "noise";
type Selection = { point: MapPoint; query: MapQuery };

function readNoisePoint(params: URLSearchParams): MapPoint | undefined {
  const rawLat = params.get("ruidoLat");
  const rawLon = params.get("ruidoLon");
  if (!rawLat?.trim() || !rawLon?.trim()) return;
  const lat = Number(rawLat);
  const lon = Number(rawLon);
  if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 85 && Math.abs(lon) <= 180) return { lat, lon };
}

const CityMap = dynamic(() => import("./city-map"), {
  ssr: false,
  loading: () => <p className="p-4 text-sm text-stone-700">Cargando mapa…</p>,
});

export function CityMapPanel({ name, center, stationCount, noiseEnabled }: { name: string; center: readonly [number, number]; stationCount?: number; noiseEnabled: boolean }) {
  const params = useSearchParams();
  const linkedPoint = noiseEnabled ? readNoisePoint(params) : undefined;
  const [showStations, setShowStations] = useState(false);
  const [stations, setStations] = useState<CityStation[]>();
  const [stationStatus, setStationStatus] = useState<"loading" | "error">();
  const [picking, setPicking] = useState<MapQuery>();
  const noisePickerButton = useRef<HTMLButtonElement>(null);
  const stationPickerButton = useRef<HTMLButtonElement>(null);
  const restorePickerFocus = useRef<MapQuery | undefined>(undefined);
  const [localSelection, setSelection] = useState<Selection | null>();
  const selection = localSelection === undefined && linkedPoint ? { point: linkedPoint, query: "noise" as const } : localSelection;
  const nearby = selection?.query === "stations" && stations ? nearestTransportStops(selection.point, stations) : [];

  function pickPoint(point: MapPoint, source: "map" | "center") {
    if (!picking) return;
    if (source === "center") restorePickerFocus.current = picking;
    setSelection({ point, query: picking });
    setPicking(undefined);
  }

  useEffect(() => {
    if (picking !== undefined || restorePickerFocus.current === undefined) return;
    const query = restorePickerFocus.current;
    restorePickerFocus.current = undefined;
    (query === "noise" ? noisePickerButton : stationPickerButton).current?.focus();
  }, [picking]);

  useEffect(() => {
    if (picking === undefined) return;
    function cancelPicking(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      restorePickerFocus.current = picking;
      setPicking(undefined);
    }
    window.addEventListener("keydown", cancelPicking);
    return () => window.removeEventListener("keydown", cancelPicking);
  }, [picking]);

  async function toggleStations(checked: boolean) {
    if (!checked) {
      setShowStations(false);
      if (selection?.query === "stations") setSelection(null);
      if (picking === "stations") setPicking(undefined);
      return;
    }
    if (stations) {
      setShowStations(true);
      return;
    }

    setStationStatus("loading");
    try {
      const response = await fetch("/datos/bogota-transmilenio.json", { cache: "force-cache" });
      if (!response.ok) throw new Error("Station data unavailable");
      setStations(await response.json());
      setShowStations(true);
      setStationStatus(undefined);
    } catch {
      setStationStatus("error");
    }
  }

  function clearPoint() {
    setSelection(null);
    setPicking(undefined);
    const url = new URL(window.location.href);
    for (const param of ["ruidoLat", "ruidoLon", "jornada"]) url.searchParams.delete(param);
    window.history.replaceState(null, "", url);
  }
  return (
    <div className="mt-6">
      {(stationCount || noiseEnabled) && (
        <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-emerald-950">
          {noiseEnabled && (
            <button ref={noisePickerButton} type="button" onClick={() => setPicking(picking === "noise" ? undefined : "noise")}
              className="rounded-lg bg-emerald-950 px-3 py-2 font-medium text-white">
              {picking === "noise" ? "Cancelar consulta de ruido" : "Consultar ruido en un punto"}
            </button>
          )}
          {stationCount && <label className="flex items-center gap-2 font-semibold">
            <input type="checkbox" checked={showStations || stationStatus === "loading"} disabled={stationStatus === "loading"}
              onChange={(event) => void toggleStations(event.target.checked)} />
            Estaciones troncales de TransMilenio ({stationCount})
          </label>}
          {stationStatus && <p role="status">
            {stationStatus === "loading" ? "Cargando estaciones…" : "No se pudieron cargar las estaciones. Activa la capa para reintentar."}
          </p>}
          {picking && <p role="status">
            {picking === "noise"
              ? "Haz clic en el mapa o usa su centro para consultar el ruido."
              : "Haz clic en el mapa o usa su centro para buscar estaciones cercanas."}
          </p>}
          {stations && showStations && (
            <button ref={stationPickerButton} type="button" onClick={() => setPicking(picking === "stations" ? undefined : "stations")} className="rounded-lg border border-emerald-800 px-3 py-2 font-medium">
              {picking === "stations" ? "Cancelar selección" : "Buscar estaciones cercanas"}
            </button>
          )}
          {selection && <button type="button" onClick={clearPoint} className="underline underline-offset-4">Borrar punto</button>}
        </div>
      )}
      <section aria-label={`Mapa interactivo de ${name}`} className="isolate h-[55vh] min-h-80 overflow-hidden rounded-2xl border border-stone-200 bg-stone-200">
        <CityMap center={linkedPoint ? [linkedPoint.lat, linkedPoint.lon] : center} stations={showStations ? stations : undefined} point={selection?.point} picking={Boolean(picking)}
          onPick={pickPoint} />
      </section>
      {selection?.query === "noise" && <BogotaNoiseResult key={selection.point.lat + ":" + selection.point.lon} point={selection.point}
        initialSchedule={localSelection === undefined && params.get("jornada") === "dominical" ? "dominical" : "ordinaria"} />}
      {nearby.length > 0 && (
        <section aria-labelledby="city-nearby-stations" className="mt-4 rounded-xl border border-stone-200 bg-white p-4">
          <h2 id="city-nearby-stations" className="font-semibold text-emerald-950">Estaciones más cercanas</h2>
          <p className="mt-1 text-sm text-stone-700">Distancias en línea recta desde el punto elegido.</p>
          <ol className="mt-2 divide-y divide-stone-200 text-sm">
            {nearby.map(({ stop, meters }) => (
              <li key={stop.id} className="flex items-baseline justify-between gap-3 py-2">
                <span><strong>{stop.name}</strong>{stop.address && <span className="block text-xs text-stone-600">{stop.address}</span>}</span>
                <span className="shrink-0 tabular-nums">{formatTransportDistance(meters)}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
