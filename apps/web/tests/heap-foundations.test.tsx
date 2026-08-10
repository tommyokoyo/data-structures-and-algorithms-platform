import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { HeapFoundationsLesson } from "../features/heap-foundations/heap-foundations-lesson";

function advanceTraceToEnd(maxSteps = 40) {
  for (let step = 0; step < maxSteps; step += 1) {
    const nextButton = screen.getByRole("button", { name: "Next" }) as HTMLButtonElement;
    if (nextButton.disabled) {
      return;
    }
    fireEvent.click(nextButton);
  }
}

describe("HeapFoundationsLesson", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/learn/data-structures/heaps");
  });

  it("renders navigation, synchronized views, explorer, metrics, source, and predictions", () => {
    render(<HeapFoundationsLesson />);

    expect(screen.getByRole("heading", { name: "Heap Foundations" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Learning navigation" })).toHaveTextContent("Data Structures");
    expect(screen.getByRole("link", { name: /Heap Foundations/ })).toHaveAttribute("href", "/learn/data-structures/heaps");
    expect(screen.queryByRole("heading", { name: "Practice" })).not.toBeInTheDocument();

    expect(screen.getByTestId("heap-tree")).toHaveTextContent("10");
    expect(screen.getByTestId("index-explorer")).toHaveTextContent("Selected index");
    expect(screen.getByTestId("heap-metrics")).toHaveTextContent("Valid heap");

    const question = screen.getAllByText("Prediction")[0]?.closest("article") as HTMLElement;
    const firstOption = within(question).getAllByRole("button").find((button) => button.textContent !== "Submit answer") as HTMLElement;
    fireEvent.click(firstOption);
    fireEvent.click(within(question).getByRole("button", { name: "Submit answer" }));
    expect(within(question).getByRole("status")).toHaveTextContent(/Correct|Not quite/);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByTestId("heap-action-title")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Custom values"), { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: "Build heap" }));
    fireEvent.change(screen.getByLabelText("Insert value"), { target: { value: "12" } });

    fireEvent.click(screen.getByRole("button", { name: "Insert" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByTestId("heap-metrics")).toHaveTextContent("Sift-up levels");

    fireEvent.click(screen.getByRole("button", { name: "Build heap" }));
    fireEvent.click(screen.getByRole("button", { name: "Peek" }));
    advanceTraceToEnd(3);
    expect(screen.getByTestId("heap-metrics")).toHaveTextContent("Peek result");
    expect(screen.getByTestId("heap-metrics")).toHaveTextContent("10");

    fireEvent.click(screen.getByRole("button", { name: "Remove root" }));
    advanceTraceToEnd(12);
    expect(screen.getByTestId("heap-metrics")).toHaveTextContent("Removed value");
    expect(screen.getByTestId("heap-metrics")).toHaveTextContent("10");

    fireEvent.click(screen.getByRole("tab", { name: "Java" }));
    expect(screen.getByRole("tab", { name: "Java" })).toHaveAttribute("aria-selected", "true");
  });

  it("switches heap kind, validates input, and builds min heaps", () => {
    render(<HeapFoundationsLesson />);

    fireEvent.change(screen.getByLabelText("Heap kind"), { target: { value: "min" } });
    expect(screen.getByTestId("heap-tree")).toHaveTextContent("1");

    fireEvent.change(screen.getByLabelText("Custom values"), { target: { value: "4, nope" } });
    fireEvent.click(screen.getByRole("button", { name: "Build heap" }));
    expect(screen.getByRole("alert")).toHaveTextContent("finite number");

    fireEvent.change(screen.getByLabelText("Custom values"), { target: { value: "4, 10, 3, 5, 1, 8, 2" } });
    fireEvent.click(screen.getByRole("button", { name: "Build heap" }));
    expect(screen.getByTestId("heap-tree")).toHaveTextContent("1");
    expect(screen.getByTestId("heap-metrics")).toHaveTextContent("min");
  });
});
