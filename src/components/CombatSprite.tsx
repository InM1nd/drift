import corrosionChoirSprite from "../assets/sprites/corrosion-choir.png";
import corrosionCutterSprite from "../assets/sprites/corrosion-cutter.png";
import coreGuardianCorruptedSprite from "../assets/sprites/core-guardian-corrupted.png";
import coreGuardianSprite from "../assets/sprites/core-guardian.png";
import diverSprite from "../assets/sprites/diver.png";
import failsafeBruteSprite from "../assets/sprites/failsafe-brute.png";
import guardianHexapodSprite from "../assets/sprites/guardian-hexapod.png";
import hullTurretSprite from "../assets/sprites/hull-turret.png";
import infectedSpecimenSprite from "../assets/sprites/infected-specimen.png";
import nullChoirCoreCorruptedSprite from "../assets/sprites/null-choir-core-corrupted.png";
import nullChoirCoreSprite from "../assets/sprites/null-choir-core.png";
import overdriveBailiffSprite from "../assets/sprites/overdrive-bailiff.png";
import pressureLoaderSprite from "../assets/sprites/pressure-loader.png";
import sanitationDroneSprite from "../assets/sprites/sanitation-drone.png";
import signalJammerSprite from "../assets/sprites/signal-jammer.png";
import telemetryHarvesterSprite from "../assets/sprites/telemetry-harvester.png";

interface EnemySpriteDefinition {
  source: string;
  size: 64 | 96 | 160;
}

const ENEMY_SPRITES: Record<string, EnemySpriteDefinition> = {
  "sanitation-drone": { source: sanitationDroneSprite, size: 64 },
  "hull-turret": { source: hullTurretSprite, size: 64 },
  "infected-specimen": { source: infectedSpecimenSprite, size: 64 },
  "corrosion-cutter": { source: corrosionCutterSprite, size: 64 },
  "failsafe-brute": { source: failsafeBruteSprite, size: 64 },
  "pressure-loader": { source: pressureLoaderSprite, size: 64 },
  "signal-jammer": { source: signalJammerSprite, size: 64 },
  "telemetry-harvester": { source: telemetryHarvesterSprite, size: 64 },
  "guardian-hexapod": { source: guardianHexapodSprite, size: 96 },
  "corrosion-choir": { source: corrosionChoirSprite, size: 96 },
  "overdrive-bailiff": { source: overdriveBailiffSprite, size: 96 },
  "core-guardian": { source: coreGuardianSprite, size: 160 },
  "null-choir-core": { source: nullChoirCoreSprite, size: 160 },
};

const SECOND_PHASE_SPRITES: Partial<Record<string, string>> = {
  "core-guardian": coreGuardianCorruptedSprite,
  "null-choir-core": nullChoirCoreCorruptedSprite,
};

export function PlayerSprite() {
  return <img alt="" aria-hidden="true" className="combat-sprite player-sprite" src={diverSprite} />;
}

export function EnemySprite({
  enemyId,
  secondPhase = false,
}: {
  enemyId: string;
  secondPhase?: boolean;
}) {
  const sprite = ENEMY_SPRITES[enemyId];
  if (!sprite) return null;
  const source = (secondPhase && SECOND_PHASE_SPRITES[enemyId]) || sprite.source;

  return (
    <img
      alt=""
      aria-hidden="true"
      className={`combat-sprite enemy-sprite sprite-size--${sprite.size} sprite--${enemyId}`}
      src={source}
    />
  );
}
