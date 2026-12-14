import { expect, test, type Page } from "@playwright/test";

/**
 * Dated end-to-end proof that the product renders and the floor takes a script.
 *
 * Every test collects uncaught page errors (`pageerror`) and fails if any fire.
 * Network 404s (Archive.org prints and thumbnails can go missing) are not
 * errors here; they have UI fallbacks.
 */

const WRITE = process.env.E2E_WRITE !== "0";

const ROUTES: { path: string; heading: RegExp }[] = [
  { path: "/", heading: /Script in\. Coverage, board, and days out\./ },
  { path: "/watch", heading: /.+/ }, // hero billboard: a rotating title name
  { path: "/ingest", heading: /Drop a script on the floor\./ },
  { path: "/pipeline", heading: /Every job, every state\./ },
  { path: "/bible", heading: /Characters, places, things\./ },
];

const TINY_SCRIPT = `INT. PROJECTION BOOTH - NIGHT

A single reel spins down. MARA (40s, projectionist) watches the last frame burn white.

MARA
That's the end of it.

EXT. ALLEY BEHIND THE THEATRE - CONTINUOUS

Rain on sodium light. Mara steps out, locks the door, and does not look back.
`;

function trackPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  return errors;
}

for (const route of ROUTES) {
  test(`${route.path} renders its main heading with no page errors`, async ({ page }) => {
    const errors = trackPageErrors(page);
    const res = await page.goto(route.path);
    expect(res?.ok(), `${route.path} responded ${res?.status()}`).toBeTruthy();
    const h1 = page.getByRole("heading", { level: 1 }).first();
    await expect(h1).toBeVisible();
    await expect(h1).toHaveText(route.heading);
    expect(errors, `page errors on ${route.path}`).toEqual([]);
  });
}

test("Watch: opening a title shows its detail page and the player mounts", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("/watch");

  // First title card or billboard link; the catalog is static so one always exists.
  const titleLink = page.locator('a[href^="/watch/title/"]').first();
  await expect(titleLink).toBeAttached();
  const href = await titleLink.getAttribute("href");
  expect(href).toBeTruthy();
  await page.goto(href!);

  const detailHeading = page.getByRole("heading", { level: 1 }).first();
  await expect(detailHeading).toBeVisible();
  await expect(detailHeading).not.toHaveText(/Title not in the vault/);

  // Play (or Resume / Play again) leads to the player route.
  const play = page.locator('a[href^="/watch/play/"]').first();
  await expect(play).toBeVisible();
  await play.click();
  await expect(page).toHaveURL(/\/watch\/play\//);

  // HTML5 video, Archive.org embed, or the Night Shift director's animatic.
  const player = page
    .locator("video, iframe")
    .or(page.getByText(/Director’s animatic/))
    .first();
  await expect(player).toBeAttached();
  await expect(page.getByRole("heading", { level: 1, name: /No such title/ })).toHaveCount(0);

  expect(errors, "page errors on the Watch title/player flow").toEqual([]);
});

test("Ingest: a tiny script becomes a job that shows on the Pipeline", async ({ page }) => {
  test.skip(!WRITE, "E2E_WRITE=0: read-only run against a shared deployment");

  const errors = trackPageErrors(page);
  await page.goto("/ingest");

  const title = `E2E smoke ${new Date().toISOString().slice(0, 16)}`;
  const submit = page.getByRole("button", { name: "Submit job" });
  const screenplay = page.getByLabel("Screenplay", { exact: true });

  // Submit is disabled until the screenplay has text — the form's own validation.
  await expect(submit).toBeDisabled();

  // The page is server-rendered; input typed before React hydrates never reaches
  // state. Re-fill until the form reacts, which is the hydration signal.
  await expect(async () => {
    await screenplay.fill(TINY_SCRIPT);
    await expect(submit).toBeEnabled({ timeout: 1_000 });
  }).toPass({ timeout: 30_000 });
  await page.getByLabel("Title", { exact: true }).fill(title);

  await submit.click();

  // Without XAI_API_KEY the pipeline runs the heuristic engine; either way the
  // form navigates to the job workspace once the job exists.
  await expect(page).toHaveURL(/\/jobs\/[^/]+$/, { timeout: 45_000 });
  await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(title);
  await expect(page.getByRole("heading", { level: 1 }).first()).not.toHaveText(
    /This job is not on the floor/,
  );

  await page.goto("/pipeline");
  const card = page.locator('a[href^="/jobs/"]', { hasText: title }).first();
  await expect(card).toBeVisible();

  expect(errors, "page errors on the ingest flow").toEqual([]);
});
