import "server-only";

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;

  return origin === `${new URL(request.url).protocol}//${host}` ||
    (process.env.NODE_ENV === "production" && origin === `https://${host}`);
}

export async function jsonBody(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return null;
  try {
    return await request.json() as unknown;
  } catch {
    return null;
  }
}
