"use client";

import {
  bubbleSortSortingMetadata,
  createLearningProgression,
  insertionSortSortingMetadata,
  learningCatalogEntries,
  mergeSortSortingMetadata,
  quickSortSortingMetadata,
  selectionSortSortingMetadata,
  sortingAlgorithmRegistry,
} from "@alp/algorithms";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { LearningProgressionLinks, LearningShell } from "../learning/learning-shell";

const maximumValues = [4, 9, 2, 7] as const;

const maximumSteps = [
  {
    currentIndex: 0,
    bestValue: 4,
    comparison: "Start with 4.",
    decision: "Initial maximum = 4.",
  },
  {
    currentIndex: 1,
    bestValue: 9,
    comparison: "Compare 9 with current maximum 4.",
    decision: "9 is larger. New maximum = 9.",
  },
  {
    currentIndex: 2,
    bestValue: 9,
    comparison: "Compare 2 with current maximum 9.",
    decision: "2 is not larger. Keep 9.",
  },
  {
    currentIndex: 3,
    bestValue: 9,
    comparison: "Compare 7 with current maximum 9.",
    decision: "7 is not larger. Keep 9.",
  },
  {
    currentIndex: null,
    bestValue: 9,
    comparison: "Every value has been inspected.",
    decision: "Result = 9.",
  },
] as const;

const sortingMetadataById = {
  "bubble-sort": bubbleSortSortingMetadata,
  "selection-sort": selectionSortSortingMetadata,
  "insertion-sort": insertionSortSortingMetadata,
  "merge-sort": mergeSortSortingMetadata,
  "quick-sort": quickSortSortingMetadata,
} as const;

const dataStructures = [
  ["Array", "values stored by index"],
  ["Stack", "last item added is the first removed"],
  ["Queue", "first item added is the first removed"],
  ["Heap", "highest-priority item is kept near the root"],
  ["Tree", "values connected through parent-child relationships"],
  ["Graph", "entities connected through arbitrary relationships"],
] as const;

const pairings = [
  ["Sorted array", "Binary Search", "efficient lookup"],
  ["Graph", "Dijkstra's Algorithm", "shortest paths"],
  ["Heap", "priority operations", "priority queue behavior"],
  ["Tree", "traversal algorithm", "systematic node exploration"],
] as const;

const complexityRows = [
  ["10", "~10", "~100"],
  ["100", "~100", "~10,000"],
  ["1,000", "~1,000", "~1,000,000"],
] as const;

const legendItems = [
  ["Active", "currently being processed"],
  ["Compared", "values or nodes being evaluated together"],
  ["Finalized", "result or position is known"],
  ["Current key", "temporarily saved insertion value"],
  ["Pivot", "value used to partition a range"],
  ["Current frame", "function call currently executing"],
  ["Waiting frame", "recursive caller waiting for a result"],
] as const;

const platformLayers = [
  ["Visual intuition", "What is happening?"],
  ["Mechanical execution", "How is the state changing?"],
  ["Code connection", "Which pseudocode or source line caused it?"],
  ["Prediction", "What do you think happens next?"],
  ["Complexity", "How does the amount of work grow?"],
  ["Interview reasoning", "When should you recognize or choose this strategy?"],
] as const;

const lessonUsageSteps = [
  "Read the big idea.",
  "Start with a small input.",
  "Step through the first few operations manually.",
  "Watch which values, nodes, ranges, or stack frames become active.",
  "Read the Current Action explanation.",
  "Predict what happens at guided checkpoints.",
  "Compare the active step with pseudocode.",
  "Switch to a programming language you know.",
  "Inspect operation counters and complexity.",
  "Try a different input shape.",
  "Restart and see whether you can predict more of the execution yourself.",
] as const;

const pathPurposes: Record<string, string> = {
  introduction: "Build the starting mental model for algorithms, data structures, complexity, and active learning.",
  "bubble-sort": "Learn basic comparisons, swaps, passes, and quadratic growth.",
  "selection-sort": "Learn candidate tracking and minimizing swaps.",
  "insertion-sort": "Learn sorted prefixes, shifts, and adaptiveness.",
  recursion: "Learn stack frames, base cases, calls, and returns.",
  "merge-sort": "Apply recursion through divide, solve, and merge.",
  "divide-and-conquer": "Generalize recursive problem decomposition.",
  "quick-sort": "Learn pivots, partitioning, and recursion balance.",
  "sorting-comparison": "Observe trade-offs across the same input.",
  "heap-foundations": "Learn complete binary trees and priority ordering.",
};

