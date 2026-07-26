import type { CSSProperties, MouseEvent, ReactNode } from "react";
import type { CueKind } from "../../audio/uiCues";
import type { CombatState, EnemyCombatantState } from "../../engine/combatState";
import { getCardById } from "../../data/cards";
import { getInjectorById } from "../../data/injectors";
import { ONBOARDING_STEPS, type OnboardingStep } from "../../state/metaStore";
import { CardEffectSummary, EffectLegend } from "../CardEffectSummary";
import { EnemySprite, PlayerSprite } from "../CombatSprite";
import { RoomBackdrop } from "../RoomBackdrop";
import { ProtocolIcon } from "../ProtocolIcon";
import { StatusChips } from "../StatusChips";
import {
  isEnemyInSecondPhase,
  type CombatPresentationFrame,
} from "../combatPresentation";
import type { RoomKind } from "../PixelRoomBackdrop";
import {
  DiscardIcon,
  DrawIcon,
  InjectorIcon,
  PixelInjectorGlyph,
  ShieldIcon,
  type PixelInjectorKind,
} from "../icons";
import { PixelMedallion, PixelMeter, PixelPanel } from "./PixelChrome";
import "./PixelLayout.css";

interface PixelCombatLayoutProps {
  nodeLabel: string;
  nodeType: RoomKind;
  nodeSeed: string;
  phaseLabel: string;
  stateValue: string;
  combat: CombatState;
  presentationFrame: CombatPresentationFrame | null;
  isPlayerTurn: boolean;
  targetingActive: boolean;
  lowHull: boolean;
  selectedAction: string;
  combatNotice: { text: string; kind: CueKind } | null;
  inspectedCardIndex: number | null;
  onboardingStep: OnboardingStep | null;
  onResolve: () => void;
  onTargetEnemy: (index: number) => void;
  onSelectInjector: (index: number) => void;
  onCardActivate: (index: number) => void;
  onCardFocus: (index: number) => void;
  onCardBlur: () => void;
  onCardMouseEnter: (index: number) => void;
  onCardMouseLeave: () => void;
  onCancelSelection: () => void;
  onAcknowledgeOnboarding: () => void;
  onSkipOnboarding: () => void;
  onEndTurn: () => void;
  cardNeedsTarget: (cardId: string) => boolean;
  cardEffectiveCost: (cardId: string, combat: CombatState) => number;
  intentForEnemy: (enemy: EnemyCombatantState, combat: CombatState) => { icon: ReactNode; text: ReactNode } | null;
  injectorGlyphKind: (id: string) => PixelInjectorKind;
}

type CombatOnboardingStep = Exclude<OnboardingStep, "choose-reward" | "choose-route">;

const COMBAT_ONBOARDING_STEPS = ONBOARDING_STEPS.filter(
  (step): step is CombatOnboardingStep => step !== "choose-reward" && step !== "choose-route",
);

const ONBOARDING_COPY: Record<CombatOnboardingStep, { title: string; body: string }> = {
  "inspect-intent": {
    title: "Считай intent",
    body: "Иконка над врагом показывает его следующее действие. Планируй защиту до завершения хода.",
  },
  "play-untargeted-card": {
    title: "Запусти протокол",
    body: "Тапни Протокол без выбора цели: он применится сразу и потратит Заряд.",
  },
  "select-targeted-card": {
    title: "Выбери атаку",
    body: "Тапни целевой Протокол: карта раскроется, а допустимые цели подсветятся.",
  },
  "choose-target": {
    title: "Подтверди цель",
    body: "Тапни подсвеченного противника, чтобы применить выбранный Протокол.",
  },
  "end-turn": {
    title: "Передай ход",
    body: "Когда Заряд потрачен или план готов, заверши ход и проверь ответ противника.",
  },
  "read-status": {
    title: "Читай эффекты",
    body: "Открой «Эффекты»: там расшифрованы статусы, их иконки и правила действия.",
  },
};

