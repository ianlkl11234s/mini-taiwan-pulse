/**
 * D4: a concrete reason for a scene command that did not reach "ready".
 *
 * The gateway only learns `phase: "error"` from the browser report, so the Agent used to see a bare
 * SCENE_ERROR and could not tell "camera did not settle" from "result still loading" or "a layer was
 * refused". The page keeps the last failure here and returns it in map_context.sceneFailure (a query
 * result the gateway passes through untouched), so no gateway change is needed. Codes are stable
 * UPPER_SNAKE strings; the MCP turns them into plain-language hints.
 */
export type SceneFailureCode =
  | "FOLLOW_PAUSED"
  | "CAMERA_NOT_SETTLED"
  | "RESULT_NOT_RENDERED"
  | "COMPARE_RIGHT_NOT_READY"
  | "LAYER_REJECTED"
  | "LAYER_NOT_VISIBLE"
  | "RENDER_EXCEPTION"
  | (string & {});

export type SceneFailure = { revision: number; code: SceneFailureCode; layers?: string[] };

export type SceneChecks = {
  followPaused: boolean;
  cameraReady: boolean;
  resultsReady: boolean;
  rightReady: boolean;
  rejectedLayers: readonly string[];
  mismatchedLayers: readonly string[];
};

const MAX_LAYERS = 10;

/** The first failing check wins, in the order an Agent can act on it. */
export function sceneFailureFor(revision: number, checks: SceneChecks): SceneFailure {
  if (checks.rejectedLayers.length) return { revision, code: "LAYER_REJECTED", layers: checks.rejectedLayers.slice(0, MAX_LAYERS) };
  if (!checks.cameraReady) return { revision, code: checks.followPaused ? "FOLLOW_PAUSED" : "CAMERA_NOT_SETTLED" };
  if (!checks.resultsReady) return { revision, code: "RESULT_NOT_RENDERED" };
  if (!checks.rightReady) return { revision, code: "COMPARE_RIGHT_NOT_READY" };
  if (checks.mismatchedLayers.length) return { revision, code: "LAYER_NOT_VISIBLE", layers: checks.mismatchedLayers.slice(0, MAX_LAYERS) };
  return { revision, code: "RENDER_EXCEPTION" };
}

/** A thrown render error carries its code as the message (e.g. MAP_NOT_READY, RESULT_COLLECTION_VERTEX_LIMIT). */
export function sceneFailureFromError(revision: number, error: unknown): SceneFailure {
  const message = error instanceof Error ? error.message : "";
  return { revision, code: /^[A-Z][A-Z0-9_]{2,63}$/.test(message) ? message : "RENDER_EXCEPTION" };
}
