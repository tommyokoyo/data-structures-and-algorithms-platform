"use client";

import {
  callStackSnapshotReducer,
  initialPlaybackState,
  produceSnapshots,
  transitionPlayback,
  type CallStackEvent,
  type CallStackSnapshot,
  type PlaybackState,
} from "@alp/algorithm-engine";
import {
  algorithmSourceLanguageDescriptions,
  algorithmSourceLanguageLabels,
  algorithmSourceLanguages,
  createFactorialExecutionTrace,
  evaluatePredictionAnswer,
  factorialSemanticSourceMap,
  factorialSourceBlocks,
  generateFactorialPredictionQuestions,
  resolveSemanticSourceLines,
  validateFactorialInput,
  type AlgorithmSourceBlock,
  type AlgorithmSourceLanguage,
  type FactorialInput,
  type PredictionQuestion,
  type SemanticSourceReference,
} from "@alp/algorithms";
import { useEffect, useMemo, useState } from "react";
import { LearningProgressionLinks, LearningShell } from "../learning/learning-shell";

const speeds = [0.5, 1, 2, 4] as const;

function createSession(input: FactorialInput) {
  const trace = createFactorialExecutionTrace(input);
  const snapshots = produceSnapshots(trace.initialSnapshot, trace.events, callStackSnapshotReducer);
  const playback = transitionPlayback(initialPlaybackState, {
    type: "LOAD_TRACE",
    totalSteps: trace.events.length,
  });
  return {
    trace,
    snapshots,
    predictionQuestions: generateFactorialPredictionQuestions(trace),
    playback,
  };
}

function deriveFrame(
  trace: ReturnType<typeof createFactorialExecutionTrace>,
  snapshots: readonly CallStackSnapshot[],
  playback: PlaybackState,
) {
  return {
    currentSnapshot: snapshots[playback.currentStep] ?? trace.finalSnapshot,
    currentEvent: playback.currentStep === 0 ? null : trace.events[playback.currentStep - 1] ?? null,
  };
}

function formatPlaybackStatus(status: PlaybackState["status"]): string {
  switch (status) {
    case "idle":
    case "ready":
      return "Ready";
    case "playing":
      return "Playing";
    case "paused":
      return "Paused";
    case "completed":
      return "Complete";
  }
}

function frameStatusLabel(status: string): string {
  switch (status) {
    case "active":
      return "Active frame";
    case "waiting":
      return "Waiting";
    case "returning":
      return "Returning";
    case "completed":
      return "Completed";
    default:
      return status;
  }
}

function phaseLabel(event: CallStackEvent | null, snapshot: CallStackSnapshot): string {
  if (!event) return "Ready";
  if (event.type === "RETURN_VALUE" || event.type === "RESUME_FRAME" || event.type === "POP_STACK_FRAME") {
    return "Return phase";
  }
  if (snapshot.phase === "checking-base-case") return "Base-case check";
  return "Call phase";
}

