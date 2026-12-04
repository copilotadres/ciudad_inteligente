import { existsSync } from "node:fs";
import { Client } from "pg";
import { inspectPublicDatabase } from "../src/lib/deployment-config";

const checks = [
  { key: "DATABASE_URL", role: "ciudad_reader", direct: false },
  { key: "DATABASE_URL_DIRECT", role: null, direct: true },
  { key: "DATABASE_URL_INGEST", role: "ciudad_ingest", direct: false },
] as const;

async function checkDatabase({ key, role, direct }: (typeof checks)[number]) {
  const value = process.env[key];
  if (!value?.trim()) return "pendiente de configurar";

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return "URL inválida";
  }
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") return "URL de PostgreSQL inválida";
  if (direct && url.hostname.includes("-pooler.")) return "requiere conexión directa";

  const client = new Client({
    connectionString: value,
    connectionTimeoutMillis: 8_000,
    query_timeout: 8_000,
  });
  try {
    await client.connect();
    if (!role) {
      const { rows } = await client.query<{ can_migrate: boolean }>(
        "SELECT rolcreaterole AND has_database_privilege(current_user, current_database(), 'CREATE') " +
        "AS can_migrate FROM pg_roles WHERE rolname = current_user",
      );
      return rows[0]?.can_migrate ? null : "requiere permisos de migración";
    }

    const { rows } = await client.query<{ member: boolean; allowed: boolean; overprivileged: boolean }>(
      "SELECT EXISTS (SELECT FROM pg_roles r WHERE r.rolname = $1 AND pg_has_role(current_user, r.oid, 'USAGE')) AS member, " +
      "COALESCE(has_table_privilege(current_user, to_regclass('ciudad.territories'), $2), false) AS allowed, " +
      "(pg_has_role(current_user, d.datdba, 'USAGE') OR u.rolsuper OR u.rolbypassrls OR u.rolcreaterole " +
      "OR COALESCE(pg_has_role(current_user, c.relowner, 'USAGE'), false) " +
      "OR EXISTS (SELECT FROM pg_roles r WHERE r.rolname = $3 AND pg_has_role(current_user, r.oid, 'USAGE'))) AS overprivileged " +
      "FROM pg_database d JOIN pg_roles u ON u.rolname = current_user " +
      "LEFT JOIN pg_class c ON c.oid = to_regclass('ciudad.territories') WHERE d.datname = current_database()",
      [role, role === "ciudad_reader" ? "SELECT" : "INSERT", role === "ciudad_reader" ? "ciudad_ingest" : "ciudad_reader"],
    );
    if (rows[0]?.overprivileged) return "requiere un login dedicado con privilegios mínimos";
    return rows[0]?.member && rows[0].allowed ? null : "requiere migración y rol " + role;
  } catch {
    return "no se pudo verificar la conexión y sus permisos";
  } finally {
    await client.end().catch(() => {});
  }
}

async function main() {
  const args = process.argv.slice(2);
  const publicOnly = args.length === 1 && args[0] === "--public";
  const publicLocal = args.length === 1 && args[0] === "--public-local";
  if (args.length && !publicOnly && !publicLocal) {
    console.error("Uso: npm run check:deployment -- [--public | --public-local]");
    process.exitCode = 1;
    return;
  }
  if (publicLocal) {
    console.log("Publicación con datos incluidos: deja DATABASE_URL sin configurar en Vercel.");
    console.log("Este modo no carga .env ni comprueba conexiones. Verifica la compilación y el smoke público.");
    return;
  }
  if (existsSync(".env")) process.loadEnvFile(".env");
  if (publicOnly) {
    const configured = process.env.DATABASE_URL?.trim();
    const publicState = inspectPublicDatabase(configured);
    const issue = publicState === "sin configurar"
      ? null
      : publicState === "verificada"
        ? await checkDatabase(checks[0])
        : publicState;
    const state = publicState === "sin configurar"
      ? "sin configurar, se usará la referencia incluida"
      : issue ?? "verificada";
    console.log("DATABASE_URL — " + state);
    console.log("La consulta pública funciona con los datos incluidos y sin claves de IA.");
    if (issue) process.exitCode = 1;
    return;
  }
  const results = await Promise.all(checks.map(checkDatabase));
  let ready = true;
  for (const [index, { key }] of checks.entries()) {
    const issue = results[index];
    console.log(key + " — " + (issue ?? "verificada"));
    if (issue) ready = false;
  }

  const sync = Boolean(process.env.SYNC_SECRET?.trim());
  console.log("SYNC_SECRET — " + (sync ? "presente, pendiente de prueba funcional" : "pendiente para sincronización automática"));

  console.log(ready && sync
    ? "Conexiones y presencia de la clave verificadas. Falta probar la sincronización."
    : "Configuración pendiente para operar Neon y sincronizar.");
  if (!ready || !sync) process.exitCode = 1;
}

main().catch(() => {
  console.error("Falló la comprobación de configuración.");
  process.exitCode = 1;
});
