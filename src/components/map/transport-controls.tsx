"use client";

import { transportModes, transportSource, type MapPoint, type TransportMode, type TransportSnapshot, type TransportStop } from "@/config/transport";

import { formatTransportDistance, nearestTransportStops } from "@/services/transport-proximity";

export function TransportControls({ enabled, loading, error, toggle, mode, chooseMode, selected, select, snapshot, proximityPoint, pickingPoint, startPicking, startPickingButtonRef, clearPoint }: {
  enabled: boolean;
  loading: boolean;
  error: boolean;
  toggle: (enabled: boolean) => void;
  mode: TransportMode;
  chooseMode: (mode: TransportMode) => void;
  selected: TransportStop | undefined;
  select: (stop: TransportStop) => void;
  snapshot: TransportSnapshot;
  proximityPoint: MapPoint | undefined;
  pickingPoint: boolean;
  startPicking: () => void;
  startPickingButtonRef: (element: HTMLButtonElement | null) => void;
  clearPoint: () => void;
}) {
  const stops = snapshot.stops.filter((stop) => stop.mode === mode);
  const nearby = proximityPoint ? nearestTransportStops(proximityPoint, stops) : [];
  return (
    <section aria-label="Transporte" className="border-t border-stone-200 pt-3">
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={enabled} disabled={loading} onChange={(event) => toggle(event.target.checked)}
          className="h-4 w-4 accent-emerald-800" />
        Mostrar transporte en el mapa
      </label>
      {loading && <p role="status" className="mt-2 text-sm text-stone-600">Cargando paradas de transporte…</p>}
      {error && <p role="status" className="mt-2 text-sm text-red-800">No se pudieron cargar las paradas. Marca la casilla para intentarlo de nuevo.</p>}
      {enabled && !loading && !error && (
        <div className="mt-3">
          <label htmlFor="transport-mode" className="text-sm font-medium">Tipo de transporte</label>
          <select id="transport-mode" value={mode} onChange={(event) => chooseMode(event.target.value as TransportMode)}
            className="mt-1 w-full rounded border border-stone-300 bg-white px-2 py-1.5 text-sm">
            {Object.entries(transportModes).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
          </select>
          <div className="my-3 rounded-lg bg-stone-50 p-2.5">
            <div className="flex flex-wrap gap-3 text-sm font-medium">
              <button ref={startPickingButtonRef} type="button" className="text-emerald-900 underline" disabled={pickingPoint} onClick={startPicking}>
                Elegir punto de partida
              </button>
              {(proximityPoint || pickingPoint) && (
                <button type="button" className="text-stone-700 underline" onClick={clearPoint}>Borrar punto</button>
              )}
            </div>
            {pickingPoint && <p role="status" className="mt-2 text-xs">Haz clic en el mapa o usa su centro.</p>}
            {nearby.length > 0 && (
              <section aria-label="Paradas más cercanas" className="mt-3 text-sm">
                <h2 className="font-semibold">Paradas más cercanas</h2>
                <p className="mt-1 text-xs text-stone-600">Distancia en línea recta.</p>
                <ol className="mt-1">
                  {nearby.map(({ stop, meters }) => (
                    <li key={stop.id}>
                      <button type="button" onClick={() => select(stop)}
                        className="flex w-full items-baseline justify-between gap-2 rounded py-1 text-left text-emerald-900 hover:underline">
                        <span>{stop.name}</span><span className="shrink-0">{formatTransportDistance(meters)}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
          <ul className="mt-2 max-h-36 overflow-y-auto" aria-label="Estaciones y paradas">
            {stops.map((stop) => (
              <li key={stop.id}>
                <button type="button" aria-pressed={selected?.id === stop.id}
                  className="w-full rounded px-2 py-1.5 text-left text-sm hover:bg-stone-100 aria-pressed:bg-emerald-50"
                  onClick={() => select(stop)}>{stop.name}</button>
              </li>
            ))}
          </ul>
          {selected && (
            <p role="status" className="mt-2 text-sm text-stone-800">
              <a className="underline" href={selected.osmUrl}>{selected.name} en OpenStreetMap</a>
            </p>
          )}
          <p className="mt-2 text-xs leading-relaxed text-stone-600">
            Referencia comunitaria de Medellín y sus alrededores. Corte {snapshot.sourceTimestamp.slice(0, 10)}. Datos de{" "}
            <a className="underline" href={transportSource.copyright}>OpenStreetMap y sus colaboradores</a>,{" "}
            <a className="underline" href={transportSource.license}>licencia ODbL</a>.{" "}
            <a className="underline" href="/datos/transport-osm.json" download>Descargar datos</a>.
          </p>
        </div>
      )}
    </section>
  );
}
