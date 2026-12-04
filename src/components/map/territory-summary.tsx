"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { amenityKinds, type AmenityKind, type AmenitySnapshot } from "@/config/amenities";
import { territoryKinds, populationStartYear } from "@/config/map";
import { formatColombianNumber } from "@/config/project";
import { transportModes, type TransportMode, type TransportSnapshot } from "@/config/transport";
import { buildTerritoryPlaces, buildTerritoryPopulation, type TerritoryFeature } from "@/services/territory-facts";
import { livingConditionsSource, multidimensionalPoverty2025 } from "@/data/living-conditions";
import { personalTheftReports, residentialTheftReports, territorialHomicides, territorySafetySource } from "@/data/territory-safety";
import { communeNoiseNames } from "@/config/commune-noise-names";

const NeighborhoodNoise = dynamic(() => import("./neighborhood-noise").then((module) => module.NeighborhoodNoise), {
  loading: () => <p role="status" className="mt-3 text-xs text-stone-600">Cargando datos de ruido…</p>,
});

const amenityCategories = Object.keys(amenityKinds) as AmenityKind[];
const modes = Object.keys(transportModes) as TransportMode[];
let amenitiesRequest: Promise<AmenitySnapshot> | undefined;

function loadAmenities() {
  amenitiesRequest ??= fetch("/datos/amenities-osm.json")
    .then((response) => {
      if (!response.ok) throw new Error("No se pudieron cargar los servicios");
      return response.json() as Promise<AmenitySnapshot>;
    })
    .catch((error: unknown) => {
      amenitiesRequest = undefined;
      throw error;
    });
  return amenitiesRequest;
}

