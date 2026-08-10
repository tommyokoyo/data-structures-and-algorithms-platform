"use client";

import {
  bubbleSortLesson,
  bubbleSortSortingMetadata,
  insertionSortSortingMetadata,
  mergeSortSortingMetadata,
  quickSortSortingMetadata,
  selectionSortSortingMetadata,
  algorithmSourceLanguageDescriptions,
  algorithmSourceLanguageLabels,
  algorithmSourceLanguages,
  evaluatePredictionAnswer,
  formatPlaybackStatus,
  getSortingLessonByAlgorithmId,
  getCurrentRunMetrics,
  hasLargeInputGuidance,
  maximumSortingComparisons,
  parseNumericArrayInput,
  presentAlgorithmEvent,
  resolveSemanticSourceLines,
  resolveSourceLine,
  sortingAlgorithmRegistry,
  type AlgorithmSourceBlock,
  type AlgorithmSourceLanguage,
  type NumericArrayInput,
  type SemanticSourceReference,
  type MergeSortSnapshot,
  type QuickSortSnapshot,
} from "@alp/algorithms";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LearningProgressionLinks, LearningShell } from "../learning/learning-shell";
import { usePlaybackStore } from "../../stores/playback-store";

const speeds = [0.5, 1, 2, 4] as const;

const quickSortPresets: readonly { name: string; values: readonly number[] }[] = [
  { name: "Balanced example", values: [4, 2, 6, 1, 3, 5, 7] },
  { name: "Already sorted", values: [1, 2, 3, 4, 5, 6, 7, 8] },
  { name: "Reverse sorted", values: [8, 7, 6, 5, 4, 3, 2, 1] },
  { name: "Duplicates", values: [5, 3, 5, 2, 5, 1, 4, 5] },
  { name: "All equal", values: [4, 4, 4, 4, 4, 4, 4, 4] },
  { name: "Random", values: [8, 3, 5, 4, 7, 6, 1, 2] },
];

function formatVariable(value: number | string | boolean | null | undefined): string {
  return value === undefined ? "not set" : String(value);
}

function cellStateLabel(
  active: boolean,
  compared: boolean,
  swapped: boolean,
  settled: boolean,
  role?: "pass" | "minimum" | "scan" | "key" | "shifted" | "insertion",
): string {
  if (swapped) return "swapped";
  if (role === "key") return "current key";
  if (role === "shifted") return "shifting";
  if (role === "insertion") return "insert here";
  if (role === "pass") return "next sorted";
  if (role === "minimum") return "minimum";
  if (role === "scan") return "scanning";
  if (compared) return "compared";
  if (active) return "active";
  if (settled) return "finalized";
  return "waiting";
}

const sortingMetadataById = {
  "bubble-sort": bubbleSortSortingMetadata,
  "selection-sort": selectionSortSortingMetadata,
  "insertion-sort": insertionSortSortingMetadata,
  "merge-sort": mergeSortSortingMetadata,
  "quick-sort": quickSortSortingMetadata,
} as const;

function isMergeSortSnapshot(snapshot: unknown): snapshot is MergeSortSnapshot {
  return Boolean(
    snapshot &&
      typeof snapshot === "object" &&
      "auxiliaryValues" in snapshot &&
      "treeNodes" in snapshot &&
      "mergeState" in snapshot,
  );
}

function isQuickSortSnapshot(snapshot: unknown): snapshot is QuickSortSnapshot {
  return Boolean(
    snapshot &&
      typeof snapshot === "object" &&
      "partition" in snapshot &&
      "finalizedPivotIndices" in snapshot &&
      "treeNodes" in snapshot,
  );
}

function friendlyPhase(phase: string): string {
  switch (phase) {
    case "outer-pass":
      return "Scanning adjacent pairs";
    case "early-exit":
      return "Early exit";
    case "starting-pass":
      return "Starting a new pass";
    case "scanning-unsorted-region":
      return "Searching for the smallest value";
    case "updating-minimum":
      return "Remembering a new minimum";
    case "placing-minimum":
      return "Placing the smallest value";
    case "marking-sorted-position":
      return "Growing the sorted prefix";
    case "selecting-key":
      return "Choosing the next value";
    case "scanning-sorted-prefix":
      return "Searching for its position";
    case "shifting-value":
      return "Shifting a larger value";
    case "placing-key":
      return "Inserting the key";
    case "growing-sorted-prefix":
      return "Growing the sorted prefix";
    case "entering-range":
      return "Opening a subproblem";
    case "checking-base-case":
      return "Checking the base case";
    case "sorting-left-half":
      return "Sorting the left half";
    case "sorting-right-half":
      return "Sorting the right half";
    case "preparing-merge":
      return "Merging sorted halves";
    case "choosing-pivot":
      return "Choosing the pivot";
    case "initializing-partition":
      return "Starting the partition";
    case "scanning-value":
      return "Scanning the next value";
    case "comparing-to-pivot":
      return "Comparing with the pivot";
    case "expanding-lower-partition":
      return "Growing the lower partition";
    case "swapping-into-lower-partition":
      return "Moving a value left of the pivot";
    case "keeping-value-in-upper-region":
      return "Keeping a value in the upper region";
    case "placing-pivot":
      return "Placing the pivot";
    case "partition-complete":
      return "Partition complete";
    case "sorting-left-partition":
      return "Sorting the lower region";
    case "sorting-right-partition":
      return "Sorting the upper region";
    case "copy-input":
      return "Copying input";
    case "create-buffer":
      return "Creating temporary buffer";
    case "completed":
    case "complete":
      return "Complete";
    default:
      return phase;
  }
}

function getSortingMetadata(algorithmId: string) {
  return sortingMetadataById[algorithmId as keyof typeof sortingMetadataById];
}