function actionFor(event: CallStackEvent | null, snapshot: CallStackSnapshot, input: number) {
  if (!event) {
    return {
      label: "Trace ready",
      title: `Calling factorial(${input})`,
      summary: "Press Next to create the first stack frame.",
      why: "A recursive trace starts with one ordinary function call.",
    };
  }
  const explanation = event.education?.explanation ?? "The recursion trace advanced.";
  const reason = event.education?.reason ?? "This step keeps track of call-stack state.";
  switch (event.type) {
    case "CALL_FUNCTION":
      return { label: "Starting a function call", title: `Calling factorial(${event.frame.parameters.n})`, summary: explanation, why: reason };
    case "PUSH_STACK_FRAME":
      return { label: "Creating a stack frame", title: "A new frame is created", summary: explanation, why: reason };
    case "CHECK_CONDITION":
      return {
        label: event.condition === "n <= 1" ? "Checking the stopping condition" : "Solving a smaller problem",
        title: event.result && event.condition === "n <= 1" ? "The recursion can stop descending" : "Checking what happens next",
        summary: explanation,
        why: reason,
      };
    case "RETURN_VALUE":
      return { label: "Using the returned value", title: `Returning ${event.value}`, summary: explanation, why: reason };
    case "RESUME_FRAME":
      return { label: "Returning to the previous call", title: "A waiting caller resumes", summary: explanation, why: reason };
    case "POP_STACK_FRAME":
      return { label: "Removing a finished frame", title: "The stack gets smaller", summary: explanation, why: reason };
    case "EXECUTION_COMPLETED":
      return { label: "All calls have returned", title: `factorial(${input}) = ${event.result}`, summary: explanation, why: reason };
  }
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
  const activeLines = block ? resolveSemanticSourceLines(semanticStepId, block.id, blocks, mappings) : [];
  const activeLineIds = new Set(activeLines.map((line) => line.id));
  if (!block) return null;
  return (
    <article className="rounded-md border theme-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Source code</h2>
          <p className="mt-1 text-sm theme-muted">Every language uses the same base case and recursive case.</p>
        </div>
        <div className="max-w-full overflow-x-auto">
          <div className="flex min-w-max rounded-md border theme-token-border p-1" role="tablist" aria-label="Source view">
            {algorithmSourceLanguages.map((sourceMode) => (
              <button
                aria-selected={mode === sourceMode}
                className={["rounded-sm px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-offset-2", mode === sourceMode ? "theme-primary" : "theme-surface"].join(" ")}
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
              className={["grid min-w-[30rem] grid-cols-[2rem_1.5rem_1fr] gap-2 rounded-sm px-2 py-1.5", active ? "bg-[var(--accent-muted)] font-semibold outline outline-1 outline-[var(--accent)]" : "bg-[var(--code-background)]"].join(" ")}
              data-testid={active ? "active-source-line" : undefined}
              key={line.id}
            >
              <span className="theme-muted">{line.lineNumber}</span>
              <span aria-hidden="true">{active ? ">" : ""}</span>
              <code className="whitespace-pre" style={{ paddingLeft: `${line.indentation * 1.25}rem` }}>{line.code}</code>
            </li>
          );
        })}
      </ol>
    </article>
  );
}

