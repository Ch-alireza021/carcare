import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("authentication rejects cross-origin requests and limits repeated login attempts", async ({ request, baseURL }) => {
  const credentials = { email: `${randomUUID()}@example.test`, password: "incorrect-password" };
  const login = "/api/auth/login";
  const rejected = await request.post(login, { headers: { origin: "https://example.test" }, data: credentials });
  expect(rejected.status()).toBe(403);

  for (let attempt = 0; attempt < 8; attempt++) {
    const response = await request.post(login, { headers: { origin: baseURL! }, data: credentials });
    expect(response.status()).toBe(401);
  }

  const limited = await request.post(login, { headers: { origin: baseURL! }, data: credentials });
  expect(limited.status()).toBe(429);
  expect(limited.headers()["retry-after"]).toBe("900");
  expect(limited.headers()["cache-control"]).toContain("no-store");
  expect(limited.headers()["x-content-type-options"]).toBe("nosniff");
  expect(limited.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
});
