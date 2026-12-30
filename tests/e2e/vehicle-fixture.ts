import { randomUUID } from "node:crypto";
import { expect, type APIRequestContext } from "@playwright/test";

export async function registerDriver(request: APIRequestContext, origin: string) {
  const response = await request.post("/api/auth/register", {
    headers: { origin, "x-carcare-locale": "en" },
    data: { name: "Test driver", email: `${randomUUID()}@example.test`, password: "local-e2e-password" },
  });
  expect(response.status()).toBe(200);
}

export async function createTestVehicle(request: APIRequestContext, origin: string) {
  const response = await request.post("/api/vehicles", {
    headers: { origin },
    data: { name: "Test car", make: "Test make", model: "Test model", modelYear: 2020, plate: "", currentMileage: 10000 },
  });
  expect(response.status()).toBe(201);
  return (await response.json() as { id: string }).id;
}
