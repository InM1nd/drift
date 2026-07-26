import { useMetaStore } from "../state/metaStore";
import { useRunStore } from "../state/runStore";
import { getMapNodeById } from "../data/mapNodes";
import { GameMenu } from "./GameMenu";
import { PixelMapLayout } from "./pixel/PixelMapLayout";
import { SystemNotice } from "./SystemNotice";
import "./ScreenLayout.css";

export function MapScreen() {
  const mapNodes = useRunStore((s) => s.mapNodes);
  const displayLayers = useRunStore((s) => s.displayLayers);
  const currentNodeId = useRunStore((s) => s.currentNodeId);
  const resolvedNodeIds = useRunStore((s) => s.resolvedNodeIds);
  const credits = useRunStore((s) => s.credits);
  const playerHp = useRunStore((s) => s.player.hp);
  const playerMaxHp = useRunStore((s) => s.player.maxHp);
  const deckSize = useRunStore((s) => s.deck.length);
  const moduleCount = useRunStore((s) => s.ownedModuleIds.length);
  const injectorCount = useRunStore((s) => s.injectorIds.length);
  const threatLevel = useRunStore((s) => s.threatLevel);
  const enterNode = useRunStore((s) => s.enterNode);
  const choose = useRunStore((s) => s.choose);
  const onboardingStep = useMetaStore((s) => s.onboarding.currentStep);
  const completeOnboardingStep = useMetaStore((s) => s.completeOnboardingStep);
  const skipOnboarding = useMetaStore((s) => s.skipOnboarding);

  const currentNode = getMapNodeById(mapNodes, currentNodeId);
  const isResolved = resolvedNodeIds.includes(currentNodeId);
  const awaitingChoice = isResolved && currentNode.next.length > 1;
  // "Следующий слой виден полностью, дальше — частично" (docs/06-map.md).
  const currentLayerIndex = displayLayers.findIndex((layer) => layer.includes(currentNodeId));
  const showRouteOnboarding = onboardingStep === "choose-route" && awaitingChoice;

  function handleChoose(nextId: string) {
    completeOnboardingStep("choose-route");
    choose(nextId);
  }

  return (
    <>
      <PixelMapLayout
        awaitingChoice={awaitingChoice}
        credits={credits}
        currentLayerIndex={currentLayerIndex}
        currentNode={currentNode}
        currentNodeId={currentNodeId}
        deckSize={deckSize}
        displayLayers={displayLayers}
        injectorCount={injectorCount}
        mapNodes={mapNodes}
        moduleCount={moduleCount}
        onChoose={handleChoose}
        onEnterNode={enterNode}
        playerHp={playerHp}
        playerMaxHp={playerMaxHp}
        resolvedNodeIds={resolvedNodeIds}
        showBranchHint={showRouteOnboarding}
        threatLevel={threatLevel}
        title="dRift · Остов «Хорда»"
      />
      {showRouteOnboarding ? (
        <SystemNotice
          actions={
            <button className="secondary-button onboarding-skip-button" onClick={skipOnboarding} type="button">
              Пропустить обучение
            </button>
          }
          className="system-notice-onboarding"
          kind="system"
          message="Сравни типы доступных отсеков и выбери ветку под состояние корпуса, колоды и ресурсов."
        />
      ) : null}
      <GameMenu />
    </>
  );
}
