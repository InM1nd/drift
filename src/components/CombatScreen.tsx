import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMachine } from "@xstate/react";
import { playUiCue, type CueKind } from "../audio/uiCues";
import { combatMachine } from "../engine/combatMachine";
import { createInitialCombatState } from "../engine/combatState";
import type { CombatState, EnemyCombatantState } from "../engine/combatState";
import { computeDamage } from "../engine/resolveEffect";
import { peekNextMove } from "../engine/enemyAi";
import { getCardById } from "../data/cards";
import { getInjectorById } from "../data/injectors";
import { getMapNodeById } from "../data/mapNodes";
import { useMetaStore } from "../state/metaStore";
import { useRunStore } from "../state/runStore";
import { GameMenu } from "./GameMenu";
import { AttackIcon, RepairIcon, ShieldIcon, type PixelInjectorKind } from "./icons";
import { STATUS_ICONS } from "./statusIcons";
import { PixelCombatLayout } from "./pixel/PixelCombatLayout";
import {
  deriveCombatPresentation,
  type CombatPresentationFrame,
} from "./combatPresentation";
import "./CombatScreen.css";

const PHASE_LABELS: Record<string, string> = {
  playerTurn: "Ваш ход",
  endingTurn: "Передача хода",
  enemyTurn: "Ответ противника",
  victory: "Сектор очищен",
  defeat: "Связь потеряна",
};

function cardNeedsTarget(cardId: string): boolean {
  const card = getCardById(cardId);
  return card.effects.some((effect) => (effect.kind === "damage" || effect.kind === "applyStatus") && effect.target === "enemy");
}

function cardEffectiveCost(cardId: string, combat: CombatState): number {
  const card = getCardById(cardId);
  if (card.cost === "X") return combat.player.energy;
  return Math.max(0, card.cost - combat.player.nextCardCostReduction);
}

function intentFor(enemy: EnemyCombatantState, combat: CombatState): { icon: ReactNode; text: ReactNode } | null {
  if (enemy.hp <= 0) return null;
  const player = combat.player;
  const move = peekNextMove(enemy);
  switch (move.kind) {
    case "damage":
      return { icon: <AttackIcon className="intent-icon" />, text: String(computeDamage(enemy, player, move.amount)) };
    case "block":
      return { icon: <ShieldIcon className="intent-icon" />, text: String(move.amount) };
    case "applyStatus":
      return { icon: STATUS_ICONS[move.status], text: `+${move.stacks}` };
    case "summon":
      return { icon: <RepairIcon className="intent-icon" />, text: "?" };
    case "damageWithStatus":
      return {
        icon: <AttackIcon className="intent-icon" />,
        text: <>{computeDamage(enemy, player, move.amount)}+{STATUS_ICONS[move.status]}{move.stacks}</>,
      };
    case "damagePerCardPlayed": {
      // Живой прогноз "если ход закончится прямо сейчас" — обновляется по мере
      // розыгрыша карт, т.к. итоговое число карт за ход ещё не решено игроком.
      const base = move.perCard * combat.cardsPlayedThisTurn;
      return {
        icon: <AttackIcon className="intent-icon" />,
        text: `${computeDamage(enemy, player, base)} (x${move.perCard}/карта)`,
      };
    }
  }
}

