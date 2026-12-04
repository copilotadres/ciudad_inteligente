import { afterEach, expect, it, vi } from "vitest";
import { GET } from "../../src/app/api/ruido/bogota/route";

const point = "http://localhost/api/ruido/bogota?lat=4.711&lon=-74.0721";

afterEach(() => { vi.unstubAllGlobals(); });

it("permite cachear las bandas verificadas del estudio", async () => {
  const fetch = vi.fn().mockImplementation(async () => Response.json({
    features: [{ attributes: { rango: "60.1 a 65" } }],
  }));
  vi.stubGlobal("fetch", fetch);
  const response = await GET(new Request(point));
  expect(response.headers.get("Cache-Control")).toBe("public, max-age=300, s-maxage=86400");
  expect(await response.json()).toEqual({
    day: { status: "available", label: "60,1–65" },
    night: { status: "available", label: "60,1–65" },
  });
});

it("cachea sin consultar el origen cuando el punto está fuera de Bogotá", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const response = await GET(new Request("http://localhost/api/ruido/bogota?lat=6.25&lon=-75.57"));

  expect(fetch).not.toHaveBeenCalled();
  expect(response.headers.get("Cache-Control")).toBe("public, max-age=300, s-maxage=86400");
  expect(await response.json()).toEqual({
    day: { status: "outside" },
    night: { status: "outside" },
  });
});

it("cachea brevemente una caída parcial del servicio oficial", async () => {
  const fetch = vi.fn(async () => Response.json({ features: [] }))
    .mockRejectedValueOnce(new Error("Servicio no disponible"));
  vi.stubGlobal("fetch", fetch);
  const response = await GET(new Request(point));
  expect(response.headers.get("Cache-Control")).toBe("public, max-age=60, s-maxage=300");
  expect(await response.json()).toEqual({ day: { status: "unavailable" }, night: { status: "outside" } });
});

it("cancela ambas consultas y evita cachear una desconexión", async () => {
  const controller = new AbortController();
  const fetch = vi.fn((_url: URL, { signal }: { signal: AbortSignal }) =>
    new Promise<Response>((_resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    }),
  );
  vi.stubGlobal("fetch", fetch);
  const pending = GET(new Request(point, { signal: controller.signal }));
  expect(fetch).toHaveBeenCalledTimes(2);
  controller.abort();
  const response = await pending;
  expect(fetch.mock.calls.every(([, { signal }]) => signal.aborted)).toBe(true);
  expect(response.status).toBe(499);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
});

it.each([
  { schedule: "ordinaria", layers: ["1", "3"] },
  { schedule: "dominical", layers: ["0", "2"] },
])("consulta las capas de ruido diurno y nocturno para la jornada $schedule", async ({ schedule, layers }) => {
  const fetch = vi.fn<(input: URL) => Promise<Response>>(async () => Response.json({
    features: [{ attributes: { rango: "65.1 a 70" } }],
  }));
  vi.stubGlobal("fetch", fetch);
  const response = await GET(new Request(point + "&jornada=" + schedule));
  const queriedLayers = fetch.mock.calls
    .map(([input]) => new URL(String(input)).pathname.match(/MapServer\/(\d+)\/query$/)?.[1])
    .sort();
  const resultLimits = fetch.mock.calls
    .map(([input]) => new URL(String(input)).searchParams.get("resultRecordCount"));

  expect(queriedLayers).toEqual([...layers].sort());
  expect(resultLimits).toEqual(["2", "2"]);
  expect(await response.json()).toEqual({
    day: { status: "available", label: "65,1–70" },
    night: { status: "available", label: "65,1–70" },
  });
});

it("rechaza y cachea brevemente respuestas con más de dos entidades por capa", async () => {
  const fetch = vi.fn(async () => Response.json({
    features: [
      { attributes: { rango: "60.1 a 65" } },
      { attributes: { rango: "60.1 a 65" } },
      { attributes: { rango: "60.1 a 65" } },
    ],
  }));
  vi.stubGlobal("fetch", fetch);
  const response = await GET(new Request(point));

  expect(response.headers.get("Cache-Control")).toBe("public, max-age=60, s-maxage=300");
  expect(await response.json()).toEqual({
    day: { status: "unavailable" },
    night: { status: "unavailable" },
  });
});

it("cancela una capa que excede el límite de descarga y conserva la otra", async () => {
  const cancel = vi.fn();
  const oversized = new Response(new ReadableStream({
    start(stream) {
      stream.enqueue(new Uint8Array(9 * 1024));
      stream.enqueue(new Uint8Array(9 * 1024));
    },
    cancel,
  }));
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(oversized)
    .mockResolvedValueOnce(Response.json({ features: [] })));
  const response = await GET(new Request(point));
  expect(cancel).toHaveBeenCalledOnce();
  expect(await response.json()).toEqual({ day: { status: "unavailable" }, night: { status: "outside" } });
  expect(response.headers.get("Cache-Control")).toBe("public, max-age=60, s-maxage=300");
});

it("no publica una banda fuera de las clases documentadas", async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ features: [{ attributes: { rango: "80 >" } }] }))
    .mockResolvedValueOnce(Response.json({ features: [{ attributes: { rango: "80.1 a 85" } }] }));
  vi.stubGlobal("fetch", fetch);
  const response = await GET(new Request(point));

  expect(response.headers.get("Cache-Control")).toBe("public, max-age=60, s-maxage=300");
  expect(await response.json()).toEqual({
    day: { status: "available", label: "Más de 80" },
    night: { status: "unavailable" },
  });
});