export function RecursionLesson() {
  const [inputText, setInputText] = useState("4");
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [session, setSession] = useState(() => createSession({ n: 4 }));
  const [playback, setPlayback] = useState(session.playback);
  const [sourceMode, setSourceMode] = useState<AlgorithmSourceLanguage>("pseudocode");
  const [guidedMode, setGuidedMode] = useState(false);
  const [activeGuidedQuestion, setActiveGuidedQuestion] = useState<PredictionQuestion | null>(null);
  const [selectedGuidedOptionId, setSelectedGuidedOptionId] = useState<string | null>(null);
  const [submittedGuidedOptionId, setSubmittedGuidedOptionId] = useState<string | null>(null);
  const [answeredGuidedQuestionIds, setAnsweredGuidedQuestionIds] = useState<readonly string[]>([]);
  const frame = useMemo(() => deriveFrame(session.trace, session.snapshots, playback), [playback, session]);
  const currentSnapshot = frame.currentSnapshot;
  const currentEvent = frame.currentEvent;
  const action = actionFor(currentEvent, currentSnapshot, session.trace.input.n);
  const atStart = playback.currentStep === 0;
  const atEnd = playback.currentStep >= playback.totalSteps;
  const guidedEvaluation = activeGuidedQuestion && submittedGuidedOptionId
    ? evaluatePredictionAnswer(activeGuidedQuestion, submittedGuidedOptionId)
    : null;

  useEffect(() => {
    if (playback.status !== "playing") return;
    const interval = window.setInterval(() => {
      setPlayback((state) => {
        if (state.currentStep >= state.totalSteps) return transitionPlayback(state, { type: "PAUSE" });
        return transitionPlayback(state, { type: "NEXT" });
      });
    }, 900 / playback.speed);
    return () => window.clearInterval(interval);
  }, [playback.status, playback.speed]);

  const clearPrediction = () => {
    setActiveGuidedQuestion(null);
    setSelectedGuidedOptionId(null);
    setSubmittedGuidedOptionId(null);
  };

  const advance = () => {
    if (guidedMode && !activeGuidedQuestion) {
      const question = session.predictionQuestions.find(
        (candidate) => candidate.triggerSequence === playback.currentStep && !answeredGuidedQuestionIds.includes(candidate.id),
      );
      if (question) {
        setActiveGuidedQuestion(question);
        setPlayback((state) => transitionPlayback(state, { type: "PAUSE" }));
        return;
      }
    }
    setPlayback((state) => transitionPlayback(state, { type: "NEXT" }));
  };

  const regenerate = () => {
    const nextInput = { n: Number(inputText) };
    const issues = validateFactorialInput(nextInput);
    if (issues.length > 0) {
      setValidationMessage(issues[0] ?? "Invalid input.");
      return;
    }
    const nextSession = createSession(nextInput);
    setSession(nextSession);
    setPlayback(nextSession.playback);
    setValidationMessage(null);
    setGuidedMode(false);
    setAnsweredGuidedQuestionIds([]);
    clearPrediction();
  };

  return (
    <LearningShell currentId="recursion" title="Recursion Foundations">
      <main className="min-h-screen px-3 py-4 sm:px-6 lg:px-8">
        <section className="mx-auto flex max-w-6xl flex-col gap-5">
          <header className="border-b border-[var(--border)] pb-4">
            <p className="text-sm font-medium theme-muted">Fundamentals</p>
            <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Recursion Foundations</h1>
            <p className="mt-2 max-w-3xl theme-muted">
              Understand how a function solves a problem by calling itself with a smaller input.
            </p>
          </header>

          <section className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
            <article className="rounded-md border theme-surface p-4">
              <h2 className="text-xl font-semibold">What recursion solves</h2>
              <p className="mt-2 text-sm theme-muted">
                A recursive function recognizes a simple case, reduces a larger problem into a smaller version,
                calls itself with that smaller problem, and uses the returned result to finish the current call.
              </p>
              <p className="mt-2 text-sm theme-muted">
                The function is not magically restarting. Each call creates a separate stack frame with its own
                parameters, local variables, return location, and unfinished work.
              </p>
            </article>
            <article className="rounded-md border theme-surface p-4">
              <h2 className="text-xl font-semibold">Every correct recursive function needs</h2>
              <ol className="mt-3 grid gap-2 text-sm">
                <li><strong>Base case:</strong> a simple input that returns immediately.</li>
                <li><strong>Recursive case:</strong> a larger input expressed as a smaller same-shaped problem.</li>
                <li><strong>Progress:</strong> every recursive call moves toward the base case.</li>
              </ol>
            </article>
          </section>

          <section className="rounded-md border theme-surface p-4" aria-labelledby="factorial-input-heading">
            <h2 className="text-xl font-semibold" id="factorial-input-heading">Try factorial</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <label className="grid gap-1">
                <span className="text-sm font-semibold">Factorial input n</span>
                <input
                  className="w-full rounded-md border theme-token-border bg-[var(--surface)] px-3 py-2 focus:outline focus:outline-2 focus:outline-offset-2"
                  inputMode="numeric"
                  max={8}
                  min={0}
                  onChange={(event) => setInputText(event.target.value)}
                  type="number"
                  value={inputText}
                />
              </label>
              <button className="rounded-md theme-primary px-3 py-2 focus:outline focus:outline-2 focus:outline-offset-2" onClick={regenerate} type="button">Generate trace</button>
            </div>
            {validationMessage ? <p className="mt-2 text-sm font-medium text-[var(--danger)]" role="alert">{validationMessage}</p> : null}
            <p className="mt-2 text-sm theme-muted">This lesson limits n to 0 through 8 to keep the trace readable. That UI limit is educational, not a limitation of recursion itself.</p>
          </section>

          <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]" aria-labelledby="call-stack-heading">
            <div className="rounded-md border theme-surface p-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold" id="call-stack-heading">Call stack visualizer</h2>
                  <p className="text-sm theme-muted">Trace step {playback.currentStep} of {playback.totalSteps}</p>
                </div>
                <span className="rounded-sm bg-[var(--surface-muted)] px-2 py-1 text-sm font-medium" data-testid="playback-status">{formatPlaybackStatus(playback.status)}</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 text-sm">
                <span className="rounded-sm border theme-token-border px-2 py-1">{phaseLabel(currentEvent, currentSnapshot)}</span>
                <span className="rounded-sm border theme-token-border px-2 py-1">Active depth: {currentSnapshot.currentDepth}</span>
                <span className="rounded-sm border theme-token-border px-2 py-1">Returned value: {String(currentSnapshot.returnedValue ?? "none")}</span>
                <span className="rounded-sm border theme-token-border px-2 py-1">Pending: {currentSnapshot.pendingOperation ?? "none"}</span>
              </div>

              <ol className="mt-5 grid gap-2" aria-label="Call stack frames" data-testid="call-stack">
                {[...currentSnapshot.callStack].reverse().map((stackFrame) => (
                  <li
                    className={["rounded-md border p-3", stackFrame.id === currentSnapshot.activeFrameId ? "border-[var(--active-item)] bg-[var(--success-muted)]" : "theme-surface"].join(" ")}
                    data-testid="stack-frame"
                    key={stackFrame.id}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong>factorial({String(stackFrame.parameters.n)})</strong>
                      <span className="rounded-sm border theme-token-border px-2 py-1 text-xs font-semibold">{frameStatusLabel(stackFrame.status)}</span>
                    </div>
                    <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                      <div><dt className="font-semibold">Depth</dt><dd>{stackFrame.depth}</dd></div>
                      <div><dt className="font-semibold">Own n</dt><dd>{String(stackFrame.parameters.n)}</dd></div>
                      <div><dt className="font-semibold">Local smaller input</dt><dd>{String(stackFrame.locals.smallerInput ?? "none")}</dd></div>
                      <div><dt className="font-semibold">Return value</dt><dd>{String(stackFrame.returnValue ?? "pending")}</dd></div>
                    </dl>
                  </li>
                ))}
              </ol>
              {currentSnapshot.callStack.length === 0 ? <p className="mt-5 rounded-md border theme-surface p-4 text-sm" data-testid="empty-stack">The call stack is empty.</p> : null}

              {activeGuidedQuestion ? (
                <section className="mt-4 rounded-md border border-[var(--accent)] bg-[var(--accent-muted)] p-3" aria-label="Prediction pause">
                  <h3 className="font-semibold">Prediction pause</h3>
                  <p className="mt-1 text-sm">{activeGuidedQuestion.prompt}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {activeGuidedQuestion.options.map((option) => (
                      <button className={["rounded-md border px-3 py-2 text-left", selectedGuidedOptionId === option.id ? "border-[var(--primary)] bg-[var(--surface)]" : "border-[var(--border)] bg-[var(--surface-muted)]"].join(" ")} key={option.id} onClick={() => setSelectedGuidedOptionId(option.id)} type="button">{option.label}</button>
                    ))}
                  </div>
                  {guidedEvaluation ? <p className="mt-3 text-sm font-medium" role="status">{guidedEvaluation.message}</p> : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button className="rounded-md theme-primary px-3 py-2 disabled:opacity-45" disabled={!selectedGuidedOptionId} onClick={() => setSubmittedGuidedOptionId(selectedGuidedOptionId)} type="button">Submit</button>
                    <button className="rounded-md border theme-token-border px-3 py-2" onClick={() => {
                      if (activeGuidedQuestion) setAnsweredGuidedQuestionIds((ids) => [...ids, activeGuidedQuestion.id]);
                      clearPrediction();
                    }} type="button">Skip</button>
                    <button className="rounded-md border theme-token-border px-3 py-2 disabled:opacity-45" disabled={!submittedGuidedOptionId} onClick={() => {
                      if (activeGuidedQuestion) setAnsweredGuidedQuestionIds((ids) => [...ids, activeGuidedQuestion.id]);
                      clearPrediction();
                      setPlayback((state) => transitionPlayback(state, { type: "NEXT" }));
                    }} type="button">Continue</button>
                  </div>
                </section>
              ) : null}

              <div className="mt-5 flex flex-wrap gap-2">
                <button className="rounded-md border theme-token-border px-3 py-2 disabled:opacity-45" disabled={atStart} onClick={() => setPlayback((state) => transitionPlayback(state, { type: "PREVIOUS" }))} type="button">Previous</button>
                <button className="rounded-md border theme-token-border px-3 py-2 disabled:opacity-45" disabled={atEnd} onClick={advance} type="button">Next</button>
                <button className="rounded-md theme-primary px-3 py-2 disabled:opacity-45" disabled={atEnd || playback.status === "playing"} onClick={() => setPlayback((state) => transitionPlayback(state, { type: "PLAY" }))} type="button">Play</button>
                <button className="rounded-md border theme-token-border px-3 py-2 disabled:opacity-45" disabled={playback.status !== "playing"} onClick={() => setPlayback((state) => transitionPlayback(state, { type: "PAUSE" }))} type="button">Pause</button>
                <button className="rounded-md border theme-token-border px-3 py-2" onClick={() => {
                  setPlayback((state) => transitionPlayback(state, { type: "RESTART" }));
                  setAnsweredGuidedQuestionIds([]);
                  clearPrediction();
                }} type="button">Restart</button>
                <label className="flex items-center gap-2 rounded-md border theme-token-border px-3 py-2">Speed
                  <select aria-label="Playback speed" className="bg-transparent" onChange={(event) => setPlayback((state) => transitionPlayback(state, { type: "SET_SPEED", speed: Number(event.target.value) }))} value={playback.speed}>{speeds.map((speed) => <option key={speed} value={speed}>{speed}x</option>)}</select>
                </label>
                <label className="flex items-center gap-2 rounded-md border theme-token-border px-3 py-2">
                  <input checked={guidedMode} onChange={(event) => {
                    setGuidedMode(event.target.checked);
                    setAnsweredGuidedQuestionIds([]);
                    clearPrediction();
                  }} type="checkbox" />
                  Guided prediction mode
                </label>
              </div>
              {guidedMode ? <p className="mt-3 text-sm theme-muted" data-testid="guided-progress">Guided predictions: {answeredGuidedQuestionIds.length} of {session.predictionQuestions.length} completed</p> : null}
            </div>

            <aside className="rounded-md border theme-surface p-4" aria-live={playback.status === "playing" ? "off" : "polite"}>
              <h2 className="text-xl font-semibold">Current Action</h2>
              <p className="mt-2 text-sm font-semibold theme-muted">{action.label}</p>
              <h3 className="mt-3 text-lg font-semibold" data-testid="action-title">{action.title}</h3>
              <dl className="mt-3 grid gap-3 text-sm">
                <div><dt className="font-semibold">What happened?</dt><dd data-testid="event-explanation">{action.summary}</dd></div>
                <div><dt className="font-semibold">Why did it happen?</dt><dd>{action.why}</dd></div>
                <div><dt className="font-semibold">Direction</dt><dd>{phaseLabel(currentEvent, currentSnapshot) === "Return phase" ? "Returns are moving back up through waiting callers." : "Calls are going down toward a smaller input."}</dd></div>
              </dl>
            </aside>
          </section>

          <section className="grid gap-4 lg:grid-cols-[0.8fr_1fr]">
            <article className="rounded-md border theme-surface p-4">
              <h2 className="text-xl font-semibold">Algorithm state</h2>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2" data-testid="recursion-counters">
                <dt>Total calls</dt><dd>{currentSnapshot.counters.totalCalls}</dd>
                <dt>Recursive calls</dt><dd>{currentSnapshot.counters.recursiveCalls}</dd>
                <dt>Base-case checks</dt><dd>{currentSnapshot.counters.baseCaseChecks}</dd>
                <dt>Returns</dt><dd>{currentSnapshot.counters.returns}</dd>
                <dt>Maximum stack depth</dt><dd>{currentSnapshot.counters.maximumDepth}</dd>
                <dt>Trace steps</dt><dd>{playback.currentStep}</dd>
              </dl>
              <p className="mt-3 text-sm theme-muted">For factorial(4), total calls, base-case checks, returns, and maximum stack depth all reach 4.</p>
            </article>
            <SourceViewer
              blocks={factorialSourceBlocks}
              mappings={factorialSemanticSourceMap}
              mode={sourceMode}
              onModeChange={setSourceMode}
              semanticStepId={currentEvent?.source?.semanticStepId}
            />
          </section>

          <section className="grid gap-4 lg:grid-cols-3">
            <article className="rounded-md border theme-surface p-4">
              <h2 className="font-semibold">How calls descend</h2>
              <p className="mt-2 text-sm theme-muted">factorial(4) expands into 4 * factorial(3), then 4 * 3 * factorial(2), then 4 * 3 * 2 * factorial(1).</p>
            </article>
            <article className="rounded-md border theme-surface p-4">
              <h2 className="font-semibold">How results return</h2>
              <p className="mt-2 text-sm theme-muted">factorial(1) returns 1, factorial(2) returns 2, factorial(3) returns 6, and factorial(4) returns 24.</p>
            </article>
            <article className="rounded-md border theme-surface p-4">
              <h2 className="font-semibold">Why factorial first</h2>
              <p className="mt-2 text-sm theme-muted">The base case is clear, the input shrinks predictably, call depth is easy to see, and return-value composition is visible.</p>
            </article>
          </section>

          <section className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
            <article className="rounded-md border theme-surface p-4">
              <h2 className="text-xl font-semibold">Complexity</h2>
              <p className="mt-2 text-sm theme-muted">Factorial recursion has time O(n) because there is one call for each decreasing value of n until the base case is reached.</p>
              <p className="mt-2 text-sm theme-muted">Auxiliary stack space is O(n) because each unfinished call remains on the call stack until the smaller recursive call returns. The multiplication itself is not what creates stack use.</p>
              <p className="mt-2 text-sm theme-muted">Recursion is a control-flow technique. Its complexity depends on how many recursive calls are made and how much work each call performs. Merge Sort creates two recursive branches at many levels, so its time analysis is different from factorial.</p>
            </article>
            <article className="rounded-md border theme-surface p-4">
              <h2 className="text-xl font-semibold">Countdown without multiplication</h2>
              <pre className="mt-3 overflow-x-auto rounded-md bg-[var(--code-background)] p-3 text-sm"><code>{`countdown(n)
if n is 0
    print "done"
    return

print n
countdown(n - 1)`}</code></pre>
              <p className="mt-3 text-sm theme-muted">This example shows recursive side effects and base-case termination without combining meaningful return values.</p>
            </article>
          </section>

          <section className="grid gap-4 lg:grid-cols-[0.9fr_1fr]">
            <article className="rounded-md border theme-surface p-4">
              <h2 className="text-xl font-semibold">Common mistakes</h2>
              <ul className="mt-3 grid gap-2 text-sm">
                {[
                  "forgetting the base case",
                  "calling with the same input",
                  "moving away from the base case",
                  "confusing calling with returning",
                  "assuming all calls share local variables",
                  "forgetting to return the recursive result",
                  "performing work in the wrong phase",
                  "using recursion where iteration is simpler",
                  "ignoring stack depth",
                  "assuming recursion is automatically slower or always exponential",
                ].map((mistake) => <li key={mistake}>{mistake}</li>)}
              </ul>
            </article>
            <article className="rounded-md border theme-surface p-4">
              <h2 className="text-xl font-semibold">Iteration and systems connection</h2>
              <p className="mt-2 text-sm theme-muted">Iteration repeats using loops and usually keeps state in variables with constant call-stack space. Recursion repeats through function calls and stores unfinished work in stack frames.</p>
              <p className="mt-2 text-sm theme-muted">Each additional recursive call consumes stack memory. Infinite or excessively deep recursion can exhaust the available call stack. In low-level languages, stack behavior is also important to function-call mechanics and memory safety.</p>
              <p className="mt-2 text-sm theme-muted">Recursion becomes especially useful for directory traversal, tree traversal, divide-and-conquer, Quick Sort, backtracking, and the upcoming Merge Sort lesson.</p>
            </article>
          </section>

          <LearningProgressionLinks currentId="recursion" />
        </section>
      </main>
    </LearningShell>
  );
}
