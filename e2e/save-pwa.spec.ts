import { expect, test, type Page } from "@playwright/test";

const META_SAVE_KEY = "drift-meta-v1";
const RUN_SAVE_KEY = "drift-run-v1";

interface PersistedRun {
  state: Record<string, unknown>;
  version?: number;
}

function captureConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      const source = message.location().url;
      errors.push(source ? `${message.text()} (${source})` : message.text());
    }
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

async function writeIdbKey(page: Page, key: string, value: string): Promise<void> {
  await page.evaluate(
    ({ keyName, storedValue }) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("keyval-store");
        request.onupgradeneeded = () => {
          if (!request.result.objectStoreNames.contains("keyval")) {
            request.result.createObjectStore("keyval");
          }
        };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const transaction = request.result.transaction("keyval", "readwrite");
          transaction.onerror = () => reject(transaction.error);
          transaction.oncomplete = () => resolve();
          transaction.objectStore("keyval").put(storedValue, keyName);
        };
      }),
    { keyName: key, storedValue: value },
  );
}

async function readIdbKey(page: Page, key: string): Promise<string | null> {
  return page.evaluate(
    (keyName) =>
      new Promise<string | null>((resolve, reject) => {
        const request = indexedDB.open("keyval-store");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const getRequest = request.result
            .transaction("keyval", "readonly")
            .objectStore("keyval")
            .get(keyName);
          getRequest.onerror = () => reject(getRequest.error);
          getRequest.onsuccess = () =>
            resolve(typeof getRequest.result === "string" ? getRequest.result : null);
        };
      }),
    key,
  );
}

async function openPersistedReward(page: Page): Promise<number> {
  await page.goto("/");
  await page.getByRole("button", { name: /НОВОЕ ПОГРУЖЕНИЕ/i }).click();
  await expect(page.getByRole("button", { name: /^Войти:/i })).toBeVisible();
  await expect.poll(() => readIdbKey(page, RUN_SAVE_KEY)).not.toBeNull();

  const raw = await readIdbKey(page, RUN_SAVE_KEY);
  if (raw === null) throw new Error("New run was not persisted");
  const save = JSON.parse(raw) as PersistedRun;
  const deckSize = (save.state.deck as string[]).length;
  save.state = {
    ...save.state,
    screen: "reward",
    currentNodeId: "reward-source",
    resolvedNodeIds: [],
    mapNodes: [
      {
        id: "reward-source",
        type: "compartment",
        label: "Тестовый отсек",
        next: ["route-left", "route-right"],
        enemyIds: ["scrap-drone"],
      },
      { id: "route-left", type: "shop", label: "Левый шлюз", next: [] },
      { id: "route-right", type: "rest", label: "Правый шлюз", next: [] },
    ],
    displayLayers: [["reward-source"], ["route-left", "route-right"]],
    rewardOffers: ["caustic-charge", "emergency-shield"],
    activeCombatState: null,
    combatSeed: null,
    pendingModuleId: null,
    pendingInjectorId: null,
    lastCombatRewardCredits: 12,
  };
  await writeIdbKey(page, RUN_SAVE_KEY, JSON.stringify(save));

  await page.reload();
  await page.getByRole("button", { name: /ПРОДОЛЖИТЬ/i }).click();
  await expect(page.getByRole("heading", { name: "Награда" })).toBeVisible();
  return deckSize;
}

test("migrates a legacy meta save through normal IndexedDB hydration", async ({ page }) => {
  const consoleErrors = captureConsoleErrors(page);
  await page.goto("/");
  await writeIdbKey(
    page,
    META_SAVE_KEY,
    JSON.stringify({ state: { threatLevelsUnlocked: true }, version: 0 }),
  );

  await page.reload();
  await expect(page.getByRole("button", { name: "Уровень угрозы 5" })).toBeVisible();
  await page.getByRole("button", { name: /НОВОЕ ПОГРУЖЕНИЕ/i }).click();
  await page.getByRole("button", { name: /^Войти:/i }).click();
  await expect(
    page.locator('.combat-onboarding[data-onboarding-step="inspect-intent"]'),
  ).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test("reloads the warmed production PWA shell while offline", async ({ context, page }) => {
  const consoleErrors = captureConsoleErrors(page);
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });

  await context.setOffline(true);
  try {
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: /НОВОЕ ПОГРУЖЕНИЕ/i })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  } finally {
    await context.setOffline(false);
  }
});

for (const rewardPath of ["confirm", "skip"] as const) {
  test(`reward ${rewardPath} reaches and enters a persisted valid route`, async ({ page }) => {
    const consoleErrors = captureConsoleErrors(page);
    const initialDeckSize = await openPersistedReward(page);

    if (rewardPath === "confirm") {
      await page.locator(".reward-card").filter({ hasText: "Едкий заряд" }).click();
      await page.getByRole("button", { name: "Подтвердить выбор" }).click();
    } else {
      await page.getByRole("button", { name: "Пропустить", exact: true }).click();
    }

    const routeLeft = page.getByRole("button", { name: /Левый шлюз/i });
    const routeRight = page.getByRole("button", { name: /Правый шлюз/i });
    await expect(routeLeft).toBeVisible();
    await expect(routeRight).toBeVisible();
    await routeLeft.click();
    const enterRoute = page.getByRole("button", { name: "Войти: Левый шлюз →" });
    await expect(enterRoute).toBeVisible();
    await enterRoute.click();
    await expect(
      page.getByRole("heading", { name: "Терминал снабжения" }),
    ).toBeVisible();

    await expect
      .poll(async () => {
        const raw = await readIdbKey(page, RUN_SAVE_KEY);
        if (raw === null) return null;
        const save = JSON.parse(raw) as PersistedRun;
        return {
          currentNodeId: save.state.currentNodeId,
          deckSize: (save.state.deck as string[]).length,
          screen: save.state.screen,
        };
      })
      .toEqual({
        currentNodeId: "route-left",
        deckSize: rewardPath === "confirm" ? initialDeckSize + 1 : initialDeckSize,
        screen: "shop",
      });
    expect(consoleErrors).toEqual([]);
  });
}
