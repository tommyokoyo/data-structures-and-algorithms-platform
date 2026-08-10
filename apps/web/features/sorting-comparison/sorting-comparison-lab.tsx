"use client";

import {
  classifySortingInput,
  comparisonInputLimits,
  createSortingComparisonRun,
  generateSortingComparisonQuestions,
  getComparisonLargeTraceWarning,
  parseNumericArrayInput,
  resolveSortingComparisonInsights,
  sortingComparisonPresets,
  supportedSortingComparisonAlgorithmIds,
  type ComparisonQuestion,
  type NormalizedSortingMetrics,
  type SortingComparisonRun,
} from "@alp/algorithms";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { LearningProgressionLinks, LearningShell } from "../learning/learning-shell";

type RunStatus = "idle" | "validating" | "generating" | "complete" | "error";

const defaultComparisonInput = "8, 3, 5, 4, 7, 6, 1, 2";

function formatMetric(value: number | boolean | string | null): string {
  if (value === null) return "Not applicable";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

function selectedInput(inputText: string) {
  const parsed = parseNumericArrayInput(inputText);
  return parsed.ok ? parsed.input : null;
}

function metricWinner(run: SortingComparisonRun, metric: keyof NormalizedSortingMetrics) {
  const values = run.algorithms
    .map((result) => ({ result, value: result.normalizedMetrics[metric] }))
    .filter((item): item is { result: (typeof run.algorithms)[number]; value: number } => typeof item.value === "number");
  if (values.length === 0) return null;
  const minimum = Math.min(...values.map((item) => item.value));
  return {
    value: minimum,
    names: values.filter((item) => item.value === minimum).map((item) => item.result.metadata.name),
  };
}

function joinNames(names: readonly string[]): string {
  if (names.length === 0) return "None selected";
  return names.length === 1 ? names[0] as string : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

function ComparisonSummary({ run }: { run: SortingComparisonRun }) {
  const items = [
    ["Fewest comparisons on this input", metricWinner(run, "comparisons")],
    ["Fewest array writes on this input", metricWinner(run, "arrayWrites")],
    ["Lowest trace size", metricWinner(run, "traceSteps")],
    ["Shallowest recursion", metricWinner(run, "maximumRecursionDepth")],
  ] as const;
  return (
    <section className="rounded-md border theme-surface p-4" aria-labelledby="comparison-summary-heading">
      <h2 className="text-xl font-semibold" id="comparison-summary-heading">Summary</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map(([label, winner]) =>
          winner ? (
            <p className="rounded-sm border theme-token-border p-3 text-sm" key={label}>
              <strong>{label}:</strong> {joinNames(winner.names)} - {winner.value}
            </p>
          ) : null,
        )}
        <p className="rounded-sm border theme-token-border p-3 text-sm">
          <strong>Stable algorithms:</strong>{" "}
          {joinNames(run.algorithms.filter((result) => result.metadata.stable).map((result) => result.metadata.name))}
        </p>
        <p className="rounded-sm border theme-token-border p-3 text-sm">
          <strong>Adaptive algorithms:</strong>{" "}
          {joinNames(run.algorithms.filter((result) => result.metadata.adaptive).map((result) => result.metadata.name))}
        </p>
      </div>
      <p className="mt-3 text-sm theme-muted">
        This laboratory compares algorithmic operations, not raw execution speed. Educational tracing adds overhead that normal implementations would not have.
      </p>
    </section>
  );
}

function BarChart({ run, title, metric }: { run: SortingComparisonRun; title: string; metric: keyof NormalizedSortingMetrics }) {
  const values = run.algorithms
    .map((result) => ({ name: result.metadata.name, value: result.normalizedMetrics[metric] }))
    .filter((item): item is { name: string; value: number } => typeof item.value === "number");
  const max = Math.max(1, ...values.map((item) => item.value));
  return (
    <article className="rounded-md border theme-surface p-4">
      <h3 className="font-semibold">{title}</h3>
      <div className="mt-3 grid gap-2">
        {values.map((item) => (
          <div className="grid gap-1" key={`${title}-${item.name}`}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium">{item.name}</span>
              <span>{item.value}</span>
            </div>
            <div className="h-3 rounded-sm bg-[var(--surface-muted)]">
              <div
                aria-label={`${item.name}: ${item.value}`}
                className="h-3 rounded-sm bg-[var(--accent)]"
                style={{ width: `${Math.max(4, (item.value / max) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}

function ComparisonTable({ run }: { run: SortingComparisonRun }) {
  return (
    <section className="rounded-md border theme-surface p-4" aria-labelledby="comparison-table-heading">
      <h2 className="text-xl font-semibold" id="comparison-table-heading">This run</h2>
      <div className="mt-3 hidden overflow-x-auto md:block">
        <table className="min-w-[56rem] w-full text-left text-sm" data-testid="comparison-table">
          <thead>
            <tr className="border-b border-[var(--border)]">
              {["Algorithm", "Time profile", "Comparisons", "Swaps", "Shifts", "Array writes", "Temporary writes", "Trace steps", "Max depth", "Stable", "Adaptive", "Extra space"].map((heading) => (
                <th className="px-2 py-2 font-semibold" key={heading} scope="col">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {run.algorithms.map((result) => (
              <tr className="border-b border-[var(--border)]" key={result.algorithmId}>
                <th className="px-2 py-2" scope="row">{result.metadata.name}</th>
                <td className="px-2 py-2">Best {result.metadata.complexity.best.class}, worst {result.metadata.complexity.worst.class}</td>
                <td className="px-2 py-2">{result.normalizedMetrics.comparisons}</td>
                <td className="px-2 py-2">{formatMetric(result.normalizedMetrics.swaps)}</td>
                <td className="px-2 py-2">{formatMetric(result.normalizedMetrics.shifts)}</td>
                <td className="px-2 py-2">{result.normalizedMetrics.arrayWrites}</td>
                <td className="px-2 py-2">{formatMetric(result.normalizedMetrics.temporaryWrites)}</td>
                <td className="px-2 py-2">{result.normalizedMetrics.traceSteps}</td>
                <td className="px-2 py-2">{formatMetric(result.normalizedMetrics.maximumRecursionDepth)}</td>
                <td className="px-2 py-2">{result.metadata.stable ? "Stable" : "Unstable"}</td>
                <td className="px-2 py-2">{result.metadata.adaptive ? "Adaptive" : "Non-adaptive"}</td>
                <td className="px-2 py-2">{result.normalizedMetrics.auxiliarySpaceClass}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 grid gap-3 md:hidden">
        {run.algorithms.map((result) => (
          <article className="rounded-md border theme-token-border p-3" key={`card-${result.algorithmId}`}>
            <h3 className="font-semibold">{result.metadata.name}</h3>
            <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
              <dt>Comparisons</dt><dd>{result.normalizedMetrics.comparisons}</dd>
              <dt>Swaps</dt><dd>{formatMetric(result.normalizedMetrics.swaps)}</dd>
              <dt>Shifts</dt><dd>{formatMetric(result.normalizedMetrics.shifts)}</dd>
              <dt>Writes</dt><dd>{result.normalizedMetrics.arrayWrites}</dd>
              <dt>Trace steps</dt><dd>{result.normalizedMetrics.traceSteps}</dd>
              <dt>Max depth</dt><dd>{formatMetric(result.normalizedMetrics.maximumRecursionDepth)}</dd>
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}

function ReasoningQuestion({ question }: { question: ComparisonQuestion }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const correct = submitted && selected === question.correctOptionId;
  return (
    <article className="rounded-md border theme-surface p-4">
      <h3 className="font-semibold">Reasoning check</h3>
      <p className="mt-2 text-sm">{question.prompt}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {question.options.map((option) => (
          <button
            aria-pressed={selected === option.id}
            className={["rounded-md border px-3 py-2 text-left text-sm", selected === option.id ? "border-[var(--primary)] bg-[var(--accent-muted)]" : "theme-token-border"].join(" ")}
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
      <button className="mt-3 rounded-md theme-primary px-3 py-2 text-sm disabled:opacity-45" disabled={!selected} onClick={() => setSubmitted(true)} type="button">
        Submit answer
      </button>
      {submitted ? (
        <p className="mt-3 text-sm font-medium" role="status">
          {correct ? "Correct. " : "Not quite. "}{question.explanation}
        </p>
      ) : null}
    </article>
  );
}

function TheoreticalCards({ run }: { run: SortingComparisonRun }) {
  return (
    <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" aria-labelledby="theoretical-heading">
      <h2 className="md:col-span-2 xl:col-span-3 text-xl font-semibold" id="theoretical-heading">Theoretical behavior</h2>
      {run.algorithms.map((result) => (
        <article className="rounded-md border theme-surface p-4" key={`theory-${result.algorithmId}`}>
          <h3 className="font-semibold">{result.metadata.name}</h3>
          <dl className="mt-2 grid grid-cols-2 gap-1 text-sm">
            <dt>Best</dt><dd>{result.metadata.complexity.best.class}</dd>
            <dt>Average</dt><dd>{result.metadata.complexity.average.class}</dd>
            <dt>Worst</dt><dd>{result.metadata.complexity.worst.class}</dd>
            <dt>Space</dt><dd>{result.metadata.complexity.space.class}</dd>
            <dt>Stable</dt><dd>{result.metadata.stable ? "Yes" : "No"}</dd>
            <dt>Adaptive</dt><dd>{result.metadata.adaptive ? "Yes" : "No"}</dd>
          </dl>
          <Link className="mt-3 inline-flex rounded-md border theme-token-border px-3 py-2 text-sm" href={`/learn/sorting/${result.algorithmId}?input=${encodeURIComponent(run.input.values.join(","))}`}>
            Review this run
          </Link>
        </article>
      ))}
    </section>
  );
}

export function SortingComparisonLab() {
  const [inputText, setInputText] = useState(defaultComparisonInput);
  const [selectedIds, setSelectedIds] = useState<readonly string[]>([...supportedSortingComparisonAlgorithmIds]);
  const [status, setStatus] = useState<RunStatus>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [run, setRun] = useState<SortingComparisonRun | null>(() => createSortingComparisonRun({ values: [8, 3, 5, 4, 7, 6, 1, 2] }));
  const resultsRef = useRef<HTMLDivElement>(null);
  const currentInput = selectedInput(inputText);
  const warning = currentInput ? getComparisonLargeTraceWarning(currentInput) : null;
  const insights = useMemo(() => (run ? resolveSortingComparisonInsights(run) : []), [run]);
  const questions = useMemo(() => (run ? generateSortingComparisonQuestions(run) : []), [run]);

  function toggleAlgorithm(algorithmId: string) {
    setSelectedIds((current) =>
      current.includes(algorithmId)
        ? current.filter((id) => id !== algorithmId)
        : supportedSortingComparisonAlgorithmIds.filter((id) => id === algorithmId || current.includes(id)),
    );
  }

  function runComparison() {
    setStatus("validating");
    const parsed = parseNumericArrayInput(inputText);
    if (!parsed.ok) {
      setStatus("error");
      setMessage(parsed.issues[0]?.message ?? "Check the comma-separated input.");
      return;
    }
    if (parsed.input.values.length > comparisonInputLimits.maximumLength) {
      setStatus("error");
      setMessage(`Use ${comparisonInputLimits.maximumLength} or fewer values for comparison.`);
      return;
    }
    if (selectedIds.length < 2) {
      setStatus("error");
      setMessage("Select at least two sorting algorithms to compare.");
      return;
    }
    setStatus("generating");
    try {
      const nextRun = createSortingComparisonRun(parsed.input, { algorithmIds: selectedIds });
      setRun(nextRun);
      setMessage(`Generated traces for ${nextRun.algorithms.length} algorithms.`);
      setStatus("complete");
      window.requestAnimationFrame(() => resultsRef.current?.focus());
    } catch {
      setStatus("error");
      setMessage("The comparison could not be generated. Check the selected algorithms and input.");
    }
  }

  return (
    <LearningShell currentId="sorting-comparison" title="Sorting Comparison Laboratory">
      <main className="min-h-screen overflow-x-hidden px-3 py-4 sm:px-6 lg:px-8">
        <section className="mx-auto flex max-w-6xl flex-col gap-5">
          <header className="border-b border-[var(--border)] pb-4">
            <Link className="text-sm font-medium theme-muted" href="/learn/sorting">Sorting Laboratory</Link>
            <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Sorting Comparison Laboratory</h1>
            <p className="mt-2 max-w-3xl theme-muted">
              Run several sorting algorithms against the same input and compare their actual behavior.
            </p>
          </header>

          <section className="grid min-w-0 gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <article className="rounded-md border theme-surface p-4">
              <h2 className="text-xl font-semibold">Shared input</h2>
              <label className="mt-3 grid gap-1">
                <span className="text-sm font-semibold">Array input</span>
                <input
                  className="w-full rounded-md border theme-token-border bg-[var(--surface)] px-3 py-2 focus:outline focus:outline-2 focus:outline-offset-2"
                  onChange={(event) => setInputText(event.target.value)}
                  value={inputText}
                />
              </label>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="rounded-md theme-primary px-3 py-2" onClick={runComparison} type="button">Run comparison</button>
                <button className="rounded-md border theme-token-border px-3 py-2" onClick={() => setInputText(defaultComparisonInput)} type="button">Reset</button>
                <button className="rounded-md border theme-token-border px-3 py-2" onClick={() => setInputText("2, 7, 4, 8, 1, 6, 3, 5")} type="button">Deterministic shuffle</button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2" aria-label="Comparison presets">
                {sortingComparisonPresets.map((preset) => (
                  <button
                    className="rounded-md border theme-token-border px-3 py-2 text-sm"
                    key={preset.id}
                    onClick={() => {
                      setInputText(preset.input.values.join(", "));
                      setMessage(preset.explanation);
                    }}
                    type="button"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              {currentInput ? <p className="mt-3 text-sm theme-muted">Input shape: {classifySortingInput(currentInput.values).replaceAll("-", " ")}</p> : null}
              {warning ? <p className="mt-3 rounded-md bg-[var(--accent-muted)] p-3 text-sm text-[var(--warning)]">{warning}</p> : null}
              <p className="mt-3 text-sm" aria-live="polite" role={status === "error" ? "alert" : "status"}>{message ?? "Ready to compare trace-derived operations."}</p>
            </article>

            <article className="rounded-md border theme-surface p-4">
              <h2 className="text-xl font-semibold">Algorithms</h2>
              <div className="mt-3 grid gap-2">
                {supportedSortingComparisonAlgorithmIds.map((algorithmId) => {
                  const label = run?.algorithms.find((result) => result.algorithmId === algorithmId)?.metadata.name ?? algorithmId;
                  return (
                    <label className="flex items-center gap-2 rounded-md border theme-token-border p-3" key={algorithmId}>
                      <input checked={selectedIds.includes(algorithmId)} onChange={() => toggleAlgorithm(algorithmId)} type="checkbox" />
                      <span>{label}</span>
                    </label>
                  );
                })}
              </div>
              <p className="mt-3 text-sm theme-muted">Choose at least two algorithms. Comparison defaults to all five available sorting algorithms.</p>
            </article>
          </section>

          {run ? (
            <div className="grid min-w-0 gap-5" ref={resultsRef} tabIndex={-1} data-testid="comparison-results">
              <ComparisonSummary run={run} />
              <section className="grid gap-4 lg:grid-cols-2" aria-label="Operation visualizations">
                <BarChart run={run} title="Comparisons" metric="comparisons" />
                <BarChart run={run} title="Array writes" metric="arrayWrites" />
                <BarChart run={run} title="Swaps" metric="swaps" />
                <BarChart run={run} title="Shifts" metric="shifts" />
                <BarChart run={run} title="Trace steps" metric="traceSteps" />
                <BarChart run={run} title="Maximum recursion depth" metric="maximumRecursionDepth" />
              </section>
              <ComparisonTable run={run} />
              <section className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
                <article className="rounded-md border theme-surface p-4">
                  <h2 className="text-xl font-semibold">Current-input insights</h2>
                  <div className="mt-3 grid gap-3">
                    {insights.map((insight) => (
                      <p className="rounded-sm border theme-token-border p-3 text-sm" key={insight.id}>
                        <strong>{insight.title}:</strong> {insight.explanation}
                      </p>
                    ))}
                  </div>
                </article>
                <article className="rounded-md border theme-surface p-4">
                  <h2 className="text-xl font-semibold">What if writes are expensive?</h2>
                  <p className="mt-2 text-sm theme-muted">
                    Selection Sort usually minimizes swaps among the simple quadratic sorts. Insertion Sort may perform many shifts, Merge Sort writes through auxiliary storage and back to the array, Quick Sort depends on partitioning, and Bubble Sort can perform many swaps.
                  </p>
                </article>
              </section>
              <section className="grid gap-4 lg:grid-cols-2">
                {questions.map((question) => <ReasoningQuestion question={question} key={question.id} />)}
              </section>
              <TheoreticalCards run={run} />
              <LearningProgressionLinks currentId="sorting-comparison" />
            </div>
          ) : null}
        </section>
      </main>
    </LearningShell>
  );
}
