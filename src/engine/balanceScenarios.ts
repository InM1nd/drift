import { createActor } from "xstate";
import { getCardById } from "../data/cards";
import { combatMachine } from "./combatMachine";
import { createInitialCombatState, type CombatState } from "./combatState";
import { getThreatModifiers } from "./threatLevel";

export type BalanceArchetype = "corrosion" | "shield" | "overdrive";

export interface BalanceScenario {
  id: string;
  archetype: BalanceArchetype;
  seed: number;
  deck: readonly string[];
  enemyId: string;
  threatLevel: number;
  priority: readonly string[];
  maxTurns?: number;
}

export interface BalanceScenarioResult {
  scenarioId: string;
  archetype: BalanceArchetype;
  seed: number;
  deck: readonly string[];
  enemyId: string;
  threatLevel: number;
  outcome: CombatState["outcome"] | "turn-limit";
  turns: number;
  playerHp: number;
  enemyHp: number;
}

const CORROSION_DECK = [
  "decay-catalyst",
  "caustic-charge",
  "caustic-charge",
  "nanite-swarm",
  "toxic-blade",
  "toxic-blade",
  "decay-finisher",
  "sprayer",
  "emergency-shield",
  "barrier",
] as const;

const SHIELD_DECK = [
  "stabilizers",
  "emergency-shield",
  "emergency-shield",
  "emergency-shield",
  "reflective-plating",
  "shield-overload",
  "counterstrike",
  "counterstrike",
  "counterstrike",
  "counterstrike",
] as const;

const OVERDRIVE_DECK = [
  "weapon-overdrive",
  "reactor-discharge",
  "reactor-discharge",
  "targeted-overdrive",
  "targeted-overdrive",
  "overheated-barrel",
  "double-overdrive",
  "power-surge",
  "emergency-shield",
  "barrier",
] as const;

const upgraded = (deck: readonly string[]) =>
  deck.map((cardId) => (cardId === "barrier" ? "barrier-plus" : `${cardId}-plus`));

export const BOSS_BALANCE_SCENARIOS: readonly BalanceScenario[] = [
  {
    id: "corrosion-t0-seed-1103",
    archetype: "corrosion",
    seed: 1103,
    deck: CORROSION_DECK,
    enemyId: "core-guardian",
    threatLevel: 0,
    priority: ["decay-catalyst", "nanite-swarm", "caustic-charge", "toxic-blade", "decay-finisher"],
  },
  {
    id: "corrosion-plus-t2-seed-1109",
    archetype: "corrosion",
    seed: 1109,
    deck: upgraded(CORROSION_DECK),
    enemyId: "core-guardian",
    threatLevel: 2,
    priority: [
      "decay-catalyst-plus",
      "nanite-swarm-plus",
      "caustic-charge-plus",
      "toxic-blade-plus",
      "decay-finisher-plus",
    ],
  },
  {
    id: "shield-t0-seed-2203",
    archetype: "shield",
    seed: 2203,
    deck: SHIELD_DECK,
    enemyId: "core-guardian",
    threatLevel: 0,
    priority: ["stabilizers", "shield-overload", "emergency-shield", "counterstrike"],
  },
  {
    id: "shield-plus-t2-seed-2207",
    archetype: "shield",
    seed: 2207,
    deck: upgraded(SHIELD_DECK),
    enemyId: "core-guardian",
    threatLevel: 2,
    priority: [
      "stabilizers-plus",
      "shield-overload-plus",
      "emergency-shield-plus",
      "counterstrike-plus",
    ],
  },
  {
    id: "overdrive-t0-seed-3301",
    archetype: "overdrive",
    seed: 3301,
    deck: OVERDRIVE_DECK,
    enemyId: "core-guardian",
    threatLevel: 0,
    priority: [
      "weapon-overdrive",
      "double-overdrive",
      "reactor-discharge",
      "targeted-overdrive",
      "overheated-barrel",
      "power-surge",
    ],
  },
  {
    id: "overdrive-plus-t2-seed-3313",
    archetype: "overdrive",
    seed: 3313,
    deck: upgraded(OVERDRIVE_DECK),
    enemyId: "core-guardian",
    threatLevel: 2,
    priority: [
      "weapon-overdrive-plus",
      "double-overdrive-plus",
      "reactor-discharge-plus",
      "targeted-overdrive-plus",
      "overheated-barrel-plus",
      "power-surge-plus",
    ],
  },
];

