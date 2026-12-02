import { describe, expect, it } from "vitest";
import { sceneFailureFor, sceneFailureFromError } from "../sceneFailure";

const ok = { followPaused: false, cameraReady: true, resultsReady: true, rightReady: true, rejectedLayers: [], mismatchedLayers: [] };

describe("scene failure reason (D4)", () => {
  it("names the first failing check", () => {
    expect(sceneFailureFor(7, { ...ok, cameraReady: false })).toEqual({ revision: 7, code: "CAMERA_NOT_SETTLED" });
    expect(sceneFailureFor(7, { ...ok, cameraReady: false, followPaused: true })).toEqual({ revision: 7, code: "FOLLOW_PAUSED" });
    expect(sceneFailureFor(7, { ...ok, resultsReady: false })).toEqual({ revision: 7, code: "RESULT_NOT_RENDERED" });
    expect(sceneFailureFor(7, { ...ok, rightReady: false })).toEqual({ revision: 7, code: "COMPARE_RIGHT_NOT_READY" });
    expect(sceneFailureFor(7, { ...ok, cameraReady: false, rejectedLayers: ["a"] })).toEqual({ revision: 7, code: "LAYER_REJECTED", layers: ["a"] });
    expect(sceneFailureFor(7, { ...ok, mismatchedLayers: ["b"] })).toEqual({ revision: 7, code: "LAYER_NOT_VISIBLE", layers: ["b"] });
  });
  it("keeps a thrown code and hides free-text messages", () => {
    expect(sceneFailureFromError(3, new Error("RESULT_COLLECTION_VERTEX_LIMIT"))).toEqual({ revision: 3, code: "RESULT_COLLECTION_VERTEX_LIMIT" });
    expect(sceneFailureFromError(3, new Error("Cannot read properties of undefined"))).toEqual({ revision: 3, code: "RENDER_EXCEPTION" });
  });
});
