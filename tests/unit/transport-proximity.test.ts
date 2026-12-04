import { expect, it } from "vitest";
import type { TransportStop } from "../../src/config/transport";
import { formatTransportDistance, nearestTransportStops } from "../../src/services/transport-proximity";

const stop = (id: string, lon: number): TransportStop =>
  ({ id, name: id, mode: "metro", lat: 6.25, lon, osmUrl: "https://www.openstreetmap.org/node/" + id });

it("ordena por distancia en línea recta y devuelve las tres más cercanas", () => {
  const point = { lat: 6.25, lon: -75.57 };
  const nearest = nearestTransportStops(point, [
    stop("4", -75.65), stop("2", -75.56), stop("1", point.lon), stop("3", -75.54),
  ]);
  expect(nearest.map(({ stop }) => stop.id)).toEqual(["1", "2", "3"]);
  expect(nearest[0].meters).toBe(0);
  expect(nearest[1].meters).toBeGreaterThan(1000);
  expect(nearestTransportStops(point, [])).toEqual([]);
  const tied = ["4", "3", "2", "1"].map((id) => stop(id, point.lon));
  expect(nearestTransportStops(point, tied).map(({ stop }) => stop.id)).toEqual(["1", "2", "3"]);
});

it("formatea metros y kilómetros en español colombiano", () => {
  expect(formatTransportDistance(325.3)).toBe("325 m");
  expect(formatTransportDistance(1500)).toBe("1,5 km");
});