function effectiveCost(cardId: string, state: CombatState): number {
  const cost = getCardById(cardId).cost;
  return cost === "X" ? state.player.energy : Math.max(0, cost - state.player.nextCardCostReduction);
}

function nextPlayableIndex(state: CombatState, priority: readonly string[]): number {
  let bestIndex = -1;
  let bestRank = Number.POSITIVE_INFINITY;

  for (const [index, cardId] of state.hand.entries()) {
    const cost = effectiveCost(cardId, state);
    if (cost > state.player.energy || (getCardById(cardId).cost === "X" && cost === 0)) continue;
    const rank = priority.indexOf(cardId);
    const normalizedRank = rank < 0 ? priority.length : rank;
    if (normalizedRank < bestRank) {
      bestIndex = index;
      bestRank = normalizedRank;
    }
  }

  return bestIndex;
}

function weakestLivingEnemyIndex(state: CombatState): number {
  let targetIndex = -1;
  let targetHp = Number.POSITIVE_INFINITY;
  for (const [index, enemy] of state.enemies.entries()) {
    if (enemy.hp > 0 && enemy.hp < targetHp) {
      targetIndex = index;
      targetHp = enemy.hp;
    }
  }
  return targetIndex;
}

export function runBalanceScenario(scenario: BalanceScenario): BalanceScenarioResult {
  const threat = getThreatModifiers(scenario.threatLevel);
  const combat = createInitialCombatState(70, [...scenario.deck], [scenario.enemyId], scenario.seed, {
    playerMaxHp: 70,
    eliteBossHpMult: threat.eliteBossHpMult,
    threatDamageMult: threat.enemyDamageMult,
  });
  const actor = createActor(combatMachine, { input: { combat } });
  actor.start();

  const maxTurns = scenario.maxTurns ?? 30;
  let turns = 0;

  while (turns < maxTurns) {
    const beforeTurn = actor.getSnapshot();
    if (beforeTurn.value === "victory" || beforeTurn.value === "defeat") break;
    turns += 1;

    // ponytail: bounded scripted policy, replace with recorded human inputs when playtest evidence exists.
    for (let plays = 0; plays < 20; plays += 1) {
      const state = actor.getSnapshot().context.combat;
      const handIndex = nextPlayableIndex(state, scenario.priority);
      if (handIndex < 0) break;
      actor.send({ type: "SELECT_CARD", index: handIndex });
      if (actor.getSnapshot().context.combat.selectedHandIndex !== null) {
        const targetIndex = weakestLivingEnemyIndex(actor.getSnapshot().context.combat);
        if (targetIndex < 0) break;
        actor.send({ type: "TARGET_ENEMY", index: targetIndex });
      }
      const value = actor.getSnapshot().value;
      if (value === "victory" || value === "defeat") break;
    }

    const value = actor.getSnapshot().value;
    if (value !== "victory" && value !== "defeat") actor.send({ type: "END_TURN" });
  }

  const snapshot = actor.getSnapshot();
  const finalState = snapshot.context.combat;
  const outcome =
    snapshot.value === "victory" || snapshot.value === "defeat" ? snapshot.value : "turn-limit";
  actor.stop();

  return {
    scenarioId: scenario.id,
    archetype: scenario.archetype,
    seed: scenario.seed,
    deck: [...scenario.deck],
    enemyId: scenario.enemyId,
    threatLevel: scenario.threatLevel,
    outcome,
    turns,
    playerHp: finalState.player.hp,
    enemyHp: finalState.enemies.reduce((total, enemy) => total + enemy.hp, 0),
  };
}
