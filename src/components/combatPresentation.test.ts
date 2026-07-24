import { describe, expect, it } from "vitest";
import { createInitialCombatState } from "../engine/combatState";
import { deriveCombatPresentation, isEnemyInSecondPhase } from "./combatPresentation";

describe("combat presentation deltas", () => {
  it("derives hit, death, phase, resource, card and turn feedback from serializable state", () => {
    const previous = createInitialCombatState(70, ["strike"], ["core-guardian"], 41);
    previous.enemies[0].hp = Math.ceil(previous.enemies[0].maxHp * 0.6);
    const current = structuredClone(previous);
    current.enemies[0].hp = Math.floor(current.enemies[0].maxHp * 0.4);
    current.player.hp -= 7;
    current.player.shield += 5;
    current.player.energy -= 1;
    current.cardsPlayedThisTurn += 1;
    current.turn += 1;

    const frame = deriveCombatPresentation(previous, current);
    expect(frame).toMatchObject({
      cardPlayed: true,
      energyChanged: true,
      enemyHits: [0],
      enemyPhaseChanges: [0],
      playerHit: true,
      shieldChanged: true,
      turnChanged: true,
    });
    expect(isEnemyInSecondPhase(current.enemies[0])).toBe(true);

    const defeated = structuredClone(current);
    defeated.enemies[0].hp = 0;
    expect(deriveCombatPresentation(current, defeated)?.enemyDeaths).toEqual([0]);
  });
});
