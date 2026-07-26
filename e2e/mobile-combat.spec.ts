import { expect, test } from "@playwright/test";

test.use({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
});

test("mobile combat stays usable at 390x844", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));
  await page.addInitScript(() => {
    Date.now = () => 1_721_868_400_000;
  });

  await page.goto("/");
  await page.getByRole("button", { name: /НОВОЕ ПОГРУЖЕНИЕ/i }).tap();
  await page.getByRole("button", { name: /^Войти:/i }).tap();
  await expect(page.locator(".pixel-combat-screen")).toBeVisible();

  const layout = await page.evaluate(() => {
    const root = document.documentElement;
    const endTurn = document.querySelector<HTMLButtonElement>(".pixel-end-turn");
    return {
      endTurnBottom: endTurn?.getBoundingClientRect().bottom ?? Number.POSITIVE_INFINITY,
      height: innerHeight,
      scrollHeight: root.scrollHeight,
      scrollWidth: root.scrollWidth,
      width: innerWidth,
    };
  });
  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.width);
  expect(layout.scrollHeight).toBeLessThanOrEqual(layout.height);
  expect(layout.endTurnBottom).toBeLessThanOrEqual(layout.height);

  const legendBox = await page.locator(".effect-legend summary").boundingBox();
  expect(legendBox).not.toBeNull();
  expect(legendBox?.width).toBeGreaterThanOrEqual(44);
  expect(legendBox?.height).toBeGreaterThanOrEqual(44);

  const targetedCard = page
    .locator(".card")
    .filter({
      hasText: /Залп|Едкий заряд|Контрудар|Цепная реакция|Прицельный форсаж/,
    })
    .first();
  const enemy = page.locator(".pixel-enemy-card:not([disabled])").first();
  const enemyHp = enemy.locator(".pixel-enemy-values > span").first();
  const hpBefore = Number((await enemyHp.textContent())?.split("/")[0]);

  await targetedCard.tap();
  await expect(targetedCard).toHaveAttribute("aria-pressed", "true");
  await targetedCard.tap();
  await expect(targetedCard).toHaveAttribute("aria-pressed", "false");
  await targetedCard.tap();
  await enemy.tap();

  await expect(page.locator(".card[aria-pressed='true']")).toHaveCount(0);
  await expect
    .poll(async () => Number((await enemyHp.textContent())?.split("/")[0]))
    .toBeLessThan(hpBefore);
  expect(consoleErrors).toEqual([]);
});
