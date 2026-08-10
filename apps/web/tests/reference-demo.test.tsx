import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeControl } from "../features/theme/theme-control";
import { ThemeProvider } from "../features/theme/theme-provider";
import { ReferenceDemo } from "../features/reference-demo/reference-demo";
import { usePlaybackStore } from "../stores/playback-store";

async function advance(times: number, user: ReturnType<typeof userEvent.setup>) {
  for (let index = 0; index < times; index += 1) {
    await user.click(screen.getByRole("button", { name: "Next" }));
  }
}

describe("ReferenceDemo", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("data-theme-preference");
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }),
    });
    usePlaybackStore.getState().setAlgorithmId("bubble-sort");
    usePlaybackStore.getState().resetInput();
  });

  it("parses custom input, uses trace-step wording, and regenerates the trace", async () => {
    const user = userEvent.setup();
    render(<ReferenceDemo />);

    const input = screen.getByLabelText("Array input");
    await user.clear(input);
    await user.type(input, "4, 1, 3, 2");
    await user.click(screen.getByRole("button", { name: "Generate trace" }));

    expect(screen.getByTestId("array-value-0")).toHaveTextContent("4");
    expect(screen.getByTestId("array-value-1")).toHaveTextContent("1");
    expect(screen.getByTestId("array-value-2")).toHaveTextContent("3");
    expect(screen.getByTestId("array-value-3")).toHaveTextContent("2");
    expect(screen.getByText(/Trace step 0 of/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows invalid input feedback while preserving the last valid trace", async () => {
    const user = userEvent.setup();
    render(<ReferenceDemo />);

    const input = screen.getByLabelText("Array input");
    await user.clear(input);
    await user.type(input, "1, nope, 3");
    await user.click(screen.getByRole("button", { name: "Generate trace" }));

    expect(screen.getByRole("alert")).toHaveTextContent("finite number");
    expect(screen.getByTestId("array-value-0")).toHaveTextContent("8");
    expect(screen.getByTestId("array-value-7")).toHaveTextContent("2");
  });

  it("hides raw enums/source IDs and shows learner-friendly current action", async () => {
    const user = userEvent.setup();
    render(<ReferenceDemo />);

    await advance(5, user);

    expect(screen.getByTestId("action-title")).toHaveTextContent("Comparing 8 and 3");
    expect(screen.queryByText("COMPARE_VALUES")).not.toBeInTheDocument();
    expect(screen.queryByText("compare-adjacent")).not.toBeInTheDocument();
    expect(screen.getByTestId("source-highlight")).toHaveTextContent("compare the left and right values");
    expect(screen.getByTestId("active-source-line")).toHaveTextContent("compare the left and right values");
  });

  it("shows pseudocode by default and toggles language views without resetting playback", async () => {
    const user = userEvent.setup();
    render(<ReferenceDemo />);

    expect(screen.getByRole("tab", { name: "Pseudocode" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Pseudocode explains the idea. Language views show the same control flow in real code.")).toBeInTheDocument();

    await advance(5, user);
    expect(screen.getByText(/Trace step 5 of/)).toBeInTheDocument();
    expect(screen.getByTestId("active-source-line")).toHaveTextContent("compare the left and right values");

    await user.click(screen.getByRole("tab", { name: "TypeScript" }));
    expect(screen.getByRole("tab", { name: "TypeScript" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(/Trace step 5 of/)).toBeInTheDocument();
    expect(screen.getByTestId("active-source-line")).toHaveTextContent("if (values[index] > values[index + 1])");
    expect(screen.getByTestId("source-highlight")).toHaveTextContent("if (values[index] > values[index + 1])");

    for (const language of ["JavaScript", "Python", "Java"]) {
      await user.click(screen.getByRole("tab", { name: language }));
      expect(screen.getByRole("tab", { name: language })).toHaveAttribute("aria-selected", "true");
      expect(screen.getByText(/Trace step 5 of/)).toBeInTheDocument();
      expect(screen.getByTestId("active-source-line")).toHaveTextContent("values[index]");
    }

    await user.click(screen.getByRole("button", { name: "Restart" }));
    expect(screen.getByRole("tab", { name: "Java" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByTestId("active-source-line")).not.toBeInTheDocument();
  });

  it("renders Selection Sort through the shared lesson shell", async () => {
    const user = userEvent.setup();
    render(<ReferenceDemo algorithmId="selection-sort" />);

    expect(await screen.findByRole("heading", { name: "Selection Sort" })).toBeInTheDocument();
    expect(screen.getByText("Find the smallest remaining value and place it next.")).toBeInTheDocument();
    await advance(3, user);
    expect(screen.getByTestId("array-value-0")).toHaveTextContent("next sorted");
    expect(screen.getByText("Current minimum:")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Python" }));
    expect(screen.getByRole("tab", { name: "Python" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("source-highlight")).toHaveTextContent("minimum_index = pass_index");
  });

  it("renders grouped learning navigation and Insertion Sort state", async () => {
    const user = userEvent.setup();
    render(<ReferenceDemo algorithmId="insertion-sort" />);

    expect(await screen.findByRole("heading", { name: "Insertion Sort" })).toBeInTheDocument();
    const lessonNav = screen.getByRole("navigation", { name: "Learning navigation" });
    expect(within(lessonNav).getByText("Fundamentals")).toBeInTheDocument();
    expect(within(lessonNav).getByRole("link", { name: /Recursion Foundations/ })).toHaveAttribute("href", "/learn/fundamentals/recursion");
    expect(within(lessonNav).getByRole("link", { name: /Bubble Sort/ })).toHaveAttribute("href", "/learn/sorting/bubble-sort");
    expect(within(lessonNav).getByRole("link", { name: /Selection Sort/ })).toHaveAttribute("href", "/learn/sorting/selection-sort");
    expect(within(lessonNav).getByRole("link", { name: /Insertion Sort/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Sorting Laboratory" })).toHaveAttribute("href", "/learn/sorting");
    expect(screen.getByRole("navigation", { name: "Learning progression" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Previous Selection Sort/ })).toHaveAttribute("href", "/learn/sorting/selection-sort");
    expect(screen.getByRole("link", { name: /Next Recursion Foundations/ })).toHaveAttribute("href", "/learn/fundamentals/recursion");

    await advance(5, user);
    expect(screen.getByText("Saved key: 3")).toBeInTheDocument();
    await advance(5, user);
    expect(screen.getAllByText(/insert here|shifting|current key/i).length).toBeGreaterThan(0);
    expect(screen.getByTestId("run-metrics")).toHaveTextContent("Shifts");
    expect(screen.getByTestId("run-metrics")).toHaveTextContent("Key placements");
  });

  it("renders Quick Sort partition workspace, recursion state, metrics, and source sync", async () => {
    const user = userEvent.setup();
    render(<ReferenceDemo algorithmId="quick-sort" />);

    expect(await screen.findByRole("heading", { name: "Quick Sort" })).toBeInTheDocument();
    const lessonNav = screen.getByRole("navigation", { name: "Learning navigation" });
    expect(within(lessonNav).getByRole("link", { name: /Quick Sort/ })).toHaveAttribute("href", "/learn/sorting/quick-sort");
    expect(screen.getByRole("link", { name: /Previous Merge Sort/ })).toHaveAttribute("href", "/learn/sorting/merge-sort");

    await advance(8, user);
    expect(screen.getByTestId("partition-workspace")).toHaveTextContent("Pivot");
    expect(screen.getByTestId("partition-workspace")).toHaveTextContent("Boundary");
    expect(screen.getByTestId("partition-workspace")).toHaveTextContent("Scan");
    expect(screen.getByTestId("recursion-tree")).toHaveTextContent("[0..7]");
    expect(screen.getByTestId("call-stack")).toHaveTextContent("quickSort");
    expect(screen.getByTestId("run-metrics")).toHaveTextContent("Partitions");
    expect(screen.getByTestId("run-metrics")).toHaveTextContent("Pivot placements");

    await user.click(screen.getByRole("tab", { name: "JavaScript" }));
    expect(screen.getByRole("tab", { name: "JavaScript" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("source-highlight")).toHaveTextContent("boundary");
  });

  it("switches and persists theme without resetting playback or source selection", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeControl />
        <ReferenceDemo algorithmId="insertion-sort" />
      </ThemeProvider>,
    );

    await advance(4, user);
    await user.click(screen.getByRole("tab", { name: "Java" }));
    expect(screen.getByText(/Trace step 4 of/)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Java" })).toHaveAttribute("aria-selected", "true");

    await user.click(screen.getByRole("button", { name: /Change appearance/ }));
    await user.click(screen.getByRole("menuitemradio", { name: /Dark/ }));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(window.localStorage.getItem("alp-theme")).toBe("dark");
    expect(screen.getByText(/Trace step 4 of/)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Java" })).toHaveAttribute("aria-selected", "true");

    await user.click(screen.getByRole("button", { name: /Change appearance/ }));
    await user.click(screen.getByRole("menuitemradio", { name: /Light/ }));
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    await user.click(screen.getByRole("button", { name: /Change appearance/ }));
    await user.click(screen.getByRole("menuitemradio", { name: /System/ }));
    expect(document.documentElement).toHaveAttribute("data-theme-preference", "system");
    expect(window.localStorage.getItem("alp-theme")).toBe("system");
  });

  it("shows learner-friendly statuses, counters, run metrics, and large-array guidance", async () => {
    const user = userEvent.setup();
    render(<ReferenceDemo />);

    expect(screen.getByTestId("playback-status")).toHaveTextContent("Ready");
    await user.click(screen.getByRole("button", { name: "Play" }));
    expect(screen.getByTestId("playback-status")).toHaveTextContent("Playing");
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByTestId("playback-status")).toHaveTextContent("Paused");
    expect(screen.getByTestId("run-metrics")).toHaveTextContent("Maximum comparisons");
    expect(screen.getByTestId("run-metrics")).toHaveTextContent("28");

    const input = screen.getByLabelText("Array input");
    await user.clear(input);
    await user.type(input, "20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9");
    await user.click(screen.getByRole("button", { name: "Generate trace" }));
    expect(screen.getByTestId("large-input-guidance")).toHaveTextContent("66 comparisons");
  });

  it("removes detached practice while keeping guided predictions available", async () => {
    render(<ReferenceDemo />);

    expect(screen.queryByRole("heading", { name: "Practice" })).not.toBeInTheDocument();
    expect(screen.queryByTestId("practice-question")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Guided prediction mode")).toBeInTheDocument();
  });

  it("pauses for guided predictions and restart clears prediction state", async () => {
    const user = userEvent.setup();
    render(<ReferenceDemo />);

    await user.click(screen.getByLabelText("Guided prediction mode"));
    expect(screen.getByTestId("guided-progress")).toHaveTextContent("0 of 4 completed");
    await advance(4, user);
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Prediction pause")).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "8 and 3" })[0]!);
    await user.click(screen.getByRole("button", { name: "Submit" }));
    expect(screen.getByRole("status")).toHaveTextContent("Correct");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.queryByText("Prediction pause")).not.toBeInTheDocument();
    expect(screen.getByTestId("guided-progress")).toHaveTextContent("1 of 4 completed");

    await user.click(screen.getByRole("button", { name: "Restart" }));
    expect(screen.getByTestId("guided-progress")).toHaveTextContent("0 of 4 completed");
    await advance(4, user);
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Prediction pause")).toBeInTheDocument();
  });
});
