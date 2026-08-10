import { produceSnapshots, callStackSnapshotReducer } from "@alp/algorithm-engine";
import { describe, expect, it } from "vitest";
import {
  createFactorialExecutionTrace,
  factorialSemanticSourceMap,
  factorialSourceBlocks,
  generateFactorialPredictionQuestions,
  validateFactorialInput,
} from "../src";

describe("factorial recursion trace", () => {
  it.each([
    [0, 1, 1],
    [1, 1, 1],
    [2, 2, 2],
    [4, 24, 4],
  ])("traces factorial(%i)", (n, result, maximumDepth) => {
    const trace = createFactorialExecutionTrace({ n });
    const snapshots = produceSnapshots(trace.initialSnapshot, trace.events, callStackSnapshotReducer);

    expect(trace.result).toBe(result);
    expect(trace.finalSnapshot.returnedValue).toBe(result);
    expect(trace.finalSnapshot.callStack).toEqual([]);
    expect(trace.finalSnapshot.counters.maximumDepth).toBe(maximumDepth);
    expect(trace.finalSnapshot.counters.totalCalls).toBe(maximumDepth);
    expect(trace.finalSnapshot.counters.baseCaseChecks).toBe(maximumDepth);
    expect(trace.finalSnapshot.counters.returns).toBe(maximumDepth);
    expect(snapshots.some((snapshot) => snapshot.callStack.some((frame) => frame.status === "waiting"))).toBe(n > 1);
    expect(trace.events.map((event) => event.id)).toEqual([...new Set(trace.events.map((event) => event.id))]);
  });

  it("keeps source mappings and predictions deterministic", () => {
    const trace = createFactorialExecutionTrace({ n: 4 });
    const questions = generateFactorialPredictionQuestions(trace);

    expect(factorialSourceBlocks.map((block) => block.language)).toEqual([
      "pseudocode",
      "typescript",
      "javascript",
      "python",
      "java",
    ]);
    expect(new Set(factorialSourceBlocks.flatMap((block) => block.lines.map((line) => `${block.id}:${line.id}`))).size)
      .toBe(factorialSourceBlocks.reduce((count, block) => count + block.lines.length, 0));
    expect(factorialSemanticSourceMap.map((mapping) => mapping.semanticStepId)).toContain("combine-result");
    expect(questions).toHaveLength(4);
    expect(questions.map((question) => question.checkpointPosition)).toEqual([
      "beginning",
      "middle-a",
      "middle-b",
      "ending",
    ]);
  });

  it("validates the educational input range", () => {
    expect(validateFactorialInput({ n: -1 })[0]).toMatch(/negative/);
    expect(validateFactorialInput({ n: 9 })[0]).toMatch(/0 through 8/);
    expect(validateFactorialInput({ n: 4 })).toEqual([]);
  });
});
