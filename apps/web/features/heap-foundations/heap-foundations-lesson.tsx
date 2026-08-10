"use client";

import {
  algorithmSourceLanguageLabels,
  algorithmSourceLanguages,
  createBuildHeapTrace,
  createHeapOperationTrace,
  defaultHeapInput,
  generateHeapPredictionQuestions,
  getHeapIndexRelationships,
  heapPresets,
  heapSemanticSourceMap,
  heapSnapshotReducer,
  heapSourceBlocks,
  parseHeapValues,
  presentHeapAction,
  resolveSemanticSourceLines,
  validateHeapState,
  type AlgorithmSourceLanguage,
  type HeapExecutionTrace,
  type HeapInput,
  type HeapKind,
  type HeapSnapshot,
} from "@alp/algorithms";
import { initialPlaybackState, produceSnapshots, transitionPlayback, type AlgorithmEvent, type PlaybackState } from "@alp/algorithm-engine";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LearningProgressionLinks, LearningShell } from "../learning/learning-shell";

function inputToText(input: HeapInput): string {
  return input.values.join(", ");
}

function createSession(trace: HeapExecutionTrace) {
  const snapshots = produceSnapshots(trace.initialSnapshot, trace.events as readonly AlgorithmEvent[], heapSnapshotReducer);
  const playback = transitionPlayback(initialPlaybackState, { type: "LOAD_TRACE", totalSteps: trace.events.length });
  return { trace, snapshots, playback };
}

function currentFrame(trace: HeapExecutionTrace, snapshots: readonly HeapSnapshot[], playback: PlaybackState) {
  return {
    snapshot: snapshots[playback.currentStep] ?? trace.finalSnapshot,
    event: playback.currentStep === 0 ? null : (trace.events[playback.currentStep - 1] as AlgorithmEvent | undefined) ?? null,
  };
}

function roleFor(index: number, snapshot: HeapSnapshot, selectedIndex: number): string {
  if (index >= snapshot.heapSize) return "Outside heap";
  if (index === selectedIndex) return "Selected node";
  if (index === 0) return "Root";
  if (index === snapshot.activeIndex) return "Active node";
  if (index === snapshot.parentIndex) return "Parent";
  if (index === snapshot.leftChildIndex) return "Left child";
  if (index === snapshot.rightChildIndex) return "Right child";
  if (index === snapshot.selectedChildIndex) return "Selected child";
  if (index === snapshot.insertedIndex) return "Inserted value";
  if (snapshot.recentlySwappedIndices.includes(index)) return "Recent swap";
  return "Heap node";
}

function HeapArrayView({ snapshot, selectedIndex, onSelect }: { snapshot: HeapSnapshot; selectedIndex: number; onSelect: (index: number) => void }) {
  return (
    <article className="min-w-0 rounded-md border theme-surface p-4">
      <h2 className="text-xl font-semibold">Array representation</h2>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {snapshot.values.map((value, index) => {
          const role = roleFor(index, snapshot, selectedIndex);
          return (
            <button
              aria-pressed={selectedIndex === index}
              className={[
                "rounded-md border p-2 text-left text-sm theme-token-border",
                selectedIndex === index ? "bg-[var(--accent-muted)] outline outline-2 outline-[var(--accent)]" : "theme-surface",
              ].join(" ")}
              key={`array-${index}`}
              onClick={() => onSelect(index)}
              type="button"
            >
              <span className="block text-xs theme-muted">Index {index}</span>
              <span className="block text-lg font-semibold">{value}</span>
              <span className="block text-xs">{role}</span>
            </button>
          );
        })}
      </div>
    </article>
  );
}

