import { describe, expect, it } from "vitest";
import { getEnemyById } from "../data/enemies";
import type { EnemyAction } from "../types";
import { peekNextMove } from "./enemyAi";
import type { EnemyCombatantState } from "./combatState";

function bossState(hp: number, maxHp: number, moveIndex = 0): EnemyCombatantState {
  return {
    enemyId: "core-guardian",
    name: "Ядро-Страж",
    hp,
    maxHp,
    shield: 0,
    retainShield: false,
    statuses: {},
    moveIndex,
  };
}

function normalState(enemyId: string, moveIndex: number): EnemyCombatantState {
  const enemy = getEnemyById(enemyId);
  return {
    enemyId,
    name: enemy.name,
    hp: enemy.hpRange[0],
    maxHp: enemy.hpRange[0],
    shield: 0,
    retainShield: false,
    statuses: {},
    moveIndex,
  };
}

describe("peekNextMove — паттерн phase (Ядро-Страж, docs/04-enemies.md)", () => {
  it("выше порога HP использует паттерн before", () => {
    expect(peekNextMove(bossState(155, 155))).toEqual({ kind: "damage", amount: 10 });
  });

  it("на пороге 50% и ниже переключается на паттерн after, первым ходом — призыв подкрепления", () => {
    expect(peekNextMove(bossState(77, 155))).toEqual({ kind: "summon", enemyId: "sanitation-drone" });
    expect(peekNextMove(bossState(70, 155))).toEqual({ kind: "summon", enemyId: "sanitation-drone" });
  });

  it("после призыва цикл фазы 2 идёт: урон → Коррозия на себя → Коррозия на игрока", () => {
    expect(peekNextMove(bossState(70, 155, 1))).toEqual({ kind: "damage", amount: 12 });
    expect(peekNextMove(bossState(70, 155, 2))).toEqual({
      kind: "applyStatus",
      status: "corrosion",
      stacks: 3,
      target: "self",
    });
    expect(peekNextMove(bossState(70, 155, 3))).toEqual({
      kind: "applyStatus",
      status: "corrosion",
      stacks: 3,
      target: "player",
    });
  });
});

describe("peekNextMove — новые рядовые роли (docs/04-enemies.md)", () => {
  const cases: Array<{ enemyId: string; expected: EnemyAction[] }> = [
    {
      enemyId: "signal-jammer",
      expected: [
        { kind: "applyStatus", status: "jamming", stacks: 1, target: "player" },
        { kind: "damage", amount: 7 },
      ],
    },
    {
      enemyId: "pressure-loader",
      expected: [
        { kind: "applyStatus", status: "stabilization", stacks: 1, target: "self" },
        { kind: "block", amount: 5 },
        { kind: "damage", amount: 7 },
      ],
    },
    {
      enemyId: "corrosion-cutter",
      expected: [
        { kind: "damageWithStatus", amount: 3, status: "corrosion", stacks: 2 },
        { kind: "damage", amount: 6 },
      ],
    },
    {
      enemyId: "telemetry-harvester",
      expected: [
        { kind: "block", amount: 4 },
        { kind: "damagePerCardPlayed", perCard: 2 },
      ],
    },
    {
      enemyId: "failsafe-brute",
      expected: [
        { kind: "applyStatus", status: "breach", stacks: 1, target: "self" },
        { kind: "damage", amount: 11 },
        { kind: "block", amount: 5 },
      ],
    },
  ];

  it.each(cases)("$enemyId follows its declared cycle and repeats deterministically", ({ enemyId, expected }) => {
    const firstCycle = expected.map((_, moveIndex) => peekNextMove(normalState(enemyId, moveIndex)));
    const secondCycle = expected.map((_, moveIndex) => peekNextMove(normalState(enemyId, moveIndex + expected.length)));
    expect(firstCycle).toEqual(expected);
    expect(secondCycle).toEqual(expected);
  });
});

describe("peekNextMove — новые элиты и босс (docs/04-enemies.md)", () => {
  const eliteCases: Array<{ enemyId: string; expected: EnemyAction[] }> = [
    {
      enemyId: "corrosion-choir",
      expected: [
        { kind: "applyStatus", status: "corrosion", stacks: 3, target: "player" },
        { kind: "block", amount: 9 },
        { kind: "damageWithStatus", amount: 7, status: "corrosion", stacks: 2 },
      ],
    },
    {
      enemyId: "overdrive-bailiff",
      expected: [
        { kind: "applyStatus", status: "jamming", stacks: 1, target: "player" },
        { kind: "damage", amount: 13 },
        { kind: "block", amount: 8 },
      ],
    },
  ];

  it.each(eliteCases)("$enemyId follows and repeats its full cycle", ({ enemyId, expected }) => {
    const firstCycle = expected.map((_, moveIndex) => peekNextMove(normalState(enemyId, moveIndex)));
    const secondCycle = expected.map((_, moveIndex) =>
      peekNextMove(normalState(enemyId, moveIndex + expected.length)),
    );
    expect(firstCycle).toEqual(expected);
    expect(secondCycle).toEqual(expected);
  });

  it("null-choir-core follows both declared phase cycles", () => {
    const before = [
      { kind: "applyStatus", status: "jamming", stacks: 1, target: "player" },
      { kind: "damage", amount: 12 },
      { kind: "block", amount: 12 },
    ] satisfies EnemyAction[];
    const after = [
      { kind: "damageWithStatus", amount: 8, status: "corrosion", stacks: 2 },
      { kind: "applyStatus", status: "stabilization", stacks: 2, target: "self" },
      { kind: "damage", amount: 16 },
    ] satisfies EnemyAction[];
    const state = normalState("null-choir-core", 0);

    expect(before.map((_, moveIndex) => peekNextMove({ ...state, moveIndex }))).toEqual(before);
    expect(
      after.map((_, moveIndex) =>
        peekNextMove({ ...state, hp: Math.floor(state.maxHp / 2), moveIndex }),
      ),
    ).toEqual(after);
  });
});
