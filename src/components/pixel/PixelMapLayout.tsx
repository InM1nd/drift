import { useLayoutEffect, useRef, useState } from "react";
import { CreditsIcon, HullIcon, ThreatIcon } from "../icons";
import { NODE_ICONS } from "../mapIcons";
import { RoomBackdrop } from "../RoomBackdrop";
import type { MapNodeType } from "../../types/run";
import "./PixelLayout.css";

interface PixelMapNode {
  id: string;
  label: string;
  type: MapNodeType;
  next: string[];
}

interface PixelMapLayoutProps {
  title: string;
  mapNodes: PixelMapNode[];
  displayLayers: string[][];
  currentNode: PixelMapNode;
  currentLayerIndex: number;
  currentNodeId: string;
  resolvedNodeIds: string[];
  awaitingChoice: boolean;
  showBranchHint: boolean;
  playerHp: number;
  playerMaxHp: number;
  credits: number;
  threatLevel: number;
  deckSize: number;
  moduleCount: number;
  injectorCount: number;
  onChoose: (nodeId: string) => void;
  onEnterNode: () => void;
}

interface MapRouteLine {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  state: "active" | "resolved" | "default";
}

function mapNodeById(mapNodes: PixelMapNode[], id: string): PixelMapNode {
  const node = mapNodes.find((item) => item.id === id);
  return node ?? mapNodes[0];
}

export function PixelMapLayout({
  title,
  mapNodes,
  displayLayers,
  currentNode,
  currentLayerIndex,
  currentNodeId,
  resolvedNodeIds,
  awaitingChoice,
  showBranchHint,
  playerHp,
  playerMaxHp,
  credits,
  threatLevel,
  deckSize,
  moduleCount,
  injectorCount,
  onChoose,
  onEnterNode,
}: PixelMapLayoutProps) {
  const routeRef = useRef<HTMLDivElement>(null);
  const [routeLines, setRouteLines] = useState<MapRouteLine[]>([]);

  useLayoutEffect(() => {
    const route = routeRef.current;
    if (!route) return;

    const updateRouteLines = () => {
      const routeRect = route.getBoundingClientRect();
      const nodesById = new Map(
        Array.from(route.querySelectorAll<HTMLElement>("[data-map-node]")).map((node) => [node.dataset.mapNode, node]),
      );
      const lines = mapNodes.flatMap((node) => {
        const source = nodesById.get(node.id);
        if (!source) return [];

        return node.next.flatMap((nextId) => {
          const target = nodesById.get(nextId);
          if (!target) return [];

          const sourceRect = source.getBoundingClientRect();
          const targetRect = target.getBoundingClientRect();
          const state: MapRouteLine["state"] = node.id === currentNodeId
            ? "active"
            : resolvedNodeIds.includes(node.id)
              ? "resolved"
              : "default";
          return [{
            key: `${node.id}-${nextId}`,
            x1: sourceRect.left + sourceRect.width / 2 - routeRect.left,
            y1: sourceRect.bottom - routeRect.top,
            x2: targetRect.left + targetRect.width / 2 - routeRect.left,
            y2: targetRect.top - routeRect.top,
            state,
          }];
        });
      });
      setRouteLines(lines);
    };

    updateRouteLines();
    const observer = new ResizeObserver(updateRouteLines);
    observer.observe(route);
    window.addEventListener("resize", updateRouteLines);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateRouteLines);
    };
  }, [currentNodeId, displayLayers, mapNodes, resolvedNodeIds]);

  return (
    <div className="screen-layout map-screen pixel-map-screen">
      <RoomBackdrop kind="map" seed={currentNode.id} />

      <header className="pixel-map-header">
        <div className="pixel-map-title-row">
          <div className="pixel-map-title">
            <span className="screen-kicker">NAV // ASTROLABE</span>
            <h1>{title}</h1>
          </div>
          <div className="pixel-map-vitals">
            <span><HullIcon /><strong>{playerHp}/{playerMaxHp}</strong></span>
            <span><CreditsIcon /><strong>₡ {credits}</strong></span>
            <span><ThreatIcon /><strong>T{threatLevel}</strong></span>
          </div>
        </div>
        <div className="pixel-map-manifest" aria-label="Состав забега">
          <span>Протоколы <strong>{deckSize}</strong></span>
          <span>Модули <strong>{moduleCount}</strong></span>
          <span>Инъекторы <strong>{injectorCount}</strong></span>
        </div>
      </header>

      <section className={`pixel-map-stage pixel-map-stage-${displayLayers.length}`}>
        <div aria-hidden="true" className="pixel-map-astrolabe-rings">
          <span />
          <span />
          <span />
        </div>
        <div className="pixel-map-route" ref={routeRef}>
          <svg aria-hidden="true" className="pixel-map-connections">
            {routeLines.map((line) => (
              <line
                className={`pixel-map-connection ${line.state}`}
                key={line.key}
                x1={line.x1}
                x2={line.x2}
                y1={line.y1}
                y2={line.y2}
              />
            ))}
          </svg>
          {displayLayers.map((layer, layerIndex) => {
            const isFullyVisible = layerIndex <= currentLayerIndex + 1;
            return (
              <div className="pixel-map-layer" key={layerIndex}>
                <div className="pixel-map-layer-token">
                  <span>L{String(layerIndex + 1).padStart(2, "0")}</span>
                </div>
                <div className="pixel-map-layer-nodes">
                  {layer.map((nodeId) => {
                    if (!isFullyVisible) {
                      return (
                        <div className="pixel-map-node locked" key={nodeId} title="Пока неизвестно">
                          <span aria-hidden="true">?</span>
                          <small>Неизвестно</small>
                        </div>
                      );
                    }

                    const node = mapNodeById(mapNodes, nodeId);
                    const resolved = resolvedNodeIds.includes(nodeId);
                    const isCurrent = nodeId === currentNodeId;
                    const isChoice = awaitingChoice && currentNode.next.includes(nodeId);
                    const classes = [
                      "pixel-map-node",
                      resolved ? "resolved" : "",
                      isCurrent && !awaitingChoice ? "current" : "",
                      isChoice ? "choice" : "",
                    ]
                      .filter(Boolean)
                      .join(" ");
                    const content = (
                      <>
                        <span className="pixel-map-node-icon">{NODE_ICONS[node.type]}</span>
                        <span className="pixel-map-node-label">{node.label}</span>
                        {resolved ? <small>Пройдено</small> : null}
                      </>
                    );

                    if (isChoice) {
                      return (
                        <button
                          className={classes}
                          data-map-node={nodeId}
                          key={nodeId}
                          onClick={() => onChoose(nodeId)}
                          type="button"
                        >
                          {content}
                        </button>
                      );
                    }

                    return (
                      <div className={classes} data-map-node={nodeId} key={nodeId}>
                        {content}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="pixel-map-context">
        {awaitingChoice ? (
          <p className="pixel-map-hint" role="status">
            {showBranchHint ? "Выбери ветку на карте с учётом ресурсов и состава колоды" : "Выбери следующий узел на карте"}
          </p>
        ) : (
          <button className="primary-button pixel-map-action" onClick={onEnterNode} type="button">
            Войти: {currentNode.label} →
          </button>
        )}
      </div>
    </div>
  );
}
