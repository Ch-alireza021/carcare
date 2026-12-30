import { expect, test } from "@playwright/test";
import { registerDriver } from "./vehicle-fixture";

test("map filters private mechanics by specialty and nearby distance", async ({ page, context, browser, baseURL }) => {
  const origin = baseURL!;
  await registerDriver(page.request, origin);
  await page.goto("/en/mechanics");
  await page.getByText("Add mechanic", { exact: true }).click();
  const form = page.getByRole("form", { name: "Add mechanic" });
  const engine = await form.getByLabel("Engine mechanic").getAttribute("value");
  const brakes = await form.getByLabel("Brake specialist").getAttribute("value");

  for (const point of [
    { name: "Nearby garage", latitude: 35.71, longitude: 51.4, specialty: engine },
    { name: "Distant garage", latitude: 36.3, longitude: 51.4, specialty: brakes },
  ]) {
    const response = await page.request.post("/api/mechanics", {
      headers: { origin },
      data: {
        name: point.name, phone: "", whatsapp: "", favorite: false, notes: "", specialties: [point.specialty],
        location: { latitude: point.latitude, longitude: point.longitude, address: "" },
      },
    });
    expect(response.status()).toBe(201);
  }
  await context.grantPermissions(["geolocation"], { origin });
  await context.setGeolocation({ latitude: 35.7, longitude: 51.4 });
  await page.route("https://tile.openstreetmap.org/**", (route) => route.fulfill({
    contentType: "image/png",
    body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jV1sAAAAASUVORK5CYII=", "base64"),
  }));
  await page.goto("/en/map");
  const results = page.getByRole("region", { name: "Saved locations" });
  await expect(results.getByRole("heading", { name: "Nearby garage" })).toBeVisible();
  await expect(results.getByRole("heading", { name: "Distant garage" })).toBeVisible();
  await page.getByLabel("Filter by specialty").selectOption({ label: "Brake specialist" });
  await expect(results.getByRole("heading", { name: "Nearby garage" })).toHaveCount(0);
  await page.getByLabel("Filter by specialty").selectOption("");
  await page.getByRole("button", { name: "Use my location" }).click();
  await page.getByLabel("Distance from me").selectOption("5");
  await expect(results.getByRole("heading", { name: "Nearby garage" })).toBeVisible();
  await expect(results.getByRole("heading", { name: "Distant garage" })).toHaveCount(0);
  await expect(results.getByRole("link", { name: "Directions" })).toHaveAttribute("href", /openstreetmap\.org\/directions/);

  const other = await browser.newContext({ baseURL });
  try {
    await registerDriver(other.request, origin);
    const otherPage = await other.newPage();
    await otherPage.goto("/en/map");
    await expect(otherPage.getByText("Add a mechanic with coordinates to see it here.")).toBeVisible();
    await expect(otherPage.getByText("Nearby garage")).toHaveCount(0);
  } finally {
    await other.close();
  }
});
