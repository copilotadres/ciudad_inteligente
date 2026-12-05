import Link from "next/link";
import { cities } from "@/config/cities";
import { airQualityObservations } from "@/data/aburra-air-2025";
import { urbanNoiseExposure } from "@/data/aburra-noise-2022";
import { cityInflation } from "@/data/city-inflation";
import { CityDirectory } from "./city-directory";

export const metadata = { title: "Ciudades de Colombia" };
export const dynamic = "force-static";
const directory = cities.map(({ slug, name, department }) => ({
  slug,
  name,
  department,
  security: slug === "medellin",
  noise: slug === "bogota" ? "Ruido por punto" :
    slug === "medellin" ? "Ruido por barrio" :
      Object.hasOwn(urbanNoiseExposure, slug) ? "Ruido en la cabecera urbana" : undefined,
  air: Object.hasOwn(airQualityObservations, slug),
  prices: cityInflation.cities.some((city) => city.slug === slug),
}));

export default function CitiesPage() {
  return (
    <main className="mx-auto max-w-4xl px-5 py-8 sm:px-9">
      <Link href="/" className="text-sm font-semibold text-emerald-950 underline underline-offset-4">Inicio</Link>
      <h1 className="mt-4 font-editorial text-4xl tracking-tight text-emerald-950 sm:text-5xl">Ciudades de Colombia</h1>
      <CityDirectory cities={directory} />
    </main>
  );
}
