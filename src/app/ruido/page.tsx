import Link from "next/link";
import { Suspense } from "react";
import { aburraNoiseReportUrl, noiseReportUrl } from "@/config/noise";
import { additionalCities } from "@/config/cities";
import { urbanNoiseExposure } from "@/data/aburra-noise-2022";
import { MunicipalNoiseTable } from "./municipal-noise-table";
import { NoiseDirectory } from "./noise-directory";

export const metadata = { title: "Ruido ambiental por barrio en Medellín" };
export const dynamic = "force-static";
const municipalProfileSlugs = additionalCities.map(({ slug }) => slug)
  .filter((slug) => Object.hasOwn(urbanNoiseExposure, slug));

export default function NoisePage() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-8 sm:px-9">
      <Link href="/" className="text-sm font-semibold text-emerald-950 underline underline-offset-4">Volver al mapa</Link>
      <h1 className="mt-4 font-editorial text-4xl tracking-tight text-emerald-950 sm:text-5xl">Ruido ambiental en Medellín</h1>
      <p className="mt-3 max-w-prose text-stone-700">
        Consulta los indicadores de exposición al ruido de día y de noche por barrio, según el estudio de 2022 del Área Metropolitana del Valle de Aburrá.
      </p>
      <a href="#municipios" className="mt-2 inline-block text-sm font-semibold underline underline-offset-4">Comparar municipios del Valle de Aburrá</a>
      <Suspense fallback={<p className="mt-6 text-sm text-stone-700">Cargando registros de ruido…</p>}>
        <NoiseDirectory />
      </Suspense>
      <section aria-labelledby="noise-method" className="mt-6 max-w-prose border-t border-stone-300 pt-4 text-sm leading-relaxed text-stone-700">
        <h2 id="noise-method" className="font-semibold text-emerald-950">Cómo leer estas cifras</h2>
        <p className="mt-1">Gdn y Gnight resumen la exposición al ruido ambiental en un indicador por barrio para cada periodo. El modelo incluye tráfico, transporte férreo, aeropuerto e industria. La exposición puede variar entre calles y dentro de una vivienda. Para bares y otros comercios se requieren mediciones específicas.</p>
        <p className="mt-1">La consulta muestra 270 registros territoriales de la tabla. El total distrital está en el informe. Los valores de 0,00 se muestran como «Sin dato» para evitar interpretarlos como silencio.</p>
        <a className="mt-2 inline-block font-medium underline underline-offset-4" href={noiseReportUrl + "#page=30"}>Informe oficial · tabla 7</a>
      </section>
      <section id="municipios" aria-labelledby="municipal-noise" className="mt-8 scroll-mt-4 border-t border-stone-300 pt-5">
        <h2 id="municipal-noise" className="font-editorial text-2xl text-emerald-950">Ruido en el Valle de Aburrá</h2>
        <p className="mt-2 max-w-prose text-sm text-stone-700">El estudio estima qué proporción de habitantes de cada cabecera urbana estuvo expuesta por encima del umbral de su horario. Los valores resumen el área urbana de cada municipio.</p>
        <MunicipalNoiseTable profileSlugs={municipalProfileSlugs} />
        <a href={aburraNoiseReportUrl} className="mt-2 inline-block text-sm font-semibold underline underline-offset-4">Informe del Área Metropolitana · tabla 3</a>
        <a href="/ruido/municipios.csv" download className="ml-4 mt-2 inline-block text-sm font-semibold underline underline-offset-4">Descargar comparación municipal en CSV</a>
      </section>
    </main>
  );
}
