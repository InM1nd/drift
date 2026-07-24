import { describe, expect, it } from "vitest";
import { BOSS_BALANCE_SCENARIOS, runBalanceScenario } from "./balanceScenarios";

const EXPECTED_RESULTS: Record<
  string,
  { outcome: "victory"; turns: number; playerHp: number; enemyHp: 0 }
> = {
  "corrosion-t0-seed-1103": { outcome: "victory", turns: 8, playerHp: 32, enemyHp: 0 },
  "corrosion-plus-t2-seed-1109": { outcome: "victory", turns: 7, playerHp: 27, enemyHp: 0 },
  "shield-t0-seed-2203": { outcome: "victory", turns: 16, playerHp: 46, enemyHp: 0 },
  "shield-plus-t2-seed-2207": { outcome: "victory", turns: 6, playerHp: 61, enemyHp: 0 },
  "overdrive-t0-seed-3301": { outcome: "victory", turns: 8, playerHp: 39, enemyHp: 0 },
  "overdrive-plus-t2-seed-3313": { outcome: "victory", turns: 8, playerHp: 40, enemyHp: 0 },
};

describe("fixed-seed boss balance scenarios", () => {
  it.each(BOSS_BALANCE_SCENARIOS)("$id is reproducible and records its inputs/result", (scenario) => {
    const first = runBalanceScenario(scenario);
    const replay = runBalanceScenario(scenario);
    const expected = EXPECTED_RESULTS[scenario.id];

    expect(expected).toBeDefined();
    expect(replay).toEqual(first);
    expect(first).toMatchObject({
      scenarioId: scenario.id,
      archetype: scenario.archetype,
      seed: scenario.seed,
      deck: scenario.deck,
      enemyId: scenario.enemyId,
      threatLevel: scenario.threatLevel,
    });
    expect(first).toMatchObject(expected);
  });
});