export function PixelCombatLayout({
  nodeLabel,
  nodeType,
  nodeSeed,
  phaseLabel,
  stateValue,
  combat,
  presentationFrame,
  isPlayerTurn,
  targetingActive,
  lowHull,
  selectedAction,
  combatNotice,
  inspectedCardIndex,
  onboardingStep,
  onResolve,
  onTargetEnemy,
  onSelectInjector,
  onCardActivate,
  onCardFocus,
  onCardBlur,
  onCardMouseEnter,
  onCardMouseLeave,
  onCancelSelection,
  onAcknowledgeOnboarding,
  onSkipOnboarding,
  onEndTurn,
  cardNeedsTarget,
  cardEffectiveCost,
  intentForEnemy,
  injectorGlyphKind,
}: PixelCombatLayoutProps) {
  const activeEnemyCount = combat.enemies.filter((enemy) => enemy.hp > 0).length;
  const targetingText = targetingActive ? `Цель для: ${selectedAction}` : selectedAction;
  const combatOnboardingStep =
    onboardingStep && COMBAT_ONBOARDING_STEPS.includes(onboardingStep as CombatOnboardingStep)
      ? (onboardingStep as CombatOnboardingStep)
      : null;

  function handleBackgroundClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target instanceof Element && event.target.closest("button, a, summary, [role='button']")) return;
    onCancelSelection();
  }

  return (
    <div
      className={`combat-screen pixel-combat-screen${lowHull ? " low-hull" : ""}${
        presentationFrame?.cardPlayed ? " presentation-card-play" : ""
      }${presentationFrame?.turnChanged ? " presentation-turn" : ""}`}
      onClick={handleBackgroundClick}
    >
      <header className={`pixel-combat-header pixel-panel${
        presentationFrame?.turnChanged ? " presentation-active" : ""
      }`}>
        <PixelMedallion>Ход {String(combat.turn + 1).padStart(2, "0")}</PixelMedallion>
        <span className="pixel-combat-sector">{nodeLabel}</span>
        <PixelMedallion className="pixel-combat-phase">{phaseLabel}</PixelMedallion>
        {combatOnboardingStep ? (
          <aside
            aria-live="polite"
            className="combat-onboarding"
            data-onboarding-step={combatOnboardingStep}
          >
            <span className="combat-onboarding-progress">
              Связь {COMBAT_ONBOARDING_STEPS.indexOf(combatOnboardingStep) + 1}/
              {COMBAT_ONBOARDING_STEPS.length}
            </span>
            <span className="combat-onboarding-copy">
              <strong>{ONBOARDING_COPY[combatOnboardingStep].title}</strong>
              <span>{ONBOARDING_COPY[combatOnboardingStep].body}</span>
            </span>
            <span className="combat-onboarding-actions">
              {combatOnboardingStep === "inspect-intent" || combatOnboardingStep === "read-status" ? (
                <button onClick={onAcknowledgeOnboarding} type="button">
                  Понятно
                </button>
              ) : null}
              <button className="combat-onboarding-skip" onClick={onSkipOnboarding} type="button">
                Пропустить
              </button>
            </span>
          </aside>
        ) : null}
      </header>

      <section className={`pixel-combat-stage room-context-${nodeType}`} aria-label="Алтарная сцена">
        <RoomBackdrop kind={nodeType} seed={nodeSeed} />
        <div aria-hidden="true" className="pixel-stage-seal">
          <span />
          <span />
          <span />
        </div>
        <span className="pixel-stage-kicker">Контактов: {activeEnemyCount}</span>

        <div className={`pixel-enemy-grid${targetingActive ? " targeting" : ""}`}>
          {combat.enemies.map((enemy, index) => {
            const intent = intentForEnemy(enemy, combat);
            const hpPercent = Math.max(0, (enemy.hp / enemy.maxHp) * 100);
            const isTargeted = combat.targetEnemyIndex === index;
            const isDead = enemy.hp <= 0;
            const isSecondPhase = isEnemyInSecondPhase(enemy);
            const wasHit = presentationFrame?.enemyHits.includes(index) ?? false;
            const justDied = presentationFrame?.enemyDeaths.includes(index) ?? false;
            const phaseChanged = presentationFrame?.enemyPhaseChanges.includes(index) ?? false;
            const shieldChanged = presentationFrame?.enemyShieldChanges.includes(index) ?? false;
            return (
              <button
                aria-pressed={isTargeted}
                className={`pixel-enemy-card${isTargeted ? " targeted" : ""}${isDead ? " dead" : ""}${
                  wasHit ? " presentation-hit" : ""
                }${justDied ? " presentation-death" : ""}${phaseChanged ? " presentation-phase" : ""}${
                  shieldChanged ? " presentation-shield" : ""
                }${isSecondPhase ? " phase-two" : ""}`}
                data-onboarding-active={
                  onboardingStep === "choose-target" && !isDead ? "true" : undefined
                }
                disabled={isDead || !isPlayerTurn}
                key={`${enemy.enemyId}-${index}`}
                onClick={() => onTargetEnemy(index)}
                type="button"
              >
                <PixelMedallion className="pixel-enemy-index">#{String(index + 1).padStart(2, "0")}</PixelMedallion>
                {isSecondPhase ? <span className="pixel-enemy-phase">Фаза II</span> : null}
                <div className="pixel-enemy-sprite-wrap">
                  <EnemySprite enemyId={enemy.enemyId} secondPhase={isSecondPhase} />
                </div>
                <div className="enemy-name">{enemy.name}</div>
                {intent ? (
                  <div
                    className="pixel-enemy-intent"
                    data-onboarding-active={onboardingStep === "inspect-intent" ? "true" : undefined}
                  >
                    <small>Следующий ход</small>
                    <span>
                      {intent.icon}
                      {intent.text}
                    </span>
                  </div>
                ) : null}
                <div className="hp-bar">
                  <div className="hp-fill" style={{ width: `${hpPercent}%` }} />
                </div>
                <div className="pixel-enemy-values">
                  <span>{Math.max(0, enemy.hp)}/{enemy.maxHp}</span>
                  {enemy.shield > 0 ? (
                    <span>
                      <ShieldIcon className="inline-icon" /> {enemy.shield}
                    </span>
                  ) : null}
                </div>
                <StatusChips statuses={enemy.statuses} />
              </button>
            );
          })}
        </div>

        {combatNotice ? (
          <div aria-live="polite" className={`combat-notice ${combatNotice.kind}`} role="status">
            {combatNotice.text}
          </div>
        ) : null}
      </section>

      <section className="pixel-cockpit" aria-label="Нижняя консоль">
        <PixelPanel
          className={`pixel-player-panel${presentationFrame?.playerHit ? " presentation-hit" : ""}${
            presentationFrame?.playerHealed ? " presentation-heal" : ""
          }${presentationFrame?.shieldChanged ? " presentation-shield" : ""}${
            presentationFrame?.energyChanged ? " presentation-energy" : ""
          }`}
        >
          <div className="pixel-player-avatar">
            <PlayerSprite />
            <span>DIVR</span>
          </div>
          <div className="pixel-player-vitals">
            <PixelMeter label="Корпус" max={combat.player.maxHp} tone={lowHull ? "danger" : "accent"} value={combat.player.hp} />
            <PixelMeter label="Щит" max={Math.max(1, combat.player.shield || 1)} tone="stabilization" value={combat.player.shield} />
            <PixelMeter label="Заряд" max={combat.player.maxEnergy} tone="energy" value={combat.player.energy} />
          </div>
          <StatusChips statuses={combat.player.statuses} />
        </PixelPanel>

        <PixelPanel className="pixel-combat-toolbar">
          <div className="pixel-toolbar-left">
            <span className="pixel-toolbar-label">Протоколы · {combat.hand.length}</span>
            <span className="deck-readout" title={`Колода: ${combat.drawPile.length} · Сброс: ${combat.discardPile.length}`}>
              <span>
                <DrawIcon />
                <small>Колода</small>
                <strong key={`draw-${combat.drawPile.length}`}>{combat.drawPile.length}</strong>
              </span>
              <span>
                <DiscardIcon />
                <small>Сброс</small>
                <strong key={`discard-${combat.discardPile.length}`}>{combat.discardPile.length}</strong>
              </span>
            </span>
          </div>
          <div className="pixel-toolbar-right">
            <span className={`console-mode${targetingActive ? " targeting" : ""}`}>{targetingText}</span>
            <span
              className="combat-onboarding-effect-anchor"
              data-onboarding-active={onboardingStep === "read-status" ? "true" : undefined}
            >
              <EffectLegend />
            </span>
          </div>
        </PixelPanel>

        {combat.injectors.length > 0 ? (
          <PixelPanel className="pixel-injector-panel">
            <div className="pixel-injector-heading">
              <InjectorIcon className="consumable-bay-icon" />
              <strong>Инъекторы</strong>
              <PixelMedallion>{combat.injectors.length}</PixelMedallion>
            </div>
            <div className="injector-rack">
              {combat.injectors.map((injectorId, index) => {
                const injector = getInjectorById(injectorId);
                return (
                  <button
                    aria-label={`Использовать одноразовый инъектор: ${injector.name}. ${injector.description}`}
                    aria-pressed={combat.selectedInjectorIndex === index}
                    className={`injector ${combat.selectedInjectorIndex === index ? "selected" : ""}`}
                    disabled={!isPlayerTurn}
                    key={`${injectorId}-${index}`}
                    onClick={() => onSelectInjector(index)}
                    type="button"
                  >
                    <span className="injector-code">INJ-{String(index + 1).padStart(2, "0")}</span>
                    <span className="injector-icon-stack">
                      <InjectorIcon className="injector-icon injector-icon-line" />
                      <PixelInjectorGlyph className="injector-icon injector-icon-pixel" kind={injectorGlyphKind(injectorId)} />
                    </span>
                    <span className="injector-copy">
                      <strong>{injector.name}</strong>
                      <small>{injector.description}</small>
                    </span>
                    <span className="single-use">1×</span>
                  </button>
                );
              })}
            </div>
          </PixelPanel>
        ) : null}

        <div className="pixel-hand-and-action">
          <div className={`pixel-hand-row${
            presentationFrame?.cardPlayed ? " presentation-card-play" : ""
          }`}>
            {combat.hand.map((cardId, index) => {
              const card = getCardById(cardId);
              const needsTarget = cardNeedsTarget(cardId);
              const isSelected = combat.selectedHandIndex === index;
              const isInsufficient = card.cost !== "X" && combat.player.energy < cardEffectiveCost(cardId, combat);
              return (
                <button
                  aria-describedby={`card-tooltip-${index}`}
                  aria-pressed={isSelected}
                  className={`card${isSelected ? " selected inspected" : ""}${
                    inspectedCardIndex === index && !isSelected ? " inspected" : ""
                  }${isInsufficient ? " insufficient" : ""}${
                    isSelected && presentationFrame?.cardSelected ? " presentation-selected" : ""
                  }`}
                  data-onboarding-active={
                    (onboardingStep === "play-untargeted-card" && !needsTarget) ||
                    (onboardingStep === "select-targeted-card" && needsTarget)
                      ? "true"
                      : undefined
                  }
                  disabled={!isPlayerTurn}
                  key={`${cardId}-${index}`}
                  onBlur={onCardBlur}
                  onClick={() => onCardActivate(index)}
                  onFocus={() => onCardFocus(index)}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") onCardMouseEnter(index);
                  }}
                  onPointerLeave={(event) => {
                    if (event.pointerType === "mouse") onCardMouseLeave();
                  }}
                  style={{ "--card-order": index } as CSSProperties}
                  type="button"
                >
                  <div className="card-header">
                    <div className="card-index">
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <ProtocolIcon compact type={card.type} />
                    </div>
                    <div className="card-cost">
                      <small>ЗРД</small>
                      {card.cost}
                    </div>
                  </div>
                  <div className="card-name">{card.name}</div>
                  <CardEffectSummary card={card} />
                  <span className="card-tooltip" id={`card-tooltip-${index}`} role="tooltip">
                    <strong>{card.name}</strong>
                    <span>{card.description}</span>
                    <small>
                      {isSelected
                        ? "Тап по цели: применить · повторный тап: отменить"
                        : "Тап: выбрать или применить Протокол"}
                    </small>
                  </span>
                </button>
              );
            })}
          </div>

          <button
            className="end-turn pixel-end-turn"
            data-onboarding-active={onboardingStep === "end-turn" ? "true" : undefined}
            disabled={!isPlayerTurn}
            onClick={onEndTurn}
            type="button"
          >
            <span>Завершить</span> ход
          </button>
        </div>

        <PixelPanel className="pixel-battle-log">
          <span className="pixel-log-title">Журнал</span>
          <div className="log-lines">
            {combat.log.length === 0 ? <div>Канал чист // ожидание действия</div> : null}
            {combat.log.slice(-4).map((line, index) => (
              <div key={`${line}-${index}`}>{line}</div>
            ))}
          </div>
        </PixelPanel>

        {stateValue === "victory" || stateValue === "defeat" ? (
          <div className={`outcome-banner ${stateValue}`}>
            <div>{stateValue === "victory" ? "Победа" : "Поражение"}</div>
            <button className="continue-button" onClick={onResolve} type="button">
              {stateValue === "victory" ? "Продолжить →" : "Завершить забег"}
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
