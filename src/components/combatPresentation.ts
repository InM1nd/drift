import { getEnemyById } from "../data/enemies";
import type { CombatState, EnemyCombatantState } from "../engine/combatState";
import type { CueKind } from "../audio/uiCues";

export interface CombatPresentationFrame {
  cardPlayed: boolean;
  cardSelected: boolean;
  energyChanged: boolean;
  enemyDeaths: number[];
  enemyHits: number[];
  enemyPhaseChanges: number[];
  enemyShieldChanges: number[];
  notice: { kind: CueKind; text: string } | null;
  playerHealed: boolean;
  playerHit: boolean;
  shieldChanged: boolean;
  turnChanged: boolean;
  cue: CueKind | null;
}

export function isEnemyInSecondPhase(enemy: EnemyCombatantState): boolean {
  const pattern = getEnemyById(enemy.enemyId).pattern;
  return (
    pattern.kind === "phase" &&
    enemy.maxHp > 0 &&
    (enemy.hp / enemy.maxHp) * 100 <= pattern.hpThreshold
  );
}

export function deriveCombatPresentation(
  previous: CombatState,
  current: CombatState,
): CombatPresentationFrame | null {
  const enemyHits: number[] = [];
  const enemyDeaths: number[] = [];
  const enemyPhaseChanges: number[] = [];
  const enemyShieldChanges: number[] = [];

  current.enemies.forEach((enemy, index) => {
    const prior = previous.enemies[index];
    if (!prior || prior.enemyId !== enemy.enemyId) return;
    if (enemy.hp < prior.hp) enemyHits.push(index);
    if (prior.hp > 0 && enemy.hp <= 0) enemyDeaths.push(index);
    if (!isEnemyInSecondPhase(prior) && isEnemyInSecondPhase(enemy)) enemyPhaseChanges.push(index);
    if (enemy.shield !== prior.shield) enemyShieldChanges.push(index);
  });

  const cardPlayed = current.cardsPlayedThisTurn > previous.cardsPlayedThisTurn;
  const cardSelected =
    previous.selectedHandIndex === null && current.selectedHandIndex !== null;
  const playerHit = current.player.hp < previous.player.hp;
  const playerHealed = current.player.hp > previous.player.hp;
  const shieldChanged = current.player.shield !== previous.player.shield;
  const energyChanged = current.player.energy !== previous.player.energy;
  const turnChanged = current.turn > previous.turn;
  const outcomeChanged = current.outcome !== previous.outcome;

  if (
    !cardPlayed &&
    !cardSelected &&
    !playerHit &&
    !playerHealed &&
    !shieldChanged &&
    !energyChanged &&
    !turnChanged &&
    !outcomeChanged &&
    enemyHits.length === 0 &&
    enemyDeaths.length === 0 &&
    enemyPhaseChanges.length === 0 &&
    enemyShieldChanges.length === 0
  ) {
    return null;
  }

  let notice: CombatPresentationFrame["notice"] = null;
  let cue: CueKind | null = null;

  if (current.outcome === "victory" && outcomeChanged) {
    notice = { kind: "success", text: "Сектор очищен." };
    cue = "success";
  } else if (current.outcome === "defeat" && outcomeChanged) {
    notice = { kind: "damage", text: "Корпус разрушен." };
    cue = "damage";
  } else if (enemyDeaths.length > 0) {
    notice = { kind: "success", text: "Контакт уничтожен." };
    cue = "success";
  } else if (enemyPhaseChanges.length > 0) {
    notice = { kind: "warning", text: "Фаза II: структура противника изменилась." };
    cue = "warning";
  } else if (playerHit) {
    notice = {
      kind: "damage",
      text: `Повреждение корпуса: −${previous.player.hp - current.player.hp}.`,
    };
    cue = "damage";
  } else if (playerHealed) {
    notice = {
      kind: "success",
      text: `Ремонт корпуса: +${current.player.hp - previous.player.hp}.`,
    };
    cue = "success";
  } else if (enemyHits.length > 0) {
    const damage = enemyHits.reduce(
      (total, index) => total + Math.max(0, previous.enemies[index].hp - current.enemies[index].hp),
      0,
    );
    notice = { kind: "damage", text: `Урон по цели: −${damage}.` };
    cue = "damage";
  } else if (turnChanged) {
    notice = { kind: "system", text: `Ход ${current.turn + 1}. Канал управления восстановлен.` };
    cue = "system";
  } else if (cardPlayed) {
    notice = { kind: "system", text: "Протокол применён." };
    cue = "system";
  } else if (shieldChanged) {
    const delta = current.player.shield - previous.player.shield;
    notice = { kind: delta > 0 ? "success" : "warning", text: `Щит ${delta > 0 ? "+" : ""}${delta}.` };
    cue = delta > 0 ? "success" : "warning";
  }

  return {
    cardPlayed,
    cardSelected,
    cue,
    energyChanged,
    enemyDeaths,
    enemyHits,
    enemyPhaseChanges,
    enemyShieldChanges,
    notice,
    playerHealed,
    playerHit,
    shieldChanged,
    turnChanged,
  };
}
