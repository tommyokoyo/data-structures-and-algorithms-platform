import { describe, expect, it } from "vitest";
import { AlgorithmDomainError, initialPlaybackState, transitionPlayback } from "../src";

describe("playback state machine", () => {
  it.each([
    ["PLAY"],
    ["PAUSE"],
    ["NEXT"],
    ["PREVIOUS"],
    ["RESTART"],
    ["COMPLETE"],
  ] as const)("rejects %s before loading a trace", (type) => {
    expect(() => transitionPlayback(initialPlaybackState, { type })).toThrow(AlgorithmDomainError);
  });

  it("loads, plays, pauses, steps, seeks, restarts, and completes", () => {
    const ready = transitionPlayback(initialPlaybackState, { type: "LOAD_TRACE", totalSteps: 3 });
    expect(ready).toMatchObject({ status: "ready", currentStep: 0, totalSteps: 3 });

    const playing = transitionPlayback(ready, { type: "PLAY" });
    expect(playing.status).toBe("playing");

    const paused = transitionPlayback(playing, { type: "PAUSE" });
    expect(paused.status).toBe("paused");

    const next = transitionPlayback(paused, { type: "NEXT" });
    expect(next).toMatchObject({ status: "paused", currentStep: 1 });

    const previous = transitionPlayback(next, { type: "PREVIOUS" });
    expect(previous).toMatchObject({ status: "ready", currentStep: 0 });

    const sought = transitionPlayback(previous, { type: "SEEK", step: 2 });
    expect(sought).toMatchObject({ status: "paused", currentStep: 2 });

    const completed = transitionPlayback(sought, { type: "COMPLETE" });
    expect(completed).toMatchObject({ status: "completed", currentStep: 3 });

    const restarted = transitionPlayback(completed, { type: "RESTART" });
    expect(restarted).toMatchObject({ status: "ready", currentStep: 0 });
  });

  it("handles boundaries", () => {
    const ready = transitionPlayback(initialPlaybackState, { type: "LOAD_TRACE", totalSteps: 1 });
    expect(transitionPlayback(ready, { type: "PREVIOUS" }).currentStep).toBe(0);
    expect(transitionPlayback(ready, { type: "NEXT" })).toMatchObject({
      status: "completed",
      currentStep: 1,
    });
  });

  it("rejects invalid seek and speed values", () => {
    const ready = transitionPlayback(initialPlaybackState, { type: "LOAD_TRACE", totalSteps: 2 });
    expect(() => transitionPlayback(ready, { type: "SEEK", step: 3 })).toThrow(AlgorithmDomainError);
    expect(() => transitionPlayback(ready, { type: "SET_SPEED", speed: 0 })).toThrow(AlgorithmDomainError);
  });

  it("updates speed without changing the active step", () => {
    const ready = transitionPlayback(initialPlaybackState, { type: "LOAD_TRACE", totalSteps: 2 });
    expect(transitionPlayback(ready, { type: "SET_SPEED", speed: 2 })).toMatchObject({
      speed: 2,
      currentStep: 0,
    });
  });
});
