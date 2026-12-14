import { expect, test } from "@playwright/test";

test("a new user can configure a model, connect Google and approve one event", async ({
  page,
  request,
  baseURL,
}) => {
  const events = async () => (await request.get("http://127.0.0.1:8799/test/events")).json();
  const before = await events();

  // Only the consent screen is bypassed. The app still validates OAuth state,
  // exchanges the code with fakeGoogle and saves its token for the worker.
  await page.route("https://accounts.google.com/**", async (route) => {
    const auth = new URL(route.request().url());
    const callback = new URL(auth.searchParams.get("redirect_uri")!);
    expect(callback.origin).toBe(baseURL);
    callback.searchParams.set("state", auth.searchParams.get("state")!);
    callback.searchParams.set("code", "fixture-code");
    await route.fulfill({ status: 302, headers: { location: callback.href } });
  });
  await page.goto("/sign-up");
  await expect(page.getByText("Continue with Google")).toBeVisible();
  await page.locator("#name").fill("Ada");
  await page.locator("#email").fill(`ada-${crypto.randomUUID()}@example.com`);
  await expect(page.locator("#password")).toHaveAttribute("minlength", "10");
  await page.locator("#password").fill("local-test-only");
  await page.getByRole("button", { name: "Create account" }).click();

  const composer = page.locator("#home-composer");
  const send = page.getByRole("button", { name: "Send", exact: true });
  const guide = page.getByRole("region", { name: "Your first approval" });
  await expect(guide).toBeVisible();
  await composer.fill("Draft before setup");
  await expect(send).toBeDisabled();
  await composer.clear();
  await guide.getByRole("link", { name: "Set up a model" }).click();
  await page.getByRole("button", { name: "Add model" }).click();
  const picker = page.getByRole("combobox", { name: "Search models" });
  await picker.fill("openai-compatible:calendar-test");
  await picker.press("Enter");
  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  await page.getByRole("link", { name: "Back to Home" }).click();

  await expect(guide).toContainText("calendar-test");
  await guide.getByRole("link", { name: "Connect Google" }).click();
  await page.getByRole("button", { name: "Connect Google" }).click();
  await expect(page.getByText("ada@example.com", { exact: true })).toBeVisible();
  await page.goto("/");
  await guide.getByRole("button", { name: "Try a meeting" }).click();
  await expect(composer).toHaveValue(/Design review.*Do not invite anyone/);
  await expect(composer).toBeEditable();
  await send.click();

  await expect(page).toHaveURL(/\/t\/[^/]+$/);
  const approve = page.getByRole("button", { name: /^Approve/ });
  await expect(approve).toBeVisible();
  await page.reload();
  await expect(approve).toBeVisible();
  await expect(page.locator("time[datetime*='T15:00']")).toContainText("15:00 UTC");
  await expect(page.locator("time[datetime*='T15:30']")).toContainText("15:30 UTC");
  const noGuests = page.getByText("No guests will be invited");
  await expect(noGuests).toBeVisible();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("button", { name: "Edit raw" }).click();
  const editor = page.getByRole("textbox", { name: "Raw input (JSON)" });
  const proposal = JSON.parse(await editor.inputValue());
  expect(proposal.title).toBe("Design review");
  await editor.fill(JSON.stringify({ ...proposal, attendees: ["guest@example.com"] }));
  await expect(noGuests).toBeHidden();
  await expect(page.getByText("Reaches 1 person")).toBeVisible();
  await page.getByRole("button", { name: "Discard edits" }).click();
  await expect(noGuests).toBeVisible();
  expect(await events()).toEqual(before);
  await approve.click();
  const receipt = page.getByRole("region", { name: "Run receipt" });
  await expect(receipt).toContainText("signed", { timeout: 35_000 });
  await expect(receipt).toContainText("calendar-test");
  await expect(receipt).toContainText("Tokens");
  await expect(receipt).toContainText("Total");
  const after = await events();
  expect(after).toHaveLength(before.length + 1);
  const event = after.at(-1);
  expect(event.summary).toBe("Design review");
  expect(event.attendees ?? []).toEqual([]);
  expect(Date.parse(event.end.dateTime) - Date.parse(event.start.dateTime)).toBe(30 * 60_000);
  await page.goto("/");
  await composer.fill("Next task");
  await expect(send).toBeEnabled();
  await expect(guide).toHaveCount(0);
});