type SourceViewerProps = {
  blocks: readonly AlgorithmSourceBlock[];
  mappings: readonly SemanticSourceReference[];
  semanticStepId?: string | undefined;
  mode: AlgorithmSourceLanguage;
  onModeChange: (mode: AlgorithmSourceLanguage) => void;
};

function SourceViewer({ blocks, mappings, semanticStepId, mode, onModeChange }: SourceViewerProps) {
  const block = blocks.find((candidate) => candidate.language === mode) ?? blocks[0];
  const activeLines = block
    ? resolveSemanticSourceLines(semanticStepId, block.id, blocks, mappings)
    : [];
  const activeLineIds = new Set(activeLines.map((line) => line.id));
  const activeExplanation = activeLines.find((line) => line.explanation)?.explanation;

  if (!block) {
    return null;
  }

  return (
    <article className="min-w-0 rounded-md border theme-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Algorithm steps</h2>
          <p className="mt-1 text-sm theme-muted">
            Pseudocode explains the idea. Language views show the same control flow in real code.
          </p>
        </div>
        <div className="max-w-full overflow-x-auto">
          <div className="flex min-w-max rounded-md border theme-token-border p-1" role="tablist" aria-label="Source view">
          {algorithmSourceLanguages
            .filter((sourceMode) => blocks.some((candidate) => candidate.language === sourceMode))
            .map((sourceMode) => (
            <button
              aria-selected={mode === sourceMode}
              className={[
                "rounded-sm px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-offset-2",
                mode === sourceMode ? "theme-primary" : "theme-surface",
              ].join(" ")}
              key={sourceMode}
              onClick={() => onModeChange(sourceMode)}
              role="tab"
              type="button"
            >
              {algorithmSourceLanguageLabels[sourceMode]}
            </button>
          ))}
          </div>
        </div>
      </div>
      <p className="mt-3 text-sm theme-muted">{algorithmSourceLanguageDescriptions[block.language]}</p>
      <ol aria-label={`${block.title} lines`} className="mt-3 max-w-full overflow-x-auto text-sm">
        {block.lines.map((line) => {
          const active = activeLineIds.has(line.id);
          return (
            <li
              aria-current={active ? "step" : undefined}
              className={[
                "grid min-w-[30rem] grid-cols-[2rem_1.5rem_1fr] gap-2 rounded-sm px-2 py-1.5",
                active ? "bg-[var(--accent-muted)] font-semibold outline outline-1 outline-[var(--accent)]" : "bg-[var(--code-background)]",
              ].join(" ")}
              data-testid={active ? "active-source-line" : undefined}
              key={line.id}
            >
              <span className="theme-muted">{line.lineNumber}</span>
              <span aria-hidden="true">{active ? ">" : ""}</span>
              <code className="whitespace-pre" style={{ paddingLeft: `${line.indentation * 1.25}rem` }}>
                {line.code}
              </code>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-sm theme-muted">
        {activeExplanation ?? "Execution state update. Step to a meaningful algorithm action to highlight source."}
      </p>
    </article>
  );
}

export function SortingIndexPage() {
  const algorithms = sortingAlgorithmRegistry.listByCategory("sorting");
  return (
    <main className="min-h-screen px-4 py-6 sm:px-8">
      <section className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-semibold">Sorting Laboratory</h1>
        <p className="mt-3 max-w-2xl theme-muted">
          Learn sorting algorithms by inspecting semantic traces, replayed state, source mapping, and interview reasoning.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link className="rounded-md border-2 border-[var(--accent)] theme-surface p-4 hover:border-[var(--primary)] focus:outline focus:outline-2 focus:outline-offset-2 sm:col-span-2" href="/learn/sorting/compare">
            <h2 className="text-lg font-semibold">Compare Algorithms</h2>
            <p className="mt-1 text-sm theme-muted">Run multiple sorting algorithms against the same input and inspect their trade-offs.</p>
            <span className="mt-3 inline-flex rounded-md theme-primary px-3 py-2 text-sm">Compare now</span>
          </Link>
          {algorithms.map((algorithm) => {
            const metadata = getSortingMetadata(algorithm.id);
            return (
            <Link className="rounded-md border theme-surface p-4 hover:border-[var(--primary)] focus:outline focus:outline-2 focus:outline-offset-2" href={`/learn/sorting/${algorithm.id}`} key={algorithm.id}>
              <h2 className="text-lg font-semibold">{algorithm.name}</h2>
              <p className="mt-1 text-sm theme-muted">{metadata?.shortDescription ?? algorithm.description}</p>
              <dl className="mt-3 grid grid-cols-2 gap-1 text-sm">
                <dt>Best</dt><dd>{metadata?.complexity.best.class ?? algorithm.metadata.complexity.best.class}</dd>
                <dt>Average</dt><dd>{metadata?.complexity.average.class ?? algorithm.metadata.complexity.average.class}</dd>
                <dt>Worst</dt><dd>{metadata?.complexity.worst.class ?? algorithm.metadata.complexity.worst.class}</dd>
                <dt>Space</dt><dd>{metadata?.complexity.space.class ?? algorithm.metadata.complexity.space.class}</dd>
                <dt>Stable</dt><dd>{metadata?.stable ? "Yes" : "No"}</dd>
                <dt>Adaptive</dt><dd>{metadata?.adaptive ? "Yes" : "No"}</dd>
              </dl>
            </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}

type ReferenceDemoProps = {
  algorithmId?: string;
};

export function ReferenceDemo({ algorithmId = "bubble-sort" }: ReferenceDemoProps) {
  const {
    activeGuidedQuestion,
    continueAfterGuidedQuestion,
    currentEvent,
    currentSnapshot,
    guidedMode,
    inputText,
    next,
    pause,
    playback,
    play,
    predictionQuestions,
    previous,
    regenerate,
    resetInput,
    restart,
    selectGuidedOption,
    selectedGuidedOptionId,
    setGuidedMode,
    setInputText,
    setSpeed,
    skipGuidedQuestion,
    submitGuidedAnswer,
    submittedGuidedOptionId,
    trace,
    useExample,
    usePreset,
    validationMessage,
    answeredGuidedQuestionIds,
    setAlgorithmId,
  } = usePlaybackStore();

  useEffect(() => {
    setAlgorithmId(algorithmId);
  }, [algorithmId, setAlgorithmId]);

  useEffect(() => {
    const input = new URLSearchParams(window.location.search).get("input");
    if (!input) return;
    const parsed = parseNumericArrayInput(input);
    if (parsed.ok) {
      usePreset(parsed.input);
    }
  }, [usePreset]);

  useEffect(() => {
    if (playback.status !== "playing") return;
    const interval = window.setInterval(() => {
      const state = usePlaybackStore.getState();
      if (state.playback.currentStep >= state.playback.totalSteps) {
        state.pause();
        return;
      }
      state.next();
    }, 900 / playback.speed);
    return () => window.clearInterval(interval);
  }, [playback.status, playback.speed]);

  const lesson = getSortingLessonByAlgorithmId(algorithmId) ?? bubbleSortLesson;
  const metadata = getSortingMetadata(lesson.algorithmId) ?? bubbleSortSortingMetadata;
  const sourceBlocks = lesson.sourceBlocks;
  const mergeSnapshot = isMergeSortSnapshot(currentSnapshot) ? currentSnapshot : null;
  const quickSnapshot = isQuickSortSnapshot(currentSnapshot) ? currentSnapshot : null;
  const arraySnapshot: import("@alp/algorithm-engine").ArrayAlgorithmSnapshot | null =
    isMergeSortSnapshot(currentSnapshot) || isQuickSortSnapshot(currentSnapshot)
      ? null
      : (currentSnapshot as import("@alp/algorithm-engine").ArrayAlgorithmSnapshot);
  const action = presentAlgorithmEvent(
    currentEvent,
    (arraySnapshot ?? currentSnapshot) as import("@alp/algorithm-engine").ArrayAlgorithmSnapshot,
    trace as import("@alp/algorithm-engine").AlgorithmExecutionTrace<NumericArrayInput, readonly number[], import("@alp/algorithm-engine").ArrayAlgorithmSnapshot>,
    sourceBlocks,
  );
  const activeSource = resolveSourceLine(currentEvent, sourceBlocks);
  const metrics = getCurrentRunMetrics(
    trace as import("@alp/algorithm-engine").AlgorithmExecutionTrace<NumericArrayInput, readonly number[], import("@alp/algorithm-engine").ArrayAlgorithmSnapshot>,
  );
  const atStart = playback.currentStep === 0;
  const atEnd = playback.currentStep >= playback.totalSteps;
  const guidedEvaluation = activeGuidedQuestion && submittedGuidedOptionId
    ? evaluatePredictionAnswer(activeGuidedQuestion, submittedGuidedOptionId)
    : null;
  const largeInput = hasLargeInputGuidance(trace.input.values.length);
  const [sourceMode, setSourceMode] = useState<AlgorithmSourceLanguage>("pseudocode");
  const semanticStepId = currentEvent?.source?.semanticStepId;
  const semanticSourceMap = lesson.sourceMap ?? [];
  const selectedSourceBlock = sourceBlocks.find((block) => block.language === sourceMode);
  const currentSourceLines = resolveSemanticSourceLines(
    semanticStepId,
    selectedSourceBlock?.id ?? "",
    sourceBlocks,
    semanticSourceMap,
  );
  const completedCheckpointCount = answeredGuidedQuestionIds.length;
  const sortedRegion = arraySnapshot?.markedRanges.at(-1);

  return (
    <LearningShell currentId={lesson.algorithmId} title={metadata.name}>
    <main className="min-h-screen px-3 py-4 sm:px-6 lg:px-8">
      <section className="mx-auto flex max-w-6xl flex-col gap-5">
        <header className="border-b border-[var(--border)] pb-4">
          <Link className="text-sm font-medium theme-muted" href="/learn/sorting">Sorting Laboratory</Link>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{metadata.name}</h1>
          <p className="mt-2 max-w-3xl theme-muted">{lesson.summary}</p>
        </header>
        <section className="rounded-md border theme-surface p-4" aria-labelledby="try-it-heading">
          <h2 className="text-xl font-semibold" id="try-it-heading">Try it</h2>
          <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto] lg:items-end">
            <label className="grid gap-1">
              <span className="text-sm font-semibold">Array input</span>
              <input className="w-full rounded-md border theme-token-border bg-[var(--surface)] px-3 py-2 focus:outline focus:outline-2 focus:outline-offset-2" onChange={(event) => setInputText(event.target.value)} value={inputText} />
            </label>
            <div className="flex flex-wrap gap-2">
              <button className="rounded-md theme-primary px-3 py-2 focus:outline focus:outline-2 focus:outline-offset-2" onClick={regenerate} type="button">Generate trace</button>
              <button className="rounded-md border theme-token-border px-3 py-2 focus:outline focus:outline-2 focus:outline-offset-2" onClick={resetInput} type="button">Reset</button>
              <button className="rounded-md border theme-token-border px-3 py-2 focus:outline focus:outline-2 focus:outline-offset-2" onClick={useExample} type="button">Deterministic shuffle</button>
            </div>
          </div>
          {trace.algorithmId === "quick-sort" ? (
            <div className="mt-3 flex flex-wrap gap-2" aria-label="Quick Sort presets">
              {quickSortPresets.map((preset) => (
                <button
                  className="rounded-md border theme-token-border px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-offset-2"
                  key={preset.name}
                  onClick={() => usePreset({ values: preset.values })}
                  type="button"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          ) : null}
          {validationMessage ? <p className="mt-2 text-sm font-medium text-[var(--danger)]" role="alert">{validationMessage}</p> : null}
          {largeInput ? (
            <p className="mt-2 rounded-md bg-[var(--accent-muted)] p-3 text-sm text-[var(--warning)]" data-testid="large-input-guidance">
              This input generates a long trace because this algorithm may perform quadratic work. {trace.input.values.length} values can require {maximumSortingComparisons(trace.algorithmId, trace.input.values.length)} comparisons before swaps and state events.
            </p>
          ) : null}
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.25fr_0.9fr]" aria-labelledby="current-execution-heading">
          <div className="min-w-0 rounded-md border theme-surface p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold" id="current-execution-heading">Current execution</h2>
                <p className="text-sm theme-muted">Trace step {playback.currentStep} of {playback.totalSteps}</p>
              </div>
              <span className="rounded-sm bg-[var(--surface-muted)] px-2 py-1 text-sm font-medium" data-testid="playback-status">{formatPlaybackStatus(playback.status)}</span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2" aria-label="Current array">
              {currentSnapshot.values.map((value, index) => {
                const active = quickSnapshot
                  ? Boolean(quickSnapshot.activeRange && index >= quickSnapshot.activeRange.start && index <= quickSnapshot.activeRange.end)
                  : mergeSnapshot
                  ? Boolean(mergeSnapshot.activeRange && index >= mergeSnapshot.activeRange.start && index <= mergeSnapshot.activeRange.end)
                  : arraySnapshot?.activeIndices.includes(index) ?? false;
                const compared = quickSnapshot
                  ? index === quickSnapshot.partition.comparedIndex || index === quickSnapshot.partition.pivotIndex
                  : mergeSnapshot
                  ? index === mergeSnapshot.mergeState.leftPointer || index === mergeSnapshot.mergeState.rightPointer
                  : arraySnapshot?.comparedIndices.includes(index) ?? false;
                const swapped = quickSnapshot
                  ? quickSnapshot.recentSwap?.left === index || quickSnapshot.recentSwap?.right === index
                  : !mergeSnapshot && (arraySnapshot?.swappedIndices.includes(index) ?? false);
                const settled = quickSnapshot
                  ? quickSnapshot.finalizedPivotIndices.includes(index)
                  : mergeSnapshot
                  ? mergeSnapshot.completedRanges.some((range) => index >= range.start && index <= range.end)
                  : arraySnapshot?.markedRanges.some((range) => index >= range.start && index <= range.end) ?? false;
                const passIndex = arraySnapshot?.variables.passIndex;
                const minimumIndex = arraySnapshot?.variables.minimumIndex;
                const scanIndex = arraySnapshot?.variables.scanIndex;
                const keyOriginIndex = arraySnapshot?.variables.keyOriginIndex;
                const shiftedIndex = arraySnapshot?.variables.shiftedIndex;
                const insertionIndex = arraySnapshot?.variables.insertionIndex;
                const role = quickSnapshot
                  ? quickSnapshot.partition.pivotIndex === index
                    ? "key"
                    : quickSnapshot.partition.scanIndex === index
                      ? "scan"
                      : quickSnapshot.partition.boundaryIndex === index
                        ? "minimum"
                        : undefined
                  : trace.algorithmId === "selection-sort" && !settled
                  ? passIndex === index
                    ? "pass"
                    : minimumIndex === index
                      ? "minimum"
                      : scanIndex === index
                        ? "scan"
                        : undefined
                  : trace.algorithmId === "insertion-sort"
                    ? insertionIndex === index
                      ? "insertion"
                      : shiftedIndex === index
                        ? "shifted"
                        : keyOriginIndex === index
                          ? "key"
                          : undefined
                    : undefined;
                const quickRegion =
                  quickSnapshot?.activeRange && quickSnapshot.partition.pivotIndex !== null
                    ? quickSnapshot.finalizedPivotIndices.includes(index)
                      ? "finalized pivot"
                      : index === quickSnapshot.partition.pivotIndex
                        ? "pivot"
                        : index === quickSnapshot.partition.scanIndex
                          ? "scan"
                          : quickSnapshot.partition.boundaryIndex !== null && index >= quickSnapshot.activeRange.start && index <= quickSnapshot.partition.boundaryIndex
                            ? "lower"
                            : quickSnapshot.partition.scanIndex !== null && index > (quickSnapshot.partition.boundaryIndex ?? quickSnapshot.activeRange.start - 1) && index < quickSnapshot.partition.scanIndex
                              ? "inspected greater"
                              : index >= quickSnapshot.partition.scanIndex! && index < quickSnapshot.partition.pivotIndex
                                ? "uninspected"
                                : "active"
                    : undefined;
                return (
                  <div className={["grid h-16 w-16 place-items-center rounded-md border text-base font-semibold", active ? "border-[var(--active-item)] bg-[var(--success-muted)]" : "border-[var(--border)] bg-[var(--surface-muted)]", compared ? "ring-2 ring-[var(--compared-item)]" : "", swapped ? "bg-[var(--accent-muted)]" : "", settled ? "border-[var(--success)] border-2" : "", role === "key" ? "outline outline-2 outline-[var(--current-key)]" : "", role === "shifted" ? "outline outline-2 outline-[var(--shifted-item)]" : ""].join(" ")} data-testid={`array-value-${index}`} key={`${index}-${value}`}>
                    <span>{value}</span>
                    <span className="text-[10px] font-medium uppercase theme-muted">{quickRegion ?? cellStateLabel(active, compared, swapped, settled, role)}</span>
                  </div>
                );
              })}
            </div>

            {mergeSnapshot || quickSnapshot ? (
              <section className="mt-5 grid min-w-0 gap-4 lg:grid-cols-[1fr_0.8fr]" aria-label="Recursive sorting state">
                <article className="min-w-0 rounded-md border theme-surface p-3">
                  <h3 className="font-semibold">Recursion tree</h3>
                  <p className="mt-1 text-sm theme-muted">The tree shows every subproblem created. The stack shows only the active unfinished path.</p>
                  <div className="mt-3 overflow-x-auto">
                    <ol className="min-w-max text-sm" data-testid="recursion-tree">
                      {(mergeSnapshot?.treeNodes ?? quickSnapshot?.treeNodes ?? []).map((node) => (
                        <li
                          className={[
                            "my-1 rounded-sm border px-2 py-1",
                            node.frameId === (mergeSnapshot?.activeFrameId ?? quickSnapshot?.activeFrameId) ? "border-[var(--active-item)] bg-[var(--success-muted)]" : "theme-surface",
                          ].join(" ")}
                          key={node.id}
                          style={{ marginLeft: `${Math.max(0, node.depth - 1) * 1.25}rem` }}
                        >
                          <span className="font-semibold">[{node.start}..{node.end}]</span>
                          <span className="ml-2 text-xs uppercase theme-muted">{node.status.replaceAll("-", " ")}</span>
                          {"pivotValue" in node && node.pivotValue !== null ? <span className="ml-2 text-xs">pivot: {node.pivotValue}</span> : null}
                          {"finalPivotIndex" in node && node.finalPivotIndex !== null ? <span className="ml-2 text-xs">final index: {node.finalPivotIndex}</span> : null}
                        </li>
                      ))}
                    </ol>
                  </div>
                </article>

                <article className="min-w-0 rounded-md border theme-surface p-3">
                  <h3 className="font-semibold">Call stack</h3>
                  <ol className="mt-3 grid gap-2 text-sm" data-testid="call-stack">
                    {[...(mergeSnapshot?.frames ?? quickSnapshot?.frames ?? [])].reverse().map((frame) => (
                      <li
                        className={[
                          "rounded-sm border px-2 py-2",
                          frame.id === (mergeSnapshot?.activeFrameId ?? quickSnapshot?.activeFrameId) ? "border-[var(--active-item)] bg-[var(--success-muted)]" : "theme-surface",
                        ].join(" ")}
                        data-testid="stack-frame"
                        key={frame.id}
                      >
                        <strong>{quickSnapshot ? "quickSort" : "mergeSort"}({String(frame.parameters.start)}, {String(frame.parameters.end)})</strong>
                        <div className="text-xs uppercase theme-muted">{frame.status} depth {frame.depth}</div>
                      </li>
                    ))}
                  </ol>
                  {(mergeSnapshot?.frames.length ?? quickSnapshot?.frames.length ?? 0) === 0 ? <p className="mt-3 text-sm theme-muted" data-testid="empty-stack">The call stack is empty.</p> : null}
                </article>
              </section>
            ) : null}

            {quickSnapshot ? (
              <section className="mt-4 min-w-0 rounded-md border theme-surface p-3" aria-label="Partition workspace" data-testid="partition-workspace">
                <h3 className="font-semibold">Partition workspace</h3>
                <p className="mt-1 text-sm theme-muted">The lower partition is {"<="} pivot. The inspected upper region is greater than the pivot, but not sorted.</p>
                <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-sm font-semibold">Pivot</p>
                    <p className="text-sm">Value: {formatVariable(quickSnapshot.partition.pivotValue ?? undefined)}</p>
                    <p className="text-sm">Index: {formatVariable(quickSnapshot.partition.pivotIndex ?? undefined)}</p>
                    <p className="text-sm">Final index: {formatVariable(quickSnapshot.partition.finalPivotIndex ?? undefined)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Pointers</p>
                    <p className="text-sm">Boundary: {formatVariable(quickSnapshot.partition.boundaryIndex ?? undefined)}</p>
                    <p className="text-sm">Scan: {formatVariable(quickSnapshot.partition.scanIndex ?? undefined)}</p>
                    <p className="text-sm">Recent swap: {quickSnapshot.recentSwap ? `${quickSnapshot.recentSwap.left} and ${quickSnapshot.recentSwap.right}${quickSnapshot.recentSwap.self ? " (no movement)" : ""}` : "none"}</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Lower partition</p>
                    <p className="text-sm theme-muted">
                      {quickSnapshot.activeRange && quickSnapshot.partition.boundaryIndex !== null && quickSnapshot.partition.boundaryIndex >= quickSnapshot.activeRange.start
                        ? `${quickSnapshot.activeRange.start} through ${quickSnapshot.partition.boundaryIndex}`
                        : "empty"}
                    </p>
                    <p className="text-sm font-semibold mt-2">Inspected greater values</p>
                    <p className="text-sm theme-muted">
                      {quickSnapshot.partition.scanIndex !== null && quickSnapshot.activeRange
                        ? `${Math.max(quickSnapshot.activeRange.start, (quickSnapshot.partition.boundaryIndex ?? quickSnapshot.activeRange.start - 1) + 1)} through ${quickSnapshot.partition.scanIndex - 1}`
                        : "none"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Uninspected</p>
                    <p className="text-sm theme-muted">
                      {quickSnapshot.partition.scanIndex !== null && quickSnapshot.partition.pivotIndex !== null && quickSnapshot.partition.scanIndex < quickSnapshot.partition.pivotIndex
                        ? `${quickSnapshot.partition.scanIndex} through ${quickSnapshot.partition.pivotIndex - 1}`
                        : "none"}
                    </p>
                    <p className="mt-2 text-sm">Finalized pivots: {quickSnapshot.finalizedPivotIndices.length > 0 ? quickSnapshot.finalizedPivotIndices.join(", ") : "none"}</p>
                  </div>
                </div>
              </section>
            ) : null}

            {mergeSnapshot ? (
              <section className="mt-4 min-w-0 rounded-md border theme-surface p-3" aria-label="Merge workspace" data-testid="merge-workspace">
                <h3 className="font-semibold">Merge workspace</h3>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  <div>
                    <p className="text-sm font-semibold">Left sorted range</p>
                    <p className="text-sm theme-muted">{mergeSnapshot.leftRange ? `${mergeSnapshot.leftRange.start} through ${mergeSnapshot.leftRange.end}` : "none"}</p>
                    <p className="text-sm">Pointer: {formatVariable(mergeSnapshot.mergeState.leftPointer ?? undefined)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Right sorted range</p>
                    <p className="text-sm theme-muted">{mergeSnapshot.rightRange ? `${mergeSnapshot.rightRange.start} through ${mergeSnapshot.rightRange.end}` : "none"}</p>
                    <p className="text-sm">Pointer: {formatVariable(mergeSnapshot.mergeState.rightPointer ?? undefined)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Temporary output</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {mergeSnapshot.auxiliaryValues.map((bufferValue, index) => (
                        <span
                          className={[
                            "grid h-9 w-9 place-items-center rounded-sm border text-sm",
                            index === mergeSnapshot.mergeState.auxiliaryWriteIndex ? "border-[var(--active-item)] bg-[var(--success-muted)]" : "theme-surface",
                          ].join(" ")}
                          key={`buffer-${index}`}
                        >
                          {bufferValue ?? "_"}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2 text-sm">Write position: {formatVariable(mergeSnapshot.mergeState.writePointer ?? undefined)}</p>
                    <p className="text-sm">Selected: {formatVariable(mergeSnapshot.mergeState.selectedValue ?? undefined)}</p>
                    <p className="text-sm">Exhausted side: {mergeSnapshot.mergeState.exhaustedSide ?? "none"}</p>
                  </div>
                </div>
              </section>
            ) : null}

            {trace.algorithmId === "insertion-sort" ? (
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                <span className="rounded-sm border border-[var(--current-key)] px-2 py-1">Saved key: {formatVariable(arraySnapshot?.variables.keyValue)}</span>
                <span className="rounded-sm border border-[var(--border)] px-2 py-1">Insert at: {formatVariable(arraySnapshot?.variables.insertionIndex)}</span>
              </div>
            ) : null}

            {activeGuidedQuestion ? (
              <section className="mt-4 rounded-md border border-[var(--accent)] bg-[var(--accent-muted)] p-3" aria-label="Prediction pause" aria-labelledby="guided-question-heading">
                <h3 className="font-semibold" id="guided-question-heading">Prediction pause</h3>
                <p className="mt-1 text-sm">{activeGuidedQuestion.prompt}</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {activeGuidedQuestion.options.map((option) => (
                    <button className={["rounded-md border px-3 py-2 text-left", selectedGuidedOptionId === option.id ? "border-[var(--primary)] bg-[var(--surface)]" : "border-[var(--border)] bg-[var(--surface-muted)]"].join(" ")} key={option.id} onClick={() => selectGuidedOption(option.id)} type="button">{option.label}</button>
                  ))}
                </div>
                {guidedEvaluation ? <p className="mt-3 text-sm font-medium" role="status">{guidedEvaluation.message}</p> : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="rounded-md theme-primary px-3 py-2 disabled:opacity-45" disabled={!selectedGuidedOptionId} onClick={submitGuidedAnswer} type="button">Submit</button>
                  <button className="rounded-md border theme-token-border px-3 py-2" onClick={skipGuidedQuestion} type="button">Skip</button>
                  <button className="rounded-md border theme-token-border px-3 py-2 disabled:opacity-45" disabled={!submittedGuidedOptionId} onClick={continueAfterGuidedQuestion} type="button">Continue</button>
                </div>
              </section>
            ) : null}

            <div className="mt-5 flex flex-wrap gap-2">
              <button className="rounded-md border theme-token-border px-3 py-2 disabled:opacity-45" disabled={atStart} onClick={previous} type="button">Previous</button>
              <button className="rounded-md border theme-token-border px-3 py-2 disabled:opacity-45" disabled={atEnd} onClick={next} type="button">Next</button>
              <button className="rounded-md theme-primary px-3 py-2 disabled:opacity-45" disabled={atEnd || playback.status === "playing"} onClick={play} type="button">Play</button>
              <button className="rounded-md border theme-token-border px-3 py-2 disabled:opacity-45" disabled={playback.status !== "playing"} onClick={pause} type="button">Pause</button>
              <button className="rounded-md border theme-token-border px-3 py-2" onClick={restart} type="button">Restart</button>
              <label className="flex items-center gap-2 rounded-md border theme-token-border px-3 py-2">Speed
                <select aria-label="Playback speed" className="bg-transparent" onChange={(event) => setSpeed(Number(event.target.value))} value={playback.speed}>{speeds.map((speed) => <option key={speed} value={speed}>{speed}x</option>)}</select>
              </label>
              <label className="flex items-center gap-2 rounded-md border theme-token-border px-3 py-2">
                <input checked={guidedMode} onChange={(event) => setGuidedMode(event.target.checked)} type="checkbox" />
                Guided prediction mode
              </label>
            </div>
            {guidedMode ? (
              <p className="mt-3 text-sm theme-muted" data-testid="guided-progress">
                Guided predictions: {completedCheckpointCount} of {predictionQuestions.length} completed
              </p>
            ) : null}
          </div>

          <aside className="min-w-0 rounded-md border theme-surface p-4" aria-live={playback.status === "playing" ? "off" : "polite"}>
            <h2 className="text-xl font-semibold">Current action</h2>
            <p className="mt-2 text-sm font-semibold theme-muted">{action.actionLabel}</p>
            <h3 className="mt-3 text-lg font-semibold" data-testid="action-title">{action.title}</h3>
            <dl className="mt-3 grid gap-3 text-sm">
              <div><dt className="font-semibold">What happened?</dt><dd data-testid="event-explanation">{action.summary}</dd></div>
              <div><dt className="font-semibold">Why did it happen?</dt><dd>{action.why}</dd></div>
              <div>
                <dt className="font-semibold">Current {algorithmSourceLanguageLabels[sourceMode]} step</dt>
                <dd data-testid="source-highlight">
                  {currentSourceLines.length > 0
                    ? currentSourceLines.map((line) => `${line.lineNumber}. ${line.code}`).join(" ")
                    : activeSource
                      ? `${activeSource.lineNumber}. ${activeSource.code}`
                      : "Trace is ready."}
                </dd>
              </div>
              <div><dt className="font-semibold">Why this matters</dt><dd>{action.whyItMatters}</dd></div>
            </dl>
          </aside>
        </section>

        <section className="grid gap-4 lg:grid-cols-[0.8fr_1fr]">
          <article className="min-w-0 rounded-md border theme-surface p-4">
            <h2 className="text-xl font-semibold">Algorithm state</h2>
            <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div><strong>Phase:</strong> {friendlyPhase(currentSnapshot.phase)}</div>
              <div><strong>{mergeSnapshot || quickSnapshot ? "Function calls" : "Pass"}:</strong> {mergeSnapshot ? mergeSnapshot.counters.functionCalls : quickSnapshot ? quickSnapshot.counters.functionCalls : formatVariable(arraySnapshot?.variables.pass ?? arraySnapshot?.variables.passIndex)}</div>
              <div><strong>{trace.algorithmId === "selection-sort" ? "Scan index" : trace.algorithmId === "insertion-sort" ? "Comparison index" : mergeSnapshot || quickSnapshot ? "Active range" : "Index"}:</strong> {mergeSnapshot ? (mergeSnapshot.activeRange ? `${mergeSnapshot.activeRange.start}-${mergeSnapshot.activeRange.end}` : "none") : quickSnapshot ? (quickSnapshot.activeRange ? `${quickSnapshot.activeRange.start}-${quickSnapshot.activeRange.end}` : "none") : formatVariable(arraySnapshot?.variables.index ?? arraySnapshot?.variables.scanIndex ?? arraySnapshot?.variables.comparisonIndex)}</div>
              {trace.algorithmId === "selection-sort" ? <div><strong>Current minimum:</strong> {formatVariable(arraySnapshot?.variables.minimumIndex)}</div> : null}
              {trace.algorithmId === "insertion-sort" ? <><div><strong>Current key:</strong> {formatVariable(arraySnapshot?.variables.keyValue)}</div><div><strong>Insertion index:</strong> {formatVariable(arraySnapshot?.variables.insertionIndex)}</div></> : null}
              <div><strong>Sorted region:</strong> {quickSnapshot ? (quickSnapshot.finalizedPivotIndices.length > 0 ? `pivots ${quickSnapshot.finalizedPivotIndices.join(", ")}` : "none") : sortedRegion ? `${sortedRegion.start}-${sortedRegion.end}` : "none"}</div>
              <div><strong>Comparisons:</strong> {mergeSnapshot ? mergeSnapshot.counters.mergeComparisons : quickSnapshot ? quickSnapshot.counters.pivotComparisons : arraySnapshot?.operationCounters.comparisons}</div>
              <div><strong>Swaps:</strong> {mergeSnapshot ? 0 : quickSnapshot ? quickSnapshot.counters.swaps : arraySnapshot?.operationCounters.swaps}</div>
              <div><strong>Writes:</strong> {mergeSnapshot ? mergeSnapshot.counters.arrayWrites : quickSnapshot ? quickSnapshot.counters.swaps * 2 : arraySnapshot?.operationCounters.writes}</div>
              {mergeSnapshot ? <><div><strong>Temporary writes:</strong> {mergeSnapshot.counters.temporaryWrites}</div><div><strong>Completed merges:</strong> {mergeSnapshot.counters.completedMerges}</div><div><strong>Maximum depth:</strong> {mergeSnapshot.counters.maximumRecursionDepth}</div></> : null}
              {quickSnapshot ? <><div><strong>Partitions:</strong> {quickSnapshot.counters.partitions}</div><div><strong>Pivot placements:</strong> {quickSnapshot.counters.pivotPlacements}</div><div><strong>Maximum depth:</strong> {quickSnapshot.counters.maximumRecursionDepth}</div></> : null}
              <div><strong>Trace step:</strong> {playback.currentStep}</div>
            </div>
            <p className="mt-3 text-sm theme-muted">Trace steps include every educational state change. They are not the same as comparison count.</p>
          </article>

          <SourceViewer
            blocks={sourceBlocks}
            mappings={semanticSourceMap}
            mode={sourceMode}
            onModeChange={setSourceMode}
            semanticStepId={semanticStepId}
          />
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <article className="min-w-0 rounded-md border theme-surface p-4">
            <h2 className="font-semibold">The big idea</h2>
            <p className="mt-2 text-sm theme-muted">{lesson.intuition.body[0]}</p>
          </article>
          <article className="rounded-md border theme-surface p-4">
            <h2 className="font-semibold">How each pass works</h2>
            <p className="mt-2 text-sm theme-muted">{lesson.mechanics.body[0]}</p>
          </article>
          <article className="rounded-md border theme-surface p-4">
            <h2 className="font-semibold">{trace.algorithmId === "bubble-sort" ? "Why the algorithm stops" : "Why it works"}</h2>
            <p className="mt-2 text-sm theme-muted">{lesson.mechanics.body.at(-1)}</p>
          </article>
        </section>

        <section className="grid gap-4 lg:grid-cols-[1fr_0.8fr]" id="complexity">
          <article className="rounded-md border theme-surface p-4">
            <h2 className="text-xl font-semibold">Complexity</h2>
            <p className="mt-2 text-sm theme-muted">
              {trace.algorithmId === "quick-sort"
                ? "Quick Sort partitions each active range in linear time. Balanced pivots create about log2(n) recursive levels, but this lesson's last-element pivot can create one empty side and one n - 1 side on already sorted, reverse-sorted, or all-equal input."
                : trace.algorithmId === "merge-sort"
                  ? "Merge Sort performs O(n) merge work per level and creates about log2(n) levels because it always splits ranges near the midpoint."
                  : trace.algorithmId === "selection-sort"
                ? "Selection Sort scans each remaining unsorted region: (n - 1) + (n - 2) + ... + 1, which is n(n - 1) / 2 comparisons. It cannot know the remaining region is sorted without scanning it."
                : trace.algorithmId === "insertion-sort"
                  ? "Insertion Sort is adaptive: sorted or nearly sorted input performs few shifts, while reverse order makes every key cross the sorted prefix for about n(n - 1) / 2 comparisons and shifts."
                  : "Bubble Sort compares adjacent values across shrinking unsorted regions: (n - 1) + (n - 2) + ... + 1, which is n(n - 1) / 2 comparisons in the worst case."}
            </p>
            <p className="mt-2 text-sm theme-muted">
              10 values require 45 comparisons for a full triangular scan, 20 require 190, 100 require 4,950, and 1,000 require 499,500. Insertion Sort avoids that full cost when values are already close to their final positions.
            </p>
            <ul className="mt-3 grid gap-1 text-sm">
              <li>Best: {lesson.complexity.best.class}{metadata.adaptive ? " with early exit" : ""}</li>
              <li>Average: {lesson.complexity.average.class}</li>
              <li>Worst: {lesson.complexity.worst.class}</li>
              <li>Space: {lesson.complexity.space.class}</li>
            </ul>
          </article>
          <article className="min-w-0 rounded-md border theme-surface p-4" data-testid="run-metrics">
            <h2 className="text-xl font-semibold">Your current run</h2>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <dt>Array length</dt><dd>{metrics.inputSize}</dd>
              <dt>{trace.algorithmId === "selection-sort" ? "Expected comparisons" : "Maximum comparisons"}</dt><dd>{metrics.maximumComparisons}</dd>
              <dt>Actual comparisons</dt><dd>{metrics.actualComparisons}</dd>
              <dt>Swaps</dt><dd>{metrics.swaps}</dd>
              {trace.algorithmId === "insertion-sort" ? <><dt>Shifts</dt><dd>{metrics.shifts}</dd><dt>Key placements</dt><dd>{metrics.keyPlacements}</dd></> : null}
              {trace.algorithmId === "merge-sort" ? <><dt>Function calls</dt><dd>{metrics.functionCalls}</dd><dt>Range splits</dt><dd>{metrics.rangeSplits}</dd><dt>Temporary writes</dt><dd>{metrics.temporaryWrites}</dd><dt>Completed merges</dt><dd>{metrics.completedMerges}</dd><dt>Maximum recursion depth</dt><dd>{metrics.maximumRecursionDepth}</dd></> : null}
              {trace.algorithmId === "quick-sort" ? <><dt>Function calls</dt><dd>{metrics.functionCalls}</dd><dt>Partitions</dt><dd>{metrics.partitions}</dd><dt>Pivot selections</dt><dd>{metrics.pivotSelections}</dd><dt>Pivot placements</dt><dd>{metrics.pivotPlacements}</dd><dt>Finalized pivots</dt><dd>{metrics.finalizedPivots}</dd><dt>Maximum recursion depth</dt><dd>{metrics.maximumRecursionDepth}</dd></> : null}
              <dt>Writes</dt><dd>{metrics.writes}</dd>
              <dt>Completed passes</dt><dd>{metrics.passes}</dd>
              {metrics.earlyExit !== undefined ? <><dt>Early exit</dt><dd>{metrics.earlyExit ? "Yes" : "No"}</dd></> : null}
              <dt>Trace steps</dt><dd>{metrics.traceSteps}</dd>
            </dl>
          </article>
        </section>

        <section className="grid gap-4 lg:grid-cols-[0.85fr_1fr]">
          <article className="rounded-md border theme-surface p-4">
            <h2 className="text-xl font-semibold">Common mistakes</h2>
            <ul className="mt-3 grid gap-2 text-sm">
              {lesson.commonMistakes.map((mistake) => <li key={mistake.id}><strong>{mistake.title}:</strong> {mistake.correction}</li>)}
            </ul>
          </article>
          <article className="rounded-md border theme-surface p-4">
            <h2 className="text-xl font-semibold">Check your reasoning</h2>
            <p className="mt-2 text-sm theme-muted">
              Guided predictions are embedded in playback, so questions appear at the moment the visual state makes them meaningful.
            </p>
          </article>
        </section>

        <LearningProgressionLinks currentId={lesson.algorithmId} />
      </section>
    </main>
    </LearningShell>
  );
}