function HeapTreeView({ snapshot, selectedIndex, onSelect }: { snapshot: HeapSnapshot; selectedIndex: number; onSelect: (index: number) => void }) {
  const levels: number[][] = [];
  for (let index = 0; index < snapshot.values.length; index += 1) {
    const level = Math.floor(Math.log2(index + 1));
    levels[level] = [...(levels[level] ?? []), index];
  }
  return (
    <article className="min-w-0 overflow-x-auto rounded-md border theme-surface p-4">
      <h2 className="text-xl font-semibold">Complete binary tree</h2>
      <div className="mt-4 grid min-w-[18rem] gap-3" data-testid="heap-tree">
        {levels.map((level, levelIndex) => (
          <div className="flex justify-center gap-3" key={`level-${levelIndex}`}>
            {level.map((index) => {
              const role = roleFor(index, snapshot, selectedIndex);
              return (
                <button
                  aria-label={`Tree node index ${index}, value ${snapshot.values[index]}, ${role}`}
                  aria-pressed={selectedIndex === index}
                  className={[
                    "grid h-16 w-16 place-items-center rounded-md border text-sm theme-token-border",
                    selectedIndex === index ? "bg-[var(--accent-muted)] outline outline-2 outline-[var(--accent)]" : "theme-surface",
                    snapshot.recentlySwappedIndices.includes(index) ? "border-[var(--active-item)]" : "",
                  ].join(" ")}
                  onClick={() => onSelect(index)}
                  type="button"
                  key={`node-${index}`}
                >
                  <span className="font-semibold">{snapshot.values[index]}</span>
                  <span className="text-[0.7rem]">i {index}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm theme-muted">This tree is derived from array indexes. It is not a recursion tree.</p>
    </article>
  );
}

function IndexExplorer({ snapshot, selectedIndex }: { snapshot: HeapSnapshot; selectedIndex: number }) {
  const value = snapshot.values[selectedIndex];
  const relationships = getHeapIndexRelationships(selectedIndex, snapshot.heapSize);
  return (
    <article className="rounded-md border theme-surface p-4" data-testid="index-explorer">
      <h2 className="text-xl font-semibold">Index relationship explorer</h2>
      <p className="mt-2 text-sm">Selected index: <strong>{selectedIndex}</strong>{value !== undefined ? `, value ${value}` : ""}</p>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
        <div className="rounded-sm border theme-token-border p-3">
          <dt className="font-semibold">Parent</dt>
          <dd>{relationships.parentFormula}</dd>
          <dd>{relationships.parentIndex === null ? "No parent exists." : `Index ${relationships.parentIndex}`}</dd>
        </div>
        <div className="rounded-sm border theme-token-border p-3">
          <dt className="font-semibold">Left child</dt>
          <dd>{relationships.leftFormula}</dd>
          <dd>{relationships.leftChildIndex === null ? "No left child exists." : `Index ${relationships.leftChildIndex}`}</dd>
        </div>
        <div className="rounded-sm border theme-token-border p-3">
          <dt className="font-semibold">Right child</dt>
          <dd>{relationships.rightFormula}</dd>
          <dd>{relationships.rightChildIndex === null ? "No right child exists." : `Index ${relationships.rightChildIndex}`}</dd>
        </div>
      </dl>
    </article>
  );
}

function SourceViewer({ event }: { event: AlgorithmEvent | null }) {
  const [language, setLanguage] = useState<AlgorithmSourceLanguage>("pseudocode");
  const block = heapSourceBlocks.find((candidate) => candidate.language === language) ?? heapSourceBlocks[0];
  const activeLines = block ? resolveSemanticSourceLines(event?.source?.semanticStepId, block.id, heapSourceBlocks, heapSemanticSourceMap) : [];
  const activeIds = new Set(activeLines.map((line) => line.id));
  if (!block) return null;
  return (
    <article className="min-w-0 rounded-md border theme-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Source</h2>
        <div className="flex max-w-full overflow-x-auto rounded-md border theme-token-border p-1" role="tablist" aria-label="Heap source language">
          {algorithmSourceLanguages.map((sourceLanguage) => (
            <button
              aria-selected={language === sourceLanguage}
              className={["rounded-sm px-3 py-2 text-sm", language === sourceLanguage ? "theme-primary" : "theme-surface"].join(" ")}
              key={sourceLanguage}
              onClick={() => setLanguage(sourceLanguage)}
              role="tab"
              type="button"
            >
              {algorithmSourceLanguageLabels[sourceLanguage]}
            </button>
          ))}
        </div>
      </div>
      <ol className="mt-3 max-w-full overflow-x-auto text-sm">
        {block.lines.map((line) => (
          <li
            aria-current={activeIds.has(line.id) ? "step" : undefined}
            className={["grid min-w-[28rem] grid-cols-[2rem_1fr] gap-2 rounded-sm px-2 py-1.5", activeIds.has(line.id) ? "bg-[var(--accent-muted)] font-semibold" : "bg-[var(--code-background)]"].join(" ")}
            key={line.id}
          >
            <span className="theme-muted">{line.lineNumber}</span>
            <code className="whitespace-pre" style={{ paddingLeft: `${line.indentation * 1.25}rem` }}>{line.code}</code>
          </li>
        ))}
      </ol>
    </article>
  );
}

function QuestionCard({ question }: { question: ReturnType<typeof generateHeapPredictionQuestions>[number] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  return (
    <article className="rounded-md border theme-surface p-4">
      <h3 className="font-semibold">Prediction</h3>
      <p className="mt-2 text-sm">{question.prompt}</p>
      <div className="mt-3 grid gap-2">
        {question.options.map((option) => (
          <button
            aria-pressed={selected === option.id}
            className={["rounded-md border px-3 py-2 text-left text-sm theme-token-border", selected === option.id ? "bg-[var(--accent-muted)]" : ""].join(" ")}
            key={option.id}
            onClick={() => {
              setSelected(option.id);
              setSubmitted(false);
            }}
            type="button"
          >
            {option.label}
          </button>
        ))}
      </div>
      <button className="mt-3 rounded-md theme-primary px-3 py-2 text-sm disabled:opacity-45" disabled={!selected} onClick={() => setSubmitted(true)} type="button">Submit answer</button>
      {submitted ? (
        <p className="mt-3 text-sm font-medium" role="status">
          {selected === question.correctOptionId ? "Correct. " : "Not quite. "}{question.explanation}
        </p>
      ) : null}
    </article>
  );
}

export function HeapFoundationsLesson() {
  const [kind, setKind] = useState<HeapKind>("max");
  const [inputText, setInputText] = useState(inputToText(defaultHeapInput));
  const [insertValue, setInsertValue] = useState("12");
  const [message, setMessage] = useState<string | null>(null);
  const [session, setSession] = useState(() => createSession(createBuildHeapTrace(defaultHeapInput)));
  const [selectedIndex, setSelectedIndex] = useState(0);
  const { trace, snapshots, playback } = session;
  const { snapshot, event } = currentFrame(trace, snapshots, playback);
  const action = presentHeapAction(event, snapshot);
  const validation = validateHeapState({ values: snapshot.values, kind: snapshot.kind }, snapshot.heapSize);
  const questions = useMemo(() => generateHeapPredictionQuestions(trace), [trace]);

  useEffect(() => {
    if (selectedIndex >= snapshot.heapSize) setSelectedIndex(0);
  }, [selectedIndex, snapshot.heapSize]);

  function parsedInput(): HeapInput | null {
    const parsed = parseHeapValues(inputText, kind);
    if (!parsed.ok) {
      setMessage(parsed.message);
      return null;
    }
    return parsed.input;
  }

  function loadTrace(nextTrace: HeapExecutionTrace) {
    setSession(createSession(nextTrace));
    setMessage(null);
    setSelectedIndex(0);
  }

  function buildHeap() {
    const input = parsedInput();
    if (!input) return;
    loadTrace(createBuildHeapTrace(input));
  }

  function runInsert() {
    const value = Number(insertValue);
    if (!Number.isFinite(value)) {
      setMessage("Insert value must be finite.");
      return;
    }
    try {
      loadTrace(createHeapOperationTrace({ values: snapshot.values.slice(0, snapshot.heapSize), kind: snapshot.kind, operation: "insert", value }));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Build a valid heap first.");
    }
  }

  function runOperation(operation: "peek" | "remove-root") {
    try {
      loadTrace(createHeapOperationTrace({ values: snapshot.values.slice(0, snapshot.heapSize), kind: snapshot.kind, operation }));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Build a valid heap first.");
    }
  }

  function setPlayback(playback: PlaybackState) {
    setSession((current) => ({ ...current, playback }));
  }

  return (
    <LearningShell currentId="heap-foundations" title="Heap Foundations">
      <main className="min-h-screen overflow-x-hidden px-3 py-4 sm:px-6 lg:px-8">
        <section className="mx-auto flex max-w-6xl flex-col gap-5">
          <header className="border-b border-[var(--border)] pb-4">
            <Link className="text-sm font-medium theme-muted" href="/learn/sorting/compare">Sorting Comparison Laboratory</Link>
            <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Heap Foundations</h1>
            <p className="mt-2 max-w-3xl theme-muted">Understand how complete binary trees support efficient priority-based insertion and removal.</p>
          </header>

          <section className="rounded-md border theme-surface p-4">
            <h2 className="text-xl font-semibold">Try a heap</h2>
            <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto] lg:items-end">
              <label className="grid gap-1">
                <span className="text-sm font-semibold">Custom values</span>
                <input className="rounded-md border theme-token-border bg-[var(--surface)] px-3 py-2" value={inputText} onChange={(event) => setInputText(event.target.value)} />
              </label>
              <label className="grid gap-1">
                <span className="text-sm font-semibold">Heap kind</span>
                <select
                  className="rounded-md border theme-token-border bg-[var(--surface)] px-3 py-2"
                  value={kind}
                  onChange={(event) => {
                    const nextKind = event.target.value as HeapKind;
                    setKind(nextKind);
                    const parsed = parseHeapValues(inputText, nextKind);
                    if (parsed.ok) loadTrace(createBuildHeapTrace(parsed.input));
                  }}
                >
                  <option value="max">Max Heap</option>
                  <option value="min">Min Heap</option>
                </select>
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="rounded-md theme-primary px-3 py-2" onClick={buildHeap} type="button">Build heap</button>
              <label className="flex items-center gap-2 rounded-md border theme-token-border px-3 py-2">
                Insert value
                <input className="w-20 bg-transparent" value={insertValue} onChange={(event) => setInsertValue(event.target.value)} />
              </label>
              <button className="rounded-md border theme-token-border px-3 py-2" onClick={runInsert} type="button">Insert</button>
              <button className="rounded-md border theme-token-border px-3 py-2" onClick={() => runOperation("peek")} type="button">Peek</button>
              <button className="rounded-md border theme-token-border px-3 py-2" onClick={() => runOperation("remove-root")} type="button">Remove root</button>
              <button className="rounded-md border theme-token-border px-3 py-2" onClick={() => {
                setKind(defaultHeapInput.kind);
                setInputText(inputToText(defaultHeapInput));
                loadTrace(createBuildHeapTrace(defaultHeapInput));
              }} type="button">Reset</button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2" aria-label="Heap presets">
              {heapPresets.map((preset) => (
                <button className="rounded-md border theme-token-border px-3 py-2 text-sm" key={preset.id} onClick={() => {
                  setKind(preset.input.kind);
                  setInputText(inputToText(preset.input));
                  setMessage(preset.explanation);
                }} type="button">{preset.label}</button>
              ))}
            </div>
            <p className="mt-3 text-sm" role={message ? "alert" : "status"} aria-live="polite">{message ?? "Build heap transforms raw values. Insert, peek, and remove root require the current heap to be valid."}</p>
          </section>

          <section className="grid min-w-0 gap-4 lg:grid-cols-2">
            <HeapTreeView snapshot={snapshot} selectedIndex={selectedIndex} onSelect={setSelectedIndex} />
            <HeapArrayView snapshot={snapshot} selectedIndex={selectedIndex} onSelect={setSelectedIndex} />
          </section>

          <IndexExplorer snapshot={snapshot} selectedIndex={selectedIndex} />

          <section className="grid gap-4 lg:grid-cols-[1fr_0.8fr]">
            <article className="rounded-md border theme-surface p-4" aria-live="polite">
              <h2 className="text-xl font-semibold">Current action</h2>
              <p className="mt-2 text-sm font-semibold theme-muted">{action.actionLabel}</p>
              <h3 className="mt-2 text-lg font-semibold" data-testid="heap-action-title">{action.title}</h3>
              <p className="mt-2 text-sm">{action.summary}</p>
              <p className="mt-2 text-sm theme-muted">{action.why}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="rounded-md border theme-token-border px-3 py-2 disabled:opacity-45" disabled={playback.currentStep === 0} onClick={() => setPlayback(transitionPlayback(playback, { type: "PREVIOUS" }))} type="button">Previous</button>
                <button className="rounded-md border theme-token-border px-3 py-2 disabled:opacity-45" disabled={playback.currentStep >= playback.totalSteps} onClick={() => setPlayback(transitionPlayback(playback, { type: "NEXT" }))} type="button">Next</button>
                <button className="rounded-md border theme-token-border px-3 py-2" onClick={() => setPlayback(transitionPlayback(playback, { type: "RESTART" }))} type="button">Restart</button>
              </div>
            </article>
            <article className="rounded-md border theme-surface p-4" data-testid="heap-metrics">
              <h2 className="text-xl font-semibold">Operation state</h2>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <dt>Heap kind</dt><dd>{snapshot.kind}</dd>
                <dt>Heap size</dt><dd>{snapshot.heapSize}</dd>
                <dt>Valid heap</dt><dd>{validation.valid ? "Yes" : "No"}</dd>
                <dt>Comparisons</dt><dd>{snapshot.counters.comparisons}</dd>
                <dt>Swaps</dt><dd>{snapshot.counters.swaps}</dd>
                <dt>Array writes</dt><dd>{snapshot.counters.arrayWrites}</dd>
                <dt>Sift-up levels</dt><dd>{snapshot.counters.siftUpLevels}</dd>
                <dt>Sift-down levels</dt><dd>{snapshot.counters.siftDownLevels}</dd>
                <dt>Nodes heapified</dt><dd>{snapshot.counters.nodesHeapified}</dd>
                <dt>Trace step</dt><dd>{playback.currentStep} of {playback.totalSteps}</dd>
              </dl>
              {snapshot.removedValue !== null ? <p className="mt-3 text-sm font-semibold">Removed value: {snapshot.removedValue}</p> : null}
              {snapshot.peekedValue !== null ? <p className="mt-3 text-sm font-semibold">Peek result: {snapshot.peekedValue}</p> : null}
            </article>
          </section>

          <section className="grid gap-4 lg:grid-cols-[0.8fr_1fr]">
            <article className="rounded-md border theme-surface p-4">
              <h2 className="text-xl font-semibold">Heap as a Priority Queue</h2>
              <p className="mt-2 text-sm theme-muted">A priority queue removes items by priority rather than insertion order. Peek is O(1), insert and remove root are O(log n), build heap is O(n), and arbitrary search is O(n).</p>
              <h3 className="mt-4 font-semibold">Heap is not sorted</h3>
              <p className="mt-2 text-sm theme-muted">Heap order is local between each parent and child. Sibling order and full array order are not guaranteed.</p>
              <h3 className="mt-4 font-semibold">Heap Sort preview</h3>
              <p className="mt-2 text-sm theme-muted">Heap Sort will build a max-heap, move the root maximum to the final heap position, shrink the heap, sift down, and repeat.</p>
            </article>
            <SourceViewer event={event} />
          </section>

          <section className="grid gap-4 lg:grid-cols-3">
            {questions.map((question) => <QuestionCard question={question} key={question.id} />)}
          </section>

          <LearningProgressionLinks currentId="heap-foundations" />
        </section>
      </main>
    </LearningShell>
  );
}
