import { expect, test } from "@playwright/test";
import { registerDriver } from "./vehicle-fixture";

test("map filters private mechanics by specialty and nearby distance", async ({ page, context, browser, baseURL }) => {
  const origin = baseURL!;
  await registerDriver(page.request, origin);
  await page.goto("/en/mechanics");
  await page.getByRole("button", { name: "Add mechanic", exact: true }).click();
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
  await page.locator("summary").getByText("Filters for Saved locations", { exact: true }).click();
  await page.getByLabel("Filter by specialty").selectOption({ label: "Brake specialist" });
  await expect(results.getByRole("heading", { name: "Nearby garage" })).toHaveCount(0);
  await page.getByLabel("Filter by specialty").selectOption("");
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(page.getByRole("img", { name: "My position" })).toBeVisible();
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

test("a mechanic can be pinned on the map and reached with live route guidance", async ({ page, context, browser, baseURL }) => {
  const origin = baseURL!;
  await registerDriver(page.request, origin);
  await context.grantPermissions(["geolocation"], { origin });
  await context.setGeolocation({ latitude: 35.68, longitude: 51.38 });
  await page.route("https://tile.openstreetmap.org/**", (route) => route.fulfill({
    contentType: "image/png",
    body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jV1sAAAAASUVORK5CYII=", "base64"),
  }));
  await page.goto("/en/mechanics");
  await page.getByRole("button", { name: "Add mechanic", exact: true }).click();
  const form = page.getByRole("form", { name: "Add mechanic" });
  await form.getByLabel("Mechanic name", { exact: true }).fill("Map pin garage");
  await page.route("**/api/mechanic-address", (route) =>
    route.fulfill({ json: { address: "Sample street, Tehran" } }));
  const worker = page.waitForResponse((response) =>
    response.url().includes("/api/map-worker?v=") && response.ok());
  await form.getByRole("button", { name: "Choose on map" }).click();
  await worker;
  await form.locator("canvas").click();
  await expect(form.getByLabel("Latitude")).not.toHaveValue("");
  await expect(form.getByLabel("Longitude")).not.toHaveValue("");
  await expect(form.getByLabel("Address", { exact: true })).toHaveValue("Sample street, Tehran");
  await form.getByLabel("Address", { exact: true }).fill("Sample street, Tehran, workshop 12");
  const latitude = Number(await form.getByLabel("Latitude").inputValue());
  const longitude = Number(await form.getByLabel("Longitude").inputValue());
  const saved = page.waitForResponse((response) =>
    response.url().endsWith("/api/mechanics") && response.request().method() === "POST");
  await form.getByRole("button", { name: "Save" }).click();
  const response = await saved;
  expect(response.status()).toBe(201);
  expect(response.request().postDataJSON().location.address).toBe("Sample street, Tehran, workshop 12");
  const { id } = await response.json();
  const garage = page.locator("article").filter({ has: page.getByRole("heading", { name: "Map pin garage" }) });
  await garage.getByText("Open route in another maps app", { exact: true }).click();
  await expect(garage.getByRole("link", { name: "Neshan" })).toHaveAttribute(
    "href", `https://neshan.org/maps/routing/car/destination/${latitude},${longitude}`);
  await expect(garage.getByRole("link", { name: "Balad" })).toHaveAttribute(
    "href", `https://balad.ir/directions/driving?destination=${longitude}%2C${latitude}`);

  const other = await browser.newContext({ baseURL });
  try {
    await registerDriver(other.request, origin);
    expect((await other.request.post("/api/mechanic-route", {
      headers: { origin }, data: { mechanicId: id, origin: { latitude: 35.68, longitude: 51.38 } },
    })).status()).toBe(404);
  } finally {
    await other.close();
  }

  await page.route("**/api/mechanic-route", async (request) => {
    expect(request.request().postDataJSON()).toEqual({ mechanicId: id, origin: { latitude: 35.68, longitude: 51.38 } });
    await request.fulfill({ json: {
      coordinates: [[51.38, 35.68], [51.384, 35.685], [longitude, latitude]], distance: 1400, duration: 300,
      steps: [
        { location: { latitude: 35.68, longitude: 51.38 }, type: "depart", name: "", distance: 700 },
        { location: { latitude: 35.685, longitude: 51.384 }, type: "turn", modifier: "right", name: "Test street", distance: 700 },
        { location: { latitude, longitude }, type: "arrive", name: "", distance: 0 },
      ],
    } });
  });
  await page.getByRole("link", { name: "Route to mechanic" }).click();
  await expect(page).toHaveURL(new RegExp(`/en/map\\?mechanic=${id}$`));
  const guidance = page.getByRole("region", { name: "Driving route" });
  await guidance.getByRole("button", { name: "Route in CarCare" }).click();
  await expect(guidance.getByText("1.4 km · about 5 min")).toBeVisible();
  await expect(guidance.getByText(/^Turn right · .+ away$/)).toBeVisible();
  await context.setGeolocation({ latitude, longitude });
  await expect(guidance.getByText("You are near the destination.")).toBeVisible();
  await guidance.getByRole("button", { name: "End route" }).click();
  await expect(guidance.getByText("1.4 km · about 5 min")).toHaveCount(0);
  await guidance.getByText("Open route in another maps app", { exact: true }).click();
  await page.route("https://www.google.com/maps/dir/**", (request) => request.fulfill({ body: "Directions" }));
  await guidance.getByRole("link", { name: "Google Maps" }).click();
  await expect(page).toHaveURL((url) => url.hostname === "www.google.com" &&
    url.searchParams.get("destination") === `${latitude},${longitude}` && url.searchParams.get("travelmode") === "driving");
});
