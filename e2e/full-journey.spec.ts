import { expect, test, type Page } from "@playwright/test";

const RUN_SAVE_KEY = "drift-run-v1";

interface PersistedRun {
  state: Record<string, unknown>;
  version?: number;
}

function captureErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

async function readRunSave(page: Page): Promise<PersistedRun | null> {
  const raw = await page.evaluate(
    (key) =>
      new Promise<string | null>((resolve, reject) => {
        const request = indexedDB.open("keyval-store");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const getRequest = request.result
            .transaction("keyval", "readonly")
            .objectStore("keyval")
            .get(key);
          getRequest.onerror = () => reject(getRequest.error);
          getRequest.onsuccess = () =>
            resolve(typeof getRequest.result === "string" ? getRequest.result : null);
        };
      }),
    RUN_SAVE_KEY,
  );
  return raw === null ? null : (JSON.parse(raw) as PersistedRun);
}

async function writeRunSave(page: Page, save: PersistedRun): Promise<void> {
  await page.evaluate(
    ({ key, value }) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("keyval-store");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const transaction = request.result.transaction("keyval", "readwrite");
          transaction.onerror = () => reject(transaction.error);
          transaction.oncomplete = () => resolve();
          transaction.objectStore("keyval").put(value, key);
        };
      }),
    { key: RUN_SAVE_KEY, value: JSON.stringify(save) },
  );
}

function activeCombat(save: PersistedRun | null): Record<string, unknown> | null {
  const combat = save?.state.activeCombatState;
  return combat !== null && typeof combat === "object"
    ? (combat as Record<string, unknown>)
    : null;
}

async function enterCurrentNode(page: Page, label: string): Promise<void> {
  await page.getByRole("button", { name: `Войти: ${label} →` }).click();
}

async function playOneAttack(page: Page): Promise<void> {
  const card = page.locator(".card:not(.insufficient):not([disabled])").first();
  const enemy = page.locator(".pixel-enemy-card:not([disabled])").first();
  await card.click();
  await expect(card).toHaveAttribute("aria-pressed", "true");
  await enemy.click();
}

async function winCombat(page: Page): Promise<void> {
  for (let turn = 0; turn < 30; turn += 1) {
    const continueButton = page.getByRole("button", { name: "Продолжить →" });
    if (await continueButton.isVisible()) {
      await continueButton.click();
      return;
    }

    await playOneAttack(page);
    if (await continueButton.isVisible()) {
      await continueButton.click();
      return;
    }
    await page.locator(".pixel-end-turn").click();
  }
  throw new Error("Combat did not resolve within 30 turns");
}

test("full R5 journey reaches victory through real UI", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = captureErrors(page);
  await page.addInitScript(() => {
    Date.now = () => 1_721_868_400_000;
  });

  await page.goto("/");
  await page.getByRole("button", { name: /НОВОЕ ПОГРУЖЕНИЕ/i }).click();
  await expect(page.getByRole("button", { name: /^Войти:/i })).toBeVisible();
  await expect.poll(() => readRunSave(page)).not.toBeNull();

  const save = await readRunSave(page);
  if (save === null) throw new Error("New run was not persisted");
  save.state = {
    ...save.state,
    screen: "map",
    credits: 999,
    deck: Array.from({ length: 5 }, () => "overheated-barrel"),
    player: { hp: 999, maxHp: 999 },
    mapNodes: [
      {
        id: "journey-normal",
        type: "compartment",
        label: "Контрольный отсек",
        next: ["journey-rest"],
        enemyIds: ["failsafe-brute"],
      },
      {
        id: "journey-rest",
        type: "rest",
        label: "Ремонтный отсек",
        next: ["journey-elite"],
      },
      {
        id: "journey-elite",
        type: "elite",
        label: "Элитный страж",
        next: ["journey-boss"],
        enemyIds: ["guardian-hexapod"],
      },
      {
        id: "journey-boss",
        type: "boss",
        label: "Ядро Остова",
        next: [],
        enemyIds: ["core-guardian"],
      },
    ],
    displayLayers: [
      ["journey-normal"],
      ["journey-rest"],
      ["journey-elite"],
      ["journey-boss"],
    ],
    currentNodeId: "journey-normal",
    resolvedNodeIds: [],
    combatSeed: null,
    activeCombatState: null,
    runOutcome: null,
    rewardOffers: [],
    shopOffers: [],
  };
  await writeRunSave(page, save);

  await page.reload();
  await page.getByRole("button", { name: /ПРОДОЛЖИТЬ/i }).click();
  await enterCurrentNode(page, "Контрольный отсек");
  await expect(page.locator(".combat-onboarding")).toBeVisible();
  await page.getByRole("button", { name: "Пропустить", exact: true }).click();
  await expect(page.locator(".combat-onboarding")).toHaveCount(0);

  const firstEnemyHp = page.locator(".pixel-enemy-values > span").first();
  const hpBefore = await firstEnemyHp.textContent();
  await playOneAttack(page);
  const hpAfter = await firstEnemyHp.textContent();
  expect(hpAfter).not.toBe(hpBefore);
  await expect
    .poll(async () => {
      const combat = activeCombat(await readRunSave(page));
      const enemies = combat?.enemies as Array<{ hp?: number }> | undefined;
      return enemies?.[0]?.hp;
    })
    .toBe(Number(hpAfter?.split("/")[0]));

  const snapshotS = await readRunSave(page);
  const combatS = activeCombat(snapshotS);
  if (snapshotS === null || combatS === null) throw new Error("Combat snapshot S was not persisted");
  const turnS = combatS.turn;
  if (typeof turnS !== "number") throw new Error("Combat snapshot S has no turn");

  await page.locator(".pixel-end-turn").click();
  await expect
    .poll(async () => activeCombat(await readRunSave(page))?.turn)
    .toBe(turnS + 1);
  const combatA = activeCombat(await readRunSave(page));
  if (combatA === null) throw new Error("Combat snapshot A was not persisted");

  await writeRunSave(page, snapshotS);
  await page.reload();
  await page.getByRole("button", { name: /ПРОДОЛЖИТЬ/i }).click();
  await expect(page.locator(".combat-onboarding")).toHaveCount(0);
  await expect(firstEnemyHp).toHaveText(hpAfter ?? "");
  await page.locator(".pixel-end-turn").click();
  await expect
    .poll(async () => activeCombat(await readRunSave(page))?.turn)
    .toBe(turnS + 1);
  const combatB = activeCombat(await readRunSave(page));
  expect(combatB).toEqual(combatA);

  await winCombat(page);

  await expect(page.getByRole("heading", { name: "Награда" })).toBeVisible();
  await page.getByRole("button", { name: "Пропустить", exact: true }).click();
  await enterCurrentNode(page, "Ремонтный отсек");
  await expect(page.getByRole("heading", { name: "Ремонтный отсек" })).toBeVisible();
  await page.locator(".rest-screen .reward-card").first().click();

  await enterCurrentNode(page, "Элитный страж");
  await winCombat(page);
  await expect(page.getByRole("heading", { name: "Награда" })).toBeVisible();
  await page.getByRole("button", { name: "Пропустить", exact: true }).click();

  await enterCurrentNode(page, "Ядро Остова");
  await winCombat(page);
  await expect(page.getByRole("heading", { name: "Забег пройден" })).toBeVisible();
  expect(errors).toEqual([]);
});
