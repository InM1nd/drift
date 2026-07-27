export type MapRouteLineState = "active" | "resolved" | "default";

export function routeLineState(
  sourceId: string,
  targetId: string,
  currentNodeId: string,
  resolvedNodeIds: string[],
): MapRouteLineState {
  if (sourceId === currentNodeId) return "active";
  return resolvedNodeIds.includes(sourceId) && (targetId === currentNodeId || resolvedNodeIds.includes(targetId))
    ? "resolved"
    : "default";
}
