import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { SortingComparisonLab } from "../features/sorting-comparison/sorting-comparison-lab";

describe("SortingComparisonLab", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/learn/sorting/compare");
  });

  it("renders selected algorithms, runs presets, shows normalized metrics, insights, and questions", async () => {
    const user = userEvent.setup();
    render(<SortingComparisonLab />);

    expect(screen.getByRole("heading", { name: "Sorting Comparison Laboratory" })).toBeInTheDocument();
    for (const name of ["Bubble Sort", "Selection Sort", "Insertion Sort", "Merge Sort", "Quick Sort"]) {
      expect(screen.getByLabelText(name)).toBeChecked();
    }

    await user.click(screen.getByRole("button", { name: "Already sorted" }));
    await user.click(screen.getByRole("button", { name: "Run comparison" }));

    const results = screen.getByTestId("comparison-results");
    expect(results).toHaveTextContent("Already sorted input");
    expect(results).toHaveTextContent("Fewest comparisons on this input");
    expect(results).toHaveTextContent("Not applicable");
    expect(results).toHaveTextContent("Stable algorithms");
    expect(results).toHaveTextContent("Worst-case O(n log n) guarantee");
    expect(screen.getAllByRole("link", { name: "Review this run" })[0]).toHaveAttribute(
      "href",
      expect.stringContaining("/learn/sorting/"),
    );

    const question = screen.getAllByText("Reasoning check")[0]?.closest("article") as HTMLElement;
    const option = within(question).getAllByRole("button").find((button) => button.textContent !== "Submit answer") as HTMLElement;
    await user.click(option);
    await user.click(within(question).getByRole("button", { name: "Submit answer" }));
    expect(within(question).getByRole("status")).toHaveTextContent(/Correct|Not quite/);
  });

  it("validates minimum selected algorithms while preserving previous results", async () => {
    const user = userEvent.setup();
    render(<SortingComparisonLab />);
    expect(screen.getByTestId("comparison-results")).toBeInTheDocument();

    for (const name of ["Bubble Sort", "Selection Sort", "Insertion Sort", "Merge Sort"]) {
      await user.click(screen.getByLabelText(name));
    }
    await user.click(screen.getByRole("button", { name: "Run comparison" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Select at least two sorting algorithms");
    expect(screen.getByTestId("comparison-results")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Merge Sort"));
    await user.click(screen.getByRole("button", { name: "Many duplicates" }));
    await user.click(screen.getByRole("button", { name: "Run comparison" }));
    expect(within(screen.getByTestId("comparison-results")).getByText(/Duplicate-heavy numeric input/)).toBeInTheDocument();
  });
});
