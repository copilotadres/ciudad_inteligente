export function findMissingStaticRoutes(routes: Record<string, unknown>, expected: readonly string[]) {
  return expected.filter((route) => !Object.hasOwn(routes, route));
}