export function CombatScreen() {
  const node = useRunStore((s) => getMapNodeById(s.mapNodes, s.currentNodeId));
  const deck = useRunStore((s) => s.deck);
  const playerHp = useRunStore((s) => s.player.hp);
  const playerMaxHp = useRunStore((s) => s.player.maxHp);
  const combatSeed = useRunStore((s) => s.combatSeed);
  const activeCombatState = useRunStore((s) => s.activeCombatState);
  const ownedModuleIds = useRunStore((s) => s.ownedModuleIds);
  const carriedOverdrive = useRunStore((s) => s.carriedOverdrive);
  const injectorIds = useRunStore((s) => s.injectorIds);
  const onboardingStep = useMetaStore((s) => s.onboarding.currentStep);
  const completeOnboardingStep = useMetaStore((s) => s.completeOnboardingStep);
  const skipOnboarding = useMetaStore((s) => s.skipOnboarding);

  const [state, send] = useMachine(combatMachine, {
    input: {
      combat:
        activeCombatState ??
        createInitialCombatState(playerHp, deck, node.enemyIds ?? [], combatSeed ?? Date.now(), {
          playerMaxHp,
          modules: ownedModuleIds,
          carriedOverdrive,
          injectorIds,
        }),
    },
  });
  const combat = state.context.combat;
  const isPlayerTurn = state.value === "playerTurn";
  const phaseLabel = PHASE_LABELS[String(state.value)] ?? String(state.value);
  const selectedCardId = combat.selectedHandIndex === null ? null : combat.hand[combat.selectedHandIndex];
  const selectedInjectorId =
    combat.selectedInjectorIndex === null ? null : combat.injectors[combat.selectedInjectorIndex];
  const selectedCard = selectedCardId ? getCardById(selectedCardId) : null;
  const selectedInjector = selectedInjectorId ? getInjectorById(selectedInjectorId) : null;
  const selectedAction = selectedCard?.name ?? selectedInjector?.name ?? "Действие не выбрано";
  const playerHpPercent = Math.max(0, (combat.player.hp / combat.player.maxHp) * 100);
  const [combatNotice, setCombatNotice] = useState<{ text: string; kind: CueKind } | null>(null);
  const [presentationFrame, setPresentationFrame] = useState<CombatPresentationFrame | null>(null);
  const [inspectedCardIndex, setInspectedCardIndex] = useState<number | null>(null);
  const previousCombatRef = useRef(combat);
  const presentationTimeoutRef = useRef<number | null>(null);
  const selectedCardNeedsTarget = selectedCardId ? cardNeedsTarget(selectedCardId) : false;
  const targetingActive = selectedCardNeedsTarget || selectedInjector !== null;
  const lowHull = playerHpPercent <= 30;

  // Зеркалим состояние боя в runStore при каждом изменении — это и есть
  // снапшот для восстановления после перезагрузки (см. runStore.ts).
  useEffect(() => {
    useRunStore.getState().updateActiveCombat(combat);
  }, [combat]);

  useEffect(() => {
    if (!combatNotice) return;
    const timeout = window.setTimeout(() => setCombatNotice(null), 1400);
    return () => window.clearTimeout(timeout);
  }, [combatNotice]);

  useEffect(() => {
    const previous = previousCombatRef.current;
    previousCombatRef.current = combat;
    const nextFrame = deriveCombatPresentation(previous, combat);
    if (!nextFrame) return;

    if (presentationTimeoutRef.current !== null) {
      window.clearTimeout(presentationTimeoutRef.current);
    }
    setPresentationFrame(nextFrame);
    if (nextFrame.notice) setCombatNotice(nextFrame.notice);
    if (nextFrame.cue) playUiCue(nextFrame.cue);
    presentationTimeoutRef.current = window.setTimeout(() => {
      setPresentationFrame(null);
      presentationTimeoutRef.current = null;
    }, 560);
  }, [combat]);

  useEffect(
    () => () => {
      if (presentationTimeoutRef.current !== null) {
        window.clearTimeout(presentationTimeoutRef.current);
      }
    },
    [],
  );

  function injectorGlyphKind(id: string): PixelInjectorKind {
    if (id === "overdrive-stim") return "overdriveStim";
    if (id === "shield-injector") return "shieldInjector";
    if (id === "combat-stimulant") return "combatStimulant";
    if (id === "medgel") return "medgel";
    if (id === "reactor-booster") return "reactorBooster";
    return "empInjector";
  }

  function handleResolved() {
    useRunStore
      .getState()
      .resolveCombat(state.value as "victory" | "defeat", combat.player.hp, combat.player.statuses.overdrive ?? 0);
  }

  function handleSelectCard(index: number): boolean {
    const cardId = combat.hand[index];
    if (!cardId || !isPlayerTurn) return false;
    const cost = cardEffectiveCost(cardId, combat);
    const card = getCardById(cardId);
    const isAffordable = card.cost === "X" || combat.player.energy >= cost;
    if (!isAffordable) {
      setCombatNotice({ kind: "warning", text: `Недостаточно заряда. Нужно ${cost}, доступно ${combat.player.energy}.` });
      return false;
    }
    send({ type: "SELECT_CARD", index });
    return true;
  }

  function handleCardActivate(index: number) {
    const cardId = combat.hand[index];
    const isSelected = combat.selectedHandIndex === index;
    const needsTarget = cardId ? cardNeedsTarget(cardId) : false;
    setInspectedCardIndex(cardId && !isSelected && needsTarget ? index : null);
    if (!handleSelectCard(index)) return;
    if (needsTarget && !isSelected) {
      completeOnboardingStep("select-targeted-card");
    } else if (!needsTarget) {
      completeOnboardingStep("play-untargeted-card");
    }
  }

  function handleCancelSelection() {
    if (combat.selectedHandIndex !== null) {
      setInspectedCardIndex(null);
      send({ type: "SELECT_CARD", index: combat.selectedHandIndex });
      return;
    }
    if (combat.selectedInjectorIndex !== null) {
      send({ type: "SELECT_INJECTOR", index: combat.selectedInjectorIndex });
    }
  }

  function handleTargetEnemy(index: number) {
    send({ type: "TARGET_ENEMY", index });
    if (selectedCardNeedsTarget) completeOnboardingStep("choose-target");
  }

  function handleEndTurn() {
    send({ type: "END_TURN" });
    completeOnboardingStep("end-turn");
  }

  function handleAcknowledgeOnboarding() {
    if (onboardingStep === "inspect-intent" || onboardingStep === "read-status") {
      completeOnboardingStep(onboardingStep);
    }
  }

  return (
    <>
      <PixelCombatLayout
        cardEffectiveCost={cardEffectiveCost}
        cardNeedsTarget={cardNeedsTarget}
        combat={combat}
        combatNotice={combatNotice}
        injectorGlyphKind={injectorGlyphKind}
        inspectedCardIndex={inspectedCardIndex}
        intentForEnemy={intentFor}
        isPlayerTurn={isPlayerTurn}
        lowHull={lowHull}
        nodeLabel={node.label}
        nodeSeed={node.id}
        nodeType={node.type}
        onCardActivate={handleCardActivate}
        onCardBlur={() => setInspectedCardIndex(null)}
        onCardFocus={(index) => setInspectedCardIndex(index)}
        onCardMouseEnter={(index) => setInspectedCardIndex(index)}
        onCardMouseLeave={() => setInspectedCardIndex(null)}
        onCancelSelection={handleCancelSelection}
        onAcknowledgeOnboarding={handleAcknowledgeOnboarding}
        onEndTurn={handleEndTurn}
        onResolve={handleResolved}
        onSelectInjector={(index) => send({ type: "SELECT_INJECTOR", index })}
        onSkipOnboarding={skipOnboarding}
        onTargetEnemy={handleTargetEnemy}
        onboardingStep={onboardingStep}
        phaseLabel={phaseLabel}
        presentationFrame={presentationFrame}
        selectedAction={selectedAction}
        stateValue={String(state.value)}
        targetingActive={targetingActive}
      />
      <GameMenu devTools={{ combat, send }} />
    </>
  );
}