export function TerritorySummary({ feature, year, onYearChange, transport, transportLoaded, transportError, noiseNeighborhood, onNoiseNeighborhoodChange }: {
  feature: TerritoryFeature;
  year: number;
  onYearChange: (year: number) => void;
  transport: TransportSnapshot;
  transportLoaded: boolean;
  transportError: boolean;
  noiseNeighborhood?: string;
  onNoiseNeighborhoodChange: (name: string) => void;
}) {
  const { properties } = feature;
  const [amenities, setAmenities] = useState<AmenitySnapshot | null>();
  useEffect(() => {
    let active = true;
    void loadAmenities().then(
      (snapshot) => { if (active) setAmenities(snapshot); },
      () => { if (active) setAmenities(null); },
    );
    return () => { active = false; };
  }, []);
  const facts = useMemo(() => buildTerritoryPlaces(feature, transport, amenities ?? undefined), [feature, transport, amenities]);
  const population = buildTerritoryPopulation(feature, year);
  const territoryKey = properties.kind + ":" + properties.code;
  const noiseNames = properties.kind === "comuna" ? communeNoiseNames[properties.code] : undefined;
  const poverty = multidimensionalPoverty2025[territoryKey];
  const homicides = territorialHomicides[territoryKey];
  const residentialTheft = residentialTheftReports[territoryKey];
  const personalTheft = personalTheftReports[territoryKey];
  const hasSafety = Boolean(homicides || residentialTheft || personalTheft);
  const previous = population?.previousYear;
  const change = population && previous ? population.projected - previous.projected : undefined;
  const mappedPlaces = facts.amenities
    ? facts.amenities.byKind.library.length + facts.amenities.byKind.park.length
    : undefined;
  return (
    <section aria-label="Ficha territorial" className="rounded-xl bg-emerald-50 p-3 text-sm">
      <h2 className="font-semibold">{properties.name}</h2>
      <p className="mt-1">{territoryKinds[properties.kind]} · {properties.code}</p>
      <p className="mt-2 text-sm leading-relaxed text-stone-800">
        {population
          ? `Para ${year} se proyectan ${formatColombianNumber(population.projected)} habitantes. `
          : "La serie consultada no tiene proyección de población para esta zona y año. "}
        {transportLoaded
          ? mappedPlaces === undefined
            ? `OpenStreetMap registra ${formatColombianNumber(facts.transport.total)} puntos de transporte dentro del límite mostrado.`
            : `Dentro del límite mostrado, OpenStreetMap registra ${formatColombianNumber(facts.transport.total)} puntos de transporte y ${formatColombianNumber(mappedPlaces)} lugares con nombre entre bibliotecas y parques.`
          : transportError
            ? "No se pudieron cargar los puntos de transporte."
            : "Cargando los puntos de transporte."}
      </p>
      {properties.updatedAt && (
        <p className="mt-1">Datos del {new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(properties.updatedAt))}</p>
      )}
      {noiseNames && <NeighborhoodNoise code={properties.code} names={noiseNames}
        neighborhood={noiseNeighborhood} onNeighborhoodChange={onNoiseNeighborhoodChange} />}
      {(hasSafety || poverty !== undefined) && (
        <section aria-label="Seguridad y condiciones de vida" className="mt-3 rounded-lg border border-emerald-200 bg-white/75 p-3">
          {hasSafety && (
            <>
              <h3 className="font-semibold">Seguridad y convivencia</h3>
              <ul className="mt-1 space-y-1 text-xs leading-relaxed">
                {homicides && <li><strong>{homicides[1]} homicidios registrados en 2026</strong> · {homicides[0]} en 2025</li>}
                {personalTheft && <li><strong>{formatColombianNumber(personalTheft[1])} denuncias de hurto a personas en 2026</strong> · {formatColombianNumber(personalTheft[0])} en 2025</li>}
                {residentialTheft && <li><strong>{residentialTheft[1]} denuncias de hurto a residencias en 2026</strong> · {residentialTheft[0]} en 2025</li>}
              </ul>
              <p className="mt-1 text-xs text-stone-600">
                Del 1 de enero al 9 de octubre de cada año.{" "}
                <a className="underline" href={territorySafetySource}>Balance SISC · semana 41</a>.
              </p>
            </>
          )}
          {poverty !== undefined && (
            <div className={hasSafety ? "mt-2 border-t border-emerald-100 pt-2" : undefined}>
              <h3 className="font-semibold">Pobreza multidimensional · 2025</h3>
              <p className="mt-1 text-xs leading-relaxed">
                <strong>{formatColombianNumber(poverty)} %.</strong> El índice recoge privaciones en vivienda, educación, salud y trabajo.{" "}
                <a className="underline" href={livingConditionsSource}>Encuesta de Calidad de Vida · informe oficial</a>.
              </p>
            </div>
          )}
        </section>
      )}
      <div className="mt-3 border-t border-emerald-200 pt-3">
        <h3 className="font-semibold">Población</h3>
        {properties.projections && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <label htmlFor="territory-projection-year" className="text-sm font-medium">Año de proyección</label>
            <select id="territory-projection-year" className="rounded border border-emerald-300 bg-white px-2 py-1"
              value={year} onChange={(event) => onYearChange(Number(event.target.value))}>
              {properties.projections.map((_, index) => populationStartYear + index).map((option) => (
                <option value={option} key={option}>{option}</option>
              ))}
            </select>
          </div>
        )}
        {population ? (
          <>
            <p className="mt-2"><strong>{formatColombianNumber(population.projected)}</strong> habitantes proyectados.</p>
            {change !== undefined && previous && (
              <p className="mt-1 text-xs text-stone-700">
                {change === 0 ? "La proyección coincide con la de " + previous.year + "."
                  : formatColombianNumber(Math.abs(change)) + " habitantes proyectados " + (change > 0 ? "más" : "menos") + " que en " + previous.year + "."}
              </p>
            )}
            <Link className="mt-1 inline-block text-xs font-medium underline" href={{ pathname: "/comparador", query: { zona1: properties.code, anio: year } }}>Comparar población</Link>
            <p className="mt-1 text-xs text-stone-600">Serie DANE–Medellín con base en el contrato de 2020. Límites simplificados para el mapa.</p>
          </>
        ) : <p className="mt-1 text-stone-700">Sin proyección disponible para esta zona y año.</p>}
      </div>

      <div className="mt-3 border-t border-emerald-200 pt-3">
        <h3 className="font-semibold">Transporte dentro de la zona</h3>
        {transportLoaded && facts.transport.total > 0 ? (
          <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1" aria-label="Puntos por modo">
            {modes.filter((mode) => facts.transport.byMode[mode] > 0).map((mode) => (
              <li key={mode}>{transportModes[mode].label} · <strong>{formatColombianNumber(facts.transport.byMode[mode])}</strong></li>
            ))}
          </ul>
        ) : transportLoaded
          ? <p className="mt-1 text-stone-700">La capa consultada no registra paradas dentro del límite.</p>
          : <p className="mt-1 text-stone-700">
            {transportError ? "No se pudieron cargar las paradas de transporte." : "Cargando paradas de transporte…"}
          </p>}
        {transportLoaded && <p className="mt-1 text-xs leading-relaxed text-stone-600">
          Puntos de <a className="underline" href={facts.transport.source.url}>OpenStreetMap</a>{" "}
          dentro del límite del mapa, con corte {facts.transport.source.timestamp.slice(0, 10)}.
        </p>}
      </div>

      <section aria-label="Servicios y espacios de la zona" className="mt-3 border-t border-emerald-200 pt-3">
        <h3 className="font-semibold">Servicios y espacios de la zona</h3>
        {facts.amenities ? (
          <>
            {amenityCategories.map((category) => {
              const points = facts.amenities?.byKind[category] ?? [];
              return (
                <details key={category} className="mt-1 rounded border border-emerald-200 bg-white px-2 py-1.5">
                  <summary className="cursor-pointer font-medium">{amenityKinds[category].label} · {formatColombianNumber(points.length)}</summary>
                  {points.length ? (
                    <ul className="mt-1 max-h-36 overflow-y-auto text-xs">
                      {points.map((point) => <li className="py-1" key={point.id}><a className="underline" href={point.osmUrl}>{point.name}</a></li>)}
                    </ul>
                  ) : <p className="mt-1 text-xs text-stone-600">La capa consultada no registra puntos de esta categoría.</p>}
                </details>
              );
            })}
            <p className="mt-2 text-xs text-stone-600">
              Lugares con nombre dentro del límite mostrado.{" "}
              <a className="underline" href={facts.amenities.source.url}>Servicios en OpenStreetMap</a>{" "}
              · corte {facts.amenities.source.timestamp.slice(0, 10)} ·{" "}
              <a className="underline" href={facts.amenities.source.license}>ODbL</a>{" "}
              · <a className="underline" href="/datos/amenities-osm.json" download>Descargar datos de servicios</a>.
            </p>
          </>
        ) : <p role="status" className="mt-1 text-xs text-stone-600">
          {amenities === null ? "La capa de servicios no está disponible." : "Cargando capa de servicios…"}
        </p>}
      </section>

      <details className="mt-3 border-t border-emerald-200 pt-3">
        <summary className="cursor-pointer font-semibold">Datos para conocer la zona</summary>
        <dl className="mt-2 space-y-3 text-xs leading-relaxed text-stone-700">
          <div>
            <dt className="font-semibold">Seguridad y convivencia</dt>
            <dd>
              <a className="underline" href="https://www.medellin.gov.co/es/secretaria-seguridad/sisc/">Balances oficiales por comuna y corregimiento</a>.</dd>
          </div>
          <div>
            <dt className="font-semibold">Ruido ambiental</dt>
            <dd><Link className="underline" href="/ruido">Consultar indicadores de ruido por barrio</Link>.</dd>
            <dd>Consulta el ruido diurno y nocturno en el punto que te interesa.{" "}
              <a className="underline" href="https://www.metropol.gov.co/area-metropolitana/Pages/Aire/Acciones-%20por-el-territorio/Mapas_de_ruido.aspx">Mapas del Área Metropolitana</a>.</dd>
          </div>
          <div>
            <dt className="font-semibold">Vivienda e inversión</dt>
            <dd><Link className="underline" href="/costo-de-vida">Calcular presupuesto mensual</Link>.</dd>
            <dd>El Observatorio publica ofertas históricas de arriendo y venta, con mapas hasta 2021.{" "}
              <a className="underline" href="https://www.medellin.gov.co/es/secretaria-gestion-y-control-territorial/oime/">Observatorio Inmobiliario de Medellín</a>.</dd>
          </div>
          <div>
            <dt className="font-semibold">Educación, salud y empleo</dt>
            <dd><a className="underline" href="https://www.medellin.gov.co/es/departamento-administrativo-de-planeacion/indicadores-y-estadisticas/">Indicadores territoriales de Planeación</a>.</dd>
          </div>
        </dl>
      </details>

      <p className="mt-3 border-t border-emerald-200 pt-3 text-xs text-stone-700">
        La serie disponible de seguridad abarca toda la ciudad.{" "}
        <Link className="underline" href="/seguridad">Consultar cifras municipales</Link>.
      </p>
      <p className="mt-2 flex flex-wrap gap-x-3 text-xs">
        <a className="underline" href={properties.sourceUrl}>{properties.sourceName}</a>
        <a className="underline" href={properties.licenseUrl}>Licencia de datos</a>
      </p>
    </section>
  );
}