function getSortingMetadata(algorithmId: string) {
  return sortingMetadataById[algorithmId as keyof typeof sortingMetadataById];
}

function Card({ children }: { children: ReactNode }) {
  return <article className="rounded-md border theme-surface p-4">{children}</article>;
}

function MaximumDemo() {
  const [step, setStep] = useState(0);
  const active = maximumSteps[step] ?? maximumSteps[0]!;
  const atStart = step === 0;
  const atEnd = step === maximumSteps.length - 1;

  return (
    <article className="rounded-md border theme-surface p-4" data-testid="maximum-demo">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">A familiar example</h2>
          <p className="mt-1 text-sm theme-muted">Find the maximum value in 4, 9, 2, 7.</p>
        </div>
        <p className="rounded-sm border theme-token-border px-2 py-1 text-sm" data-testid="maximum-step">
          Step {step + 1} of {maximumSteps.length}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" aria-label="Maximum demo values">
        {maximumValues.map((value, index) => {
          const isCurrent = active.currentIndex === index;
          const isBest = active.bestValue === value && (active.currentIndex === null || index <= active.currentIndex);
          return (
            <span
              aria-current={isCurrent ? "step" : undefined}
              className={[
                "grid min-h-16 min-w-16 place-items-center rounded-md border p-2 text-center text-sm theme-token-border",
                isCurrent ? "bg-[var(--accent-muted)] outline outline-2 outline-[var(--accent)]" : "theme-surface",
                isBest ? "font-bold" : "",
              ].join(" ")}
              data-testid={`maximum-value-${index}`}
              key={value}
            >
              <span className="text-lg">{value}</span>
              <span className="text-xs theme-muted">{isCurrent ? "current" : isBest ? "best so far" : "waiting"}</span>
            </span>
          );
        })}
      </div>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-sm border theme-token-border p-3">
          <dt className="font-semibold">Current value</dt>
          <dd>{active.currentIndex === null ? "none" : maximumValues[active.currentIndex]}</dd>
        </div>
        <div className="rounded-sm border theme-token-border p-3">
          <dt className="font-semibold">Best value seen so far</dt>
          <dd data-testid="maximum-best">{active.bestValue}</dd>
        </div>
        <div className="rounded-sm border theme-token-border p-3">
          <dt className="font-semibold">Comparison</dt>
          <dd data-testid="maximum-comparison">{active.comparison}</dd>
        </div>
        <div className="rounded-sm border theme-token-border p-3">
          <dt className="font-semibold">Decision</dt>
          <dd data-testid="maximum-decision">{active.decision}</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap gap-2">
        <button className="rounded-md border theme-token-border px-3 py-2 disabled:opacity-45" disabled={atStart} onClick={() => setStep((value) => Math.max(0, value - 1))} type="button">
          Previous
        </button>
        <button className="rounded-md theme-primary px-3 py-2 disabled:opacity-45" disabled={atEnd} onClick={() => setStep((value) => Math.min(maximumSteps.length - 1, value + 1))} type="button">
          Next
        </button>
        <button className="rounded-md border theme-token-border px-3 py-2" onClick={() => setStep(0)} type="button">
          Restart
        </button>
      </div>
    </article>
  );
}

