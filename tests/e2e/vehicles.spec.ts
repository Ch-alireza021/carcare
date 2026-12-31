import { expect, test } from "@playwright/test";
import { createTestVehicle, registerDriver } from "./vehicle-fixture";

const vehiclePhoto = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAIAAAUAAXpeqz8AAAAASUVORK5CYII=",
  "base64",
);

test("vehicle CRUD and dashboard are isolated between accounts", async ({ page, browser, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await registerDriver(page.request, origin);
  await page.goto("/en/vehicles");
  await expect(page.getByText("You have no vehicles yet.")).toBeVisible();
  await page.getByRole("link", { name: "Add vehicle" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Roadster");
  await page.getByLabel("Make", { exact: true }).fill("Test make");
  await page.getByLabel("Model", { exact: true }).fill("Test model");
  await page.getByLabel("Odometer (km)", { exact: true }).fill("34000");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Roadster" })).toBeVisible();
  await expect(page.getByText("34,000", { exact: true })).toBeVisible();
  const path = new URL(page.url()).pathname;
  const id = path.split("/").at(-1);
  const profile = page.getByRole("navigation", { name: "Vehicle profile" });
  await profile.getByRole("link", { name: "Odometer history" }).click();
  await expect(page).toHaveURL(new RegExp(`/vehicles/${id}/odometer$`));
  await expect(profile.getByRole("link", { name: "Odometer history" })).toHaveAttribute("aria-current", "page");
  await page.getByLabel("New odometer reading (km)").fill("34125");
  await page.getByRole("button", { name: "Record odometer" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  const history = page.locator("#odometer");
  await expect(history.getByText("34,125 km", { exact: true })).toBeVisible();
  await expect(history.getByText("34,000 km", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "فارسی" }).click();
  await expect(page).toHaveURL(new RegExp(`/fa/vehicles/${id}/odometer$`));
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(new RegExp(`/en/vehicles/${id}/odometer$`));
  expect((await page.request.post(`/api/vehicles/${id}/odometer`, {
    headers: { origin }, data: { mileage: 34000 },
  })).status()).toBe(409);
  await profile.getByRole("link", { name: "Overview" }).click();
  await expect(page.getByText("34,125", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Edit vehicle" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Updated roadster");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Updated roadster" })).toBeVisible();
  await page.goto("/en");
  await expect(page.getByRole("link", { name: /Updated roadster/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Updated roadster/ }).locator("img")).toHaveAttribute("src", /vehicle-placeholder\.webp/);
  await page.goto("/en/vehicles");
  await expect(page.getByRole("link", { name: "Updated roadster", exact: true }).locator("img")).toHaveAttribute("src", /vehicle-placeholder\.webp/);

  const other = await browser.newContext({ baseURL });
  try {
    const otherPage = await other.newPage();
    await registerDriver(otherPage.request, origin);
    await otherPage.goto("/en");
    await expect(otherPage.getByRole("link", { name: /Updated roadster/ })).toHaveCount(0);
    await otherPage.goto("/en/vehicles");
    await expect(otherPage.getByText("You have no vehicles yet.")).toBeVisible();
    expect((await otherPage.goto(path))?.status()).toBe(404);
    expect((await otherPage.goto(`${path}/odometer`))?.status()).toBe(404);
    expect((await other.request.get(`/api/vehicles/${id}`)).status()).toBe(404);
    const headers = { origin };
    expect((await other.request.post(`/api/vehicles/${id}/odometer`, {
      headers, data: { mileage: 35000 },
    })).status()).toBe(404);
    expect((await other.request.get(`/api/vehicles/${id}/photo`)).status()).toBe(404);
    expect((await other.request.put(`/api/vehicles/${id}/photo`, { headers, data: "test" })).status()).toBe(404);
    expect((await other.request.patch(`/api/vehicles/${id}`, {
      headers,
      data: { name: "Changed", make: "Test", model: "Test", modelYear: null, plate: "" },
    })).status()).toBe(404);
    expect((await other.request.delete(`/api/vehicles/${id}`, { headers })).status()).toBe(404);
  } finally {
    await other.close();
  }

  await page.goto(path);
  await expect(page.getByRole("heading", { name: "Updated roadster" })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete vehicle" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Deleted");
  await expect(page.getByText("You have no vehicles yet.")).toBeVisible();
  expect((await page.goto(path))?.status()).toBe(404);
});

test("vehicle model suggestions follow the selected make and allow custom entries", async ({ page, baseURL }) => {
  await registerDriver(page.request, new URL(baseURL!).origin);
  await page.goto("/en/vehicles/new");
  const make = page.getByLabel("Make", { exact: true });
  const model = page.getByLabel("Model", { exact: true });
  await make.fill("سايپا");
  await make.press("ArrowDown");
  await page.getByRole("button", { name: "SAIPA", exact: true }).press("Enter");
  await expect(make).toHaveValue("SAIPA");
  await model.fill("كوييك");
  await page.getByRole("button", { name: "Quick", exact: true }).click();
  await expect(model).toHaveValue("Quick");

  await make.fill("Local Coachworks");
  await expect(model).toHaveValue("");
  await model.fill("Custom Touring");
  await page.getByLabel("Name", { exact: true }).fill("Weekend car");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Weekend car" })).toBeVisible();
  await page.getByRole("link", { name: "Edit vehicle" }).click();
  await expect(make).toHaveValue("Local Coachworks");
  await expect(model).toHaveValue("Custom Touring");
});

test("vehicle photos are previewed, uploaded on retry, and served privately", async ({ page, baseURL, request }) => {
  await registerDriver(page.request, new URL(baseURL!).origin);
  let uploads = 0;
  const image = vehiclePhoto;
  await page.route(/\/api\/vehicles\/[^/]+\/photo$/, async (route) => {
    expect(route.request().method()).toBe("PUT");
    expect(route.request().postDataBuffer()).toEqual(image);
    uploads += 1;
    if (uploads === 1) await route.fulfill({ status: 503, json: { ok: false } });
    else await route.continue();
  });

  await page.goto("/en/vehicles/new");
  await page.getByLabel("Name", { exact: true }).fill("Photo roadster");
  await page.getByLabel("Make", { exact: true }).fill("Test make");
  await page.getByLabel("Model", { exact: true }).fill("Test model");
  const chooser = page.locator('input[type="file"]');
  await chooser.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("not an image") });
  await expect(page.getByRole("alert").filter({ hasText: "Choose a PNG, JPEG, or WebP up to 3 MB." })).toBeVisible();
  await chooser.setInputFiles({ name: "roadster.png", mimeType: "image/png", buffer: image });
  await expect(page.getByRole("img", { name: "Vehicle photo" })).toHaveJSProperty("complete", true);
  await expect.poll(() => page.getByRole("img", { name: "Vehicle photo" }).evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Vehicle details were saved." })).toBeVisible();
  await page.getByRole("button", { name: "Retry photo upload" }).click();
  await expect(page.getByRole("heading", { name: "Photo roadster" })).toBeVisible();
  const photo = page.getByRole("img", { name: "Vehicle photo" });
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
  const src = await photo.getAttribute("src");
  if (!src) throw new Error("Missing vehicle photo URL");
  const response = await page.request.get(src);
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("private, no-store");
  expect(await response.body()).toEqual(image);
  expect((await request.get(src)).status()).toBe(401);

  await page.getByRole("link", { name: "Edit vehicle" }).click();
  await expect(page.getByRole("heading", { name: "Edit vehicle" })).toBeVisible();
  await chooser.setInputFiles({ name: "replacement.png", mimeType: "image/png", buffer: image });
  await expect(page.getByText("replacement.png")).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Photo roadster" })).toBeVisible();
  await expect(photo).not.toHaveAttribute("src", src);
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
  await page.goto("/en/vehicles");
  await expect(page.getByRole("link", { name: "Photo roadster" })).toHaveCount(1);
  expect(uploads).toBe(3);
});

test("Persian vehicle photo form reports upload progress, failure, and confirmed storage", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await registerDriver(page.request, origin);
  const id = await createTestVehicle(page.request, origin);
  await page.goto(`/fa/vehicles/${id}`);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

  const section = page.getByRole("heading", { name: "عکس خودرو" }).locator("..");
  const chooser = section.locator('input[type="file"]');
  const upload = section.getByRole("button", { name: "بارگذاری عکس", exact: true });
  const saved = page.getByTestId("action-toast");
  await chooser.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("invalid image") });
  await expect(section.getByRole("alert")).toHaveText("عکس PNG، JPEG یا WebP تا ۳ مگابایت انتخاب کنید.");
  await expect(upload).toHaveCount(0);

  await chooser.setInputFiles({ name: "car.png", mimeType: "image/png", buffer: vehiclePhoto });
  const endpoint = `/api/vehicles/${id}/photo`;
  await page.route(endpoint, async (route) => {
    try {
      await expect(section.locator("form")).toHaveAttribute("aria-busy", "true");
      await expect(section.getByRole("button", { name: "در حال ذخیره…" })).toBeDisabled();
    } finally {
      await route.fulfill({ status: 503, json: { error: "storageUnavailable" } });
    }
  }, { times: 1 });
  await upload.click();
  await expect(section.getByRole("alert")).toHaveText("بارگذاری عکس انجام نشد. دوباره تلاش کنید.");
  await expect(saved).toHaveText("بارگذاری عکس انجام نشد. دوباره تلاش کنید.");
  await expect(saved.locator("..")).toHaveAttribute("data-tone", "error");
  await expect(section.getByText("car.png", { exact: true })).toBeVisible();

  const successfulUpload = page.waitForResponse((response) =>
    new URL(response.url()).pathname === endpoint && response.request().method() === "PUT");
  await upload.click();
  expect((await successfulUpload).ok()).toBe(true);
  await expect(saved).toHaveText("ذخیره شد");
  await page.reload();
  const photo = section.getByRole("img", { name: "عکس خودرو" });
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
  expect(await (await page.request.get(endpoint)).body()).toEqual(vehiclePhoto);
});
