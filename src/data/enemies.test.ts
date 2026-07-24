import { describe, expect, it } from "vitest";
import { CARDS } from "./cards";
import { ALL_ENEMIES, BOSS_ENEMIES, ELITE_ENEMIES, ENEMIES } from "./enemies";
import { SIGNAL_EVENTS } from "./events";
import { INJECTORS } from "./injectors";
import { MODULES } from "./modules";

const NEW_NORMAL_IDS = [
  "signal-jammer",
  "pressure-loader",
  "corrosion-cutter",
  "telemetry-harvester",
  "failsafe-brute",
] as const;

const NEW_ELITE_IDS = ["corrosion-choir", "overdrive-bailiff"] as const;
const NEW_BOSS_IDS = ["null-choir-core"] as const;

describe("normal enemy content batch", () => {
  it("reaches the eight-role release floor with five new globally unique ids", () => {
    expect(ENEMIES).toHaveLength(8);
    expect(NEW_NORMAL_IDS.every((id) => ENEMIES.some((enemy) => enemy.id === id))).toBe(true);

    const allIds = [...CARDS, ...ALL_ENEMIES, ...MODULES, ...INJECTORS, ...SIGNAL_EVENTS].map(
      (entry) => entry.id,
    );
    expect(new Set(allIds).size).toBe(allIds.length);
  });

  it("keeps every normal cycle deterministic and within its moveset", () => {
    for (const enemy of ENEMIES) {
      expect(enemy.pattern.kind).toBe("cycle");
      if (enemy.pattern.kind !== "cycle") continue;
      expect(enemy.pattern.sequence.length).toBeGreaterThan(0);
      expect(enemy.pattern.sequence.every((moveIndex) => enemy.moveset[moveIndex] !== undefined)).toBe(true);
    }
  });
});

describe("elite and boss content batch", () => {
  it("reaches the three-elite/two-boss release floor with globally unique ids", () => {
    expect(ELITE_ENEMIES).toHaveLength(3);
    expect(BOSS_ENEMIES).toHaveLength(2);
    expect(NEW_ELITE_IDS.every((id) => ELITE_ENEMIES.some((enemy) => enemy.id === id))).toBe(true);
    expect(NEW_BOSS_IDS.every((id) => BOSS_ENEMIES.some((enemy) => enemy.id === id))).toBe(true);

    const allIds = [...CARDS, ...ALL_ENEMIES, ...MODULES, ...INJECTORS, ...SIGNAL_EVENTS].map(
      (entry) => entry.id,
    );
    expect(new Set(allIds).size).toBe(allIds.length);
  });

  it("keeps every elite cycle non-empty and within its moveset", () => {
    for (const enemy of ELITE_ENEMIES) {
      expect(enemy.pattern.kind).toBe("cycle");
      if (enemy.pattern.kind !== "cycle") continue;
      expect(enemy.pattern.sequence.length).toBeGreaterThan(0);
      expect(enemy.pattern.sequence.every((moveIndex) => enemy.moveset[moveIndex] !== undefined)).toBe(true);
    }
  });
});