export function IntroductionLesson() {
  const sortingAlgorithms = useMemo(() => sortingAlgorithmRegistry.listByCategory("sorting"), []);
  const progression = createLearningProgression("introduction");
  const availablePath = learningCatalogEntries
    .filter((entry) => entry.status === "available")
    .sort((left, right) => left.progressionOrder - right.progressionOrder);

  return (
    <LearningShell currentId="introduction" title="Introduction to Algorithms">
      <main className="min-h-screen overflow-x-hidden px-3 py-4 sm:px-6 lg:px-8">
        <section className="mx-auto flex max-w-6xl flex-col gap-5">
          <header className="rounded-md border theme-surface p-5">
            <p className="text-sm font-semibold theme-muted">Start Here</p>
            <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Introduction to Algorithms</h1>
            <p className="mt-3 max-w-3xl text-lg">
              Algorithms are step-by-step strategies for solving problems.
            </p>
            <p className="mt-2 max-w-3xl theme-muted">
              This platform lets you watch those strategies execute, inspect their state, predict what happens next, and connect the behavior to real code.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link className="rounded-md theme-primary px-4 py-2 font-semibold" href="/learn/sorting/bubble-sort">
                Start with Bubble Sort
              </Link>
              <a className="rounded-md border theme-token-border px-4 py-2 font-semibold" href="#learning-path">
                Explore the learning path
              </a>
            </div>
          </header>

          <section className="grid gap-4 lg:grid-cols-[1fr_0.95fr]" data-testid="algorithm-definition">
            <Card>
              <h2 className="text-xl font-semibold">What is an algorithm?</h2>
              <p className="mt-2 theme-muted">
                In plain language, an algorithm is a clear strategy you can follow to solve a problem.
              </p>
              <p className="mt-3 font-medium">
                An algorithm is a finite, unambiguous sequence of steps that transforms some input into a desired result.
              </p>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                {[
                  ["Input", "What information does the algorithm receive?"],
                  ["Steps", "What operations does it perform?"],
                  ["Output", "What result should it produce?"],
                  ["Termination", "Does it eventually stop?"],
                  ["Correctness", "Does it produce the expected result?"],
                ].map(([term, description]) => (
                  <div className="rounded-sm border theme-token-border p-3" key={term}>
                    <dt className="font-semibold">{term}</dt>
                    <dd className="theme-muted">{description}</dd>
                  </div>
                ))}
              </dl>
            </Card>

            <Card>
              <h2 className="text-xl font-semibold">Algorithm versus program</h2>
              <dl className="mt-3 grid gap-3 text-sm">
                <div className="rounded-sm border theme-token-border p-3">
                  <dt className="font-semibold">Algorithm</dt>
                  <dd>The strategy or procedure.</dd>
                </div>
                <div className="rounded-sm border theme-token-border p-3">
                  <dt className="font-semibold">Program</dt>
                  <dd>A concrete implementation of that strategy in a programming language.</dd>
                </div>
              </dl>
              <p className="mt-3 text-sm theme-muted">
                Algorithm: compare each value with the largest value seen so far. Program: a Python, Java, JavaScript, or TypeScript implementation of those steps.
              </p>
            </Card>
          </section>

          <MaximumDemo />

          <section className="grid gap-4 lg:grid-cols-[0.8fr_1fr]" data-testid="same-problem-different-algorithms">
            <Card>
              <h2 className="text-xl font-semibold">Same problem, different strategies</h2>
              <p className="mt-2 theme-muted">Sorting starts with input 8, 3, 5, 4 and aims to produce 3, 4, 5, 8.</p>
              <p className="mt-3">
                Same problem plus different algorithm means a different amount and kind of work.
              </p>
            </Card>
            <div className="grid gap-3 sm:grid-cols-2">
              {sortingAlgorithms.map((algorithm) => {
                const metadata = getSortingMetadata(algorithm.id);
                return (
                  <Card key={algorithm.id}>
                    <h3 className="font-semibold">{algorithm.name}</h3>
                    <p className="mt-2 text-sm theme-muted">{metadata?.shortDescription ?? algorithm.description}</p>
                    <dl className="mt-3 grid grid-cols-2 gap-1 text-sm">
                      <dt>Average</dt>
                      <dd>{metadata?.complexity.average.class ?? algorithm.metadata.complexity.average.class}</dd>
                      <dt>Worst</dt>
                      <dd>{metadata?.complexity.worst.class ?? algorithm.metadata.complexity.worst.class}</dd>
                    </dl>
                  </Card>
                );
              })}
            </div>
          </section>

          <section className="grid gap-4 lg:grid-cols-2" data-testid="same-output-different-work">
            <Card>
              <h2 className="text-xl font-semibold">Correctness is not enough</h2>
              <p className="mt-2">A correct result for 8, 3, 5, 4 is 3, 4, 5, 8.</p>
              <ul className="mt-3 grid gap-2 text-sm">
                <li>Algorithm A may perform 6 comparisons.</li>
                <li>Algorithm B may perform 3 comparisons.</li>
                <li>Algorithm C may use extra memory.</li>
                <li>Algorithm D may perform recursive calls.</li>
              </ul>
              <p className="mt-3 theme-muted">
                Algorithm design is partly about finding a correct solution and partly about understanding the cost of producing that solution.
              </p>
            </Card>
            <Card>
              <h2 className="text-xl font-semibold">Why efficiency matters</h2>
              <p className="mt-2 theme-muted">
                Two sorting algorithms may both correctly sort 10 values. The difference becomes important when the input grows to 100, 1,000, or 1,000,000 values.
              </p>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-sm border theme-token-border p-3">
                  <dt className="font-semibold">Correctness</dt>
                  <dd>Does the algorithm produce the right answer?</dd>
                </div>
                <div className="rounded-sm border theme-token-border p-3">
                  <dt className="font-semibold">Efficiency</dt>
                  <dd>How much work does it require as the problem becomes larger?</dd>
                </div>
              </dl>
            </Card>
          </section>

          <section className="grid gap-4 lg:grid-cols-[0.9fr_1fr]" data-testid="data-structure-definition">
            <Card>
              <h2 className="text-xl font-semibold">What is a data structure?</h2>
              <p className="mt-2 font-medium">
                A data structure is a way of organizing and relating data so certain operations become easier or more efficient.
              </p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {dataStructures.map(([name, description]) => (
                  <p className="rounded-sm border theme-token-border p-3 text-sm" key={name}>
                    <strong>{name}:</strong> {description}
                  </p>
                ))}
              </div>
            </Card>
            <Card>
              <h2 className="text-xl font-semibold">Algorithms and data structures together</h2>
              <p className="mt-2 theme-muted">Data structure: how information is organized. Algorithm: what procedure operates on that information.</p>
              <div className="mt-4 grid gap-2">
                {pairings.map(([structure, algorithm, result]) => (
                  <p className="rounded-sm border theme-token-border p-3 text-sm" key={`${structure}-${algorithm}`}>
                    <strong>{structure}</strong> + <strong>{algorithm}</strong> = {result}
                  </p>
                ))}
              </div>
              <p className="mt-3 text-sm theme-muted">
                Finding the smallest item in an unsorted array may require scanning everything. In a min-heap, the smallest item is already at the root.
              </p>
            </Card>
          </section>

          <section className="grid gap-4 lg:grid-cols-[1fr_0.9fr]" data-testid="complexity-introduction">
            <Card>
              <h2 className="text-xl font-semibold">A gentle introduction to Big O</h2>
              <p className="mt-2 theme-muted">Complexity describes how resource usage grows as input size grows.</p>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-sm border theme-token-border p-3">
                  <dt className="font-semibold">Time complexity</dt>
                  <dd>How the amount of computational work grows.</dd>
                </div>
                <div className="rounded-sm border theme-token-border p-3">
                  <dt className="font-semibold">Space complexity</dt>
                  <dd>How additional memory usage grows.</dd>
                </div>
              </dl>
              <p className="mt-3 text-sm font-medium">
                O(n^2) does not mean takes n^2 seconds. It describes how the amount of work grows relative to input size.
              </p>
            </Card>
            <Card>
              <h2 className="text-xl font-semibold">Growth intuition</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[20rem] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)]">
                      <th className="py-2" scope="col">Input size</th>
                      <th className="py-2" scope="col">O(n)</th>
                      <th className="py-2" scope="col">O(n^2)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {complexityRows.map(([size, linear, quadratic]) => (
                      <tr className="border-b border-[var(--border)]" key={size}>
                        <th className="py-2" scope="row">{size}</th>
                        <td className="py-2">{linear}</td>
                        <td className="py-2">{quadratic}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-sm theme-muted">These values show proportional-growth intuition, not exact operation counts for every algorithm.</p>
            </Card>
          </section>

          <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-5" aria-labelledby="big-o-classes">
            <h2 className="text-xl font-semibold md:col-span-2 xl:col-span-5" id="big-o-classes">Common growth classes</h2>
            {[
              ["O(1)", "Work remains roughly constant as input grows.", "Read array[5]."],
              ["O(log n)", "Each step removes a large portion of the remaining problem.", "Future example: Binary Search."],
              ["O(n)", "Work grows roughly with the number of values.", "Scan an array once."],
              ["O(n log n)", "Common efficient sorting growth.", "Merge Sort and Quick Sort average case."],
              ["O(n^2)", "Work can grow roughly with pairs of input values.", "Bubble, Selection, and Insertion Sort worst case."],
            ].map(([name, explanation, example]) => (
              <Card key={name}>
                <h3 className="font-semibold">{name}</h3>
                <p className="mt-2 text-sm theme-muted">{explanation}</p>
                <p className="mt-2 text-sm">{example}</p>
              </Card>
            ))}
          </section>

          <Card>
            <h2 className="text-xl font-semibold">You will not need to take complexity claims on faith</h2>
            <p className="mt-2 theme-muted">
              The Sorting Comparison Laboratory runs several algorithms against the same input and shows their actual comparisons, writes, swaps, recursion depth, and trace size.
            </p>
            <Link className="mt-3 inline-flex rounded-md border theme-token-border px-3 py-2 text-sm font-semibold" href="/learn/sorting/compare">
              Open Sorting Comparison Laboratory
            </Link>
          </Card>

          <section className="grid gap-4 lg:grid-cols-[0.9fr_1fr]" data-testid="platform-learning-model">
            <Card>
              <h2 className="text-xl font-semibold">How this platform teaches</h2>
              <div className="mt-3 grid gap-2">
                {platformLayers.map(([layer, question]) => (
                  <p className="rounded-sm border theme-token-border p-3 text-sm" key={layer}>
                    <strong>{layer}:</strong> {question}
                  </p>
                ))}
              </div>
            </Card>
            <Card>
              <h2 className="text-xl font-semibold">How to use each lesson</h2>
              <ol className="mt-3 grid gap-2 text-sm">
                {lessonUsageSteps.map((stepText) => <li key={stepText}>{stepText}</li>)}
              </ol>
            </Card>
          </section>

          <section className="grid gap-4 lg:grid-cols-2" data-testid="source-and-trace-onboarding">
            <Card>
              <h2 className="text-xl font-semibold">Source views</h2>
              <dl className="mt-3 grid gap-2 text-sm">
                <div className="rounded-sm border theme-token-border p-3">
                  <dt className="font-semibold">Pseudocode</dt>
                  <dd>Focuses on the algorithmic idea.</dd>
                </div>
                <div className="rounded-sm border theme-token-border p-3">
                  <dt className="font-semibold">TypeScript, JavaScript, Python, Java</dt>
                  <dd>Show how that idea is expressed in real syntax.</dd>
                </div>
              </dl>
              <p className="mt-3 text-sm theme-muted">Begin with pseudocode, then switch to a programming language you know.</p>
            </Card>
            <Card>
              <h2 className="text-xl font-semibold">Predictions and trace steps</h2>
              <p className="mt-2 text-sm theme-muted">
                Watching an animation can feel understandable even when you cannot reproduce the reasoning. Prediction pauses ask what happens next so you practice mental simulation.
              </p>
              <p className="mt-3 text-sm theme-muted">
                A trace can contain more steps than the algorithm's comparison count because the platform also records variable changes, phase changes, range markings, and other meaningful state.
              </p>
            </Card>
          </section>

          <Card>
            <h2 className="text-xl font-semibold">Visual semantics</h2>
            <p className="mt-2 text-sm theme-muted">Not every concept appears in every lesson. Labels identify the state in addition to color.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {legendItems.map(([label, description]) => (
                <p className="rounded-sm border theme-token-border p-3 text-sm" key={label}>
                  <span className="font-semibold">{label}</span>
                  <span className="block theme-muted">{description}</span>
                </p>
              ))}
            </div>
          </Card>

          <section id="learning-path" data-testid="learning-path">
            <h2 className="text-xl font-semibold">Suggested learning path</h2>
            <div className="mt-3 grid gap-3">
              {availablePath.map((entry, index) => (
                <Link className="rounded-md border theme-surface p-4 hover:border-[var(--primary)]" href={entry.href} key={entry.id}>
                  <span className="text-sm font-semibold theme-muted">{index + 1}. {entry.status === "available" ? "Available" : "Upcoming"}</span>
                  <h3 className="mt-1 font-semibold">{entry.title}</h3>
                  <p className="mt-1 text-sm theme-muted">{pathPurposes[entry.id] ?? entry.description}</p>
                  <p className="mt-2 text-xs theme-muted">Prerequisite: {index === 0 ? "none" : availablePath[index - 1]?.title}</p>
                </Link>
              ))}
              <article className="rounded-md border theme-surface p-4" aria-disabled="true">
                <span className="text-sm font-semibold theme-muted">11. Upcoming</span>
                <h3 className="mt-1 font-semibold">Heap Sort</h3>
                <p className="mt-1 text-sm theme-muted">Coming next after Heap Foundations.</p>
                <p className="mt-2 text-xs theme-muted">Prerequisite: Heap Foundations</p>
              </article>
            </div>
          </section>

          <section className="rounded-md border-2 border-[var(--accent)] theme-surface p-5">
            <h2 className="text-xl font-semibold">Start learning</h2>
            <p className="mt-2 theme-muted">Begin with a simple algorithm where every comparison and swap is easy to observe.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link className="rounded-md theme-primary px-4 py-2 font-semibold" href={progression.next?.href ?? "/learn/sorting/bubble-sort"}>
                Start with Bubble Sort
              </Link>
              <Link className="rounded-md border theme-token-border px-4 py-2 font-semibold" href="/learn/sorting">
                View all learning topics
              </Link>
            </div>
          </section>

          <LearningProgressionLinks currentId="introduction" />
        </section>
      </main>
    </LearningShell>
  );
}
