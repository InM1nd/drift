import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createInitialCombatState } from "../engine/combatState";
import { EnemySprite } from "./CombatSprite";
import { isEnemyInSecondPhase } from "./combatPresentation";

const NEW_ENEMY_SIZES = {
  "corrosion-cutter": 64,
  "failsafe-brute": 64,
  "pressure-loader": 64,
  "signal-jammer": 64,
  "telemetry-harvester": 64,
  "corrosion-choir": 96,
  "overdrive-bailiff": 96,
  "null-choir-core": 160,
} as const;

describe("EnemySprite", () => {
  it.each(Object.entries(NEW_ENEMY_SIZES))(
    "maps %s to its %ipx canvas class",
    (enemyId, size) => {
      const markup = renderToStaticMarkup(<EnemySprite enemyId={enemyId} />);

      expect(markup).toContain(`sprite-size--${size}`);
      expect(markup).toContain(`sprite--${enemyId}`);
      expect(markup).toContain(`${enemyId}.png`);
    },
  );

  it.each(["core-guardian", "null-choir-core"])(
    "switches %s from base to corrupted art at its percentage threshold",
    (enemyId) => {
      const enemy = createInitialCombatState(70, ["strike"], [enemyId], 41).enemies[0];
      enemy.maxHp = 160;
      enemy.hp = 81;
      expect(isEnemyInSecondPhase(enemy)).toBe(false);
      expect(
        renderToStaticMarkup(
          <EnemySprite enemyId={enemyId} secondPhase={isEnemyInSecondPhase(enemy)} />,
        ),
      ).not.toContain("corrupted");

      enemy.hp = 80;
      expect(isEnemyInSecondPhase(enemy)).toBe(true);
      expect(
        renderToStaticMarkup(
          <EnemySprite enemyId={enemyId} secondPhase={isEnemyInSecondPhase(enemy)} />,
        ),
      ).toContain(`${enemyId}-corrupted.png`);
    },
  );

  it("keeps unknown ids on the existing null fallback", () => {
    expect(renderToStaticMarkup(<EnemySprite enemyId="unknown" />)).toBe("");
  });
});
