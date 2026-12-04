export function publicCacheControl(
  maxAge: number,
  sharedMaxAge = maxAge,
  staleWhileRevalidate = 0,
) {
  const staleDirective = staleWhileRevalidate > 0
    ? ", stale-while-revalidate=" + staleWhileRevalidate
    : "";
  return "public, max-age=" + maxAge + ", s-maxage=" + sharedMaxAge + staleDirective;
}

export function jsonWithCache(
  data: unknown,
  maxAge: number,
  sharedMaxAge = maxAge,
  staleWhileRevalidate = 0,
) {
  return Response.json(data, {
    headers: {
      "Cache-Control": publicCacheControl(maxAge, sharedMaxAge, staleWhileRevalidate),
    },
  });
}
