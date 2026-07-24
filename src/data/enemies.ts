import type { EnemyData } from "../types";

/**
 * 8 рядовых врагов отсека «Хорда». Паттерны — простые циклы (детерминированные),
 * без взвешенного выбора — RNG здесь нужен только для тасования колоды и HP-ролла.
 * Полный ростер (+ элита/босс ниже) — docs/04-enemies.md.
 */
export const ENEMIES: EnemyData[] = [
  {
    id: "sanitation-drone",
    name: "Санитарный дрон",
    hpRange: [12, 15],
    moveset: [
      { kind: "damage", amount: 5 },
      { kind: "damage", amount: 5 },
      { kind: "damage", amount: 8 },
    ],
    pattern: { kind: "cycle", sequence: [0, 1, 2] },
  },
  {
    id: "hull-turret",
    name: "Турель обшивки",
    hpRange: [18, 22],
    moveset: [
      { kind: "block", amount: 6 },
      { kind: "damage", amount: 9 },
    ],
    pattern: { kind: "cycle", sequence: [0, 1] },
  },
  {
    id: "infected-specimen",
    name: "Заражённый образец",
    hpRange: [14, 18],
    moveset: [
      { kind: "applyStatus", status: "corrosion", stacks: 3, target: "player" },
      { kind: "applyStatus", status: "corrosion", stacks: 3, target: "player" },
      { kind: "damage", amount: 6 },
    ],
    pattern: { kind: "cycle", sequence: [0, 1, 2] },
  },
  {
    id: "signal-jammer",
    name: "Глушитель сигнала",
    hpRange: [16, 20],
    moveset: [
      { kind: "applyStatus", status: "jamming", stacks: 1, target: "player" },
      { kind: "damage", amount: 7 },
    ],
    pattern: { kind: "cycle", sequence: [0, 1] },
  },
  {
    id: "pressure-loader",
    name: "Бронепогрузчик",
    hpRange: [20, 24],
    moveset: [
      { kind: "applyStatus", status: "stabilization", stacks: 1, target: "self" },
      { kind: "block", amount: 5 },
      { kind: "damage", amount: 7 },
    ],
    pattern: { kind: "cycle", sequence: [0, 1, 2] },
  },
  {
    id: "corrosion-cutter",
    name: "Коррозионный резак",
    hpRange: [17, 21],
    moveset: [
      { kind: "damageWithStatus", amount: 3, status: "corrosion", stacks: 2 },
      { kind: "damage", amount: 6 },
    ],
    pattern: { kind: "cycle", sequence: [0, 1] },
  },
  {
    id: "telemetry-harvester",
    name: "Сборщик телеметрии",
    hpRange: [15, 19],
    moveset: [
      { kind: "block", amount: 4 },
      { kind: "damagePerCardPlayed", perCard: 2 },
    ],
    pattern: { kind: "cycle", sequence: [0, 1] },
  },
  {
    id: "failsafe-brute",
    name: "Аварийный громила",
    hpRange: [21, 25],
    moveset: [
      { kind: "applyStatus", status: "breach", stacks: 1, target: "self" },
      { kind: "damage", amount: 11 },
      { kind: "block", amount: 5 },
    ],
    pattern: { kind: "cycle", sequence: [0, 1, 2] },
  },
];

/** Элита и боссы Акта 1. Модуль за элитный бой выдаёт runStore (см. resolveCombat), не эти данные. */
export const ELITE_ENEMIES: EnemyData[] = [
  {
    id: "guardian-hexapod",
    name: "Страж-гексапод",
    hpRange: [45, 55],
    moveset: [
      { kind: "damageWithStatus", amount: 8, status: "breach", stacks: 1 },
      { kind: "block", amount: 10 },
      { kind: "damagePerCardPlayed", perCard: 4 },
    ],
    pattern: { kind: "cycle", sequence: [0, 1, 2] },
  },
  {
    id: "corrosion-choir",
    name: "Коррозионный хор",
    hpRange: [48, 58],
    moveset: [
      { kind: "applyStatus", status: "corrosion", stacks: 3, target: "player" },
      { kind: "block", amount: 9 },
      { kind: "damageWithStatus", amount: 7, status: "corrosion", stacks: 2 },
    ],
    pattern: { kind: "cycle", sequence: [0, 1, 2] },
  },
  {
    id: "overdrive-bailiff",
    name: "Форсажный пристав",
    hpRange: [44, 52],
    moveset: [
      { kind: "applyStatus", status: "jamming", stacks: 1, target: "player" },
      { kind: "damage", amount: 13 },
      { kind: "block", amount: 8 },
    ],
    pattern: { kind: "cycle", sequence: [0, 1, 2] },
  },
];

export const BOSS_ENEMIES: EnemyData[] = [
  {
    id: "core-guardian",
    name: 'Ядро-Страж «Корневой процесс: КОРРОЗИЯ»',
    hpRange: [140, 160],
    moveset: [
      { kind: "damage", amount: 10 },
      { kind: "applyStatus", status: "corrosion", stacks: 3, target: "player" },
      { kind: "block", amount: 10 },
      { kind: "damage", amount: 12 },
      { kind: "applyStatus", status: "corrosion", stacks: 3, target: "self" },
      { kind: "applyStatus", status: "corrosion", stacks: 3, target: "player" },
      // "Разовая подмога" (docs/04-enemies.md) — резолвер (resolveEffect.ts)
      // сам гасит повторные заходы в этот индекс цикла после первого призыва.
      { kind: "summon", enemyId: "sanitation-drone" },
    ],
    pattern: {
      kind: "phase",
      hpThreshold: 50,
      before: { kind: "cycle", sequence: [0, 1, 2] },
      after: { kind: "cycle", sequence: [6, 3, 4, 5] },
    },
  },
  {
    id: "null-choir-core",
    name: 'Ядро-Страж «НУЛЕВОЙ ХОР»',
    hpRange: [145, 165],
    moveset: [
      { kind: "applyStatus", status: "jamming", stacks: 1, target: "player" },
      { kind: "damage", amount: 12 },
      { kind: "block", amount: 12 },
      { kind: "damageWithStatus", amount: 8, status: "corrosion", stacks: 2 },
      { kind: "applyStatus", status: "stabilization", stacks: 2, target: "self" },
      { kind: "damage", amount: 16 },
    ],
    pattern: {
      kind: "phase",
      hpThreshold: 50,
      before: { kind: "cycle", sequence: [0, 1, 2] },
      after: { kind: "cycle", sequence: [3, 4, 5] },
    },
  },
];

export const ALL_ENEMIES = [...ENEMIES, ...ELITE_ENEMIES, ...BOSS_ENEMIES];

export function getEnemyById(id: string): EnemyData {
  const enemy = ALL_ENEMIES.find((e) => e.id === id);
  if (!enemy) throw new Error(`Unknown enemy id: ${id}`);
  return enemy;
}

/** Уровень угрозы (docs/11-threat-level.md): элита/босс масштабируются отдельно от рядовых. */
export function isEliteOrBoss(id: string): boolean {
  return ELITE_ENEMIES.some((e) => e.id === id) || BOSS_ENEMIES.some((e) => e.id === id);
}
