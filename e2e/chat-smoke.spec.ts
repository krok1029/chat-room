import { expect, test, type Browser, type Page } from "@playwright/test";

test.describe("chat smoke", () => {
  test("creates a room, sends messages across two sessions, and avoids mobile overflow", async ({
    browser,
    page,
  }) => {
    const suffix = Date.now().toString(36);
    const firstName = `Alice ${suffix}`;
    const secondName = `Bob ${suffix}`;
    const firstMessage = `hello from ${firstName}`;
    const secondMessage = `reply from ${secondName}`;

    await createRoom(page, firstName);
    await expectNoHorizontalOverflow(page);

    const roomUrl = page.url();

    await sendMessage(page, firstMessage);
    await expect(page.getByText(firstMessage)).toBeVisible();

    const secondPage = await joinRoomInNewSession(browser, roomUrl, secondName);

    try {
      await expectNoHorizontalOverflow(secondPage);
      await expect(secondPage.getByText(firstMessage)).toBeVisible();

      await sendMessage(secondPage, secondMessage);
      await expect(page.getByText(secondMessage)).toBeVisible();
      await expect(secondPage.getByText(secondMessage)).toBeVisible();
      await expect(page.locator('[data-slot="badge"]').filter({ hasText: secondName })).toBeVisible();
    } finally {
      await secondPage.context().close();
    }
  });
});

async function createRoom(page: Page, displayName: string) {
  await page.goto("/");
  await expectNoHorizontalOverflow(page);

  await page.getByLabel("暱稱").fill(displayName);
  await page.getByRole("button", { name: "建立新房間" }).click();
  await page.waitForURL(/\/room\/[A-Z0-9]+$/);
  await expect(page.getByText("聊天室", { exact: true })).toBeVisible();
  await expect(page.getByText(displayName, { exact: true })).toBeVisible();
}

async function joinRoomInNewSession(
  browser: Browser,
  roomUrl: string,
  displayName: string,
) {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(roomUrl);
  await page.getByLabel("Display name").fill(displayName);
  await page.getByRole("button", { name: "進入聊天室" }).click();
  await expect(page.getByText("聊天室", { exact: true })).toBeVisible();
  await expect(page.getByText(displayName, { exact: true })).toBeVisible();

  return page;
}

async function sendMessage(page: Page, message: string) {
  await page.getByRole("textbox", { name: "Message" }).fill(message);
  await page.getByRole("button", { name: "Send message" }).click();
}

async function expectNoHorizontalOverflow(page: Page) {
  const hasHorizontalOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth;
  });

  expect(hasHorizontalOverflow).toBe(false);
}
