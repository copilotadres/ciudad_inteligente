import { expect, it } from "vitest";
import { findMissingStaticRoutes } from "../../src/lib/static-routes";

it("detecta rutas públicas que no aparecen en el manifiesto estático", () => {
  expect(findMissingStaticRoutes({ "/": {}, "/mapa": {} }, ["/", "/comparador", "/mapa"]))
    .toEqual(["/comparador"]);
});

it("acepta el manifiesto cuando todas las rutas esperadas están prerenderizadas", () => {
  expect(findMissingStaticRoutes({ "/": {}, "/comparador": {} }, ["/", "/comparador"]))
    .toEqual([]);
});
