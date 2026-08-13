import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeControl } from "../features/theme/theme-control";
import { ThemeProvider } from "../features/theme/theme-provider";
import { IntroductionLesson } from "../features/introduction/introduction-lesson";

describe("IntroductionLesson", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/learn/introduction");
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
  });

  it("renders Start Here navigation, core claims, and progression", () => {
    render(<IntroductionLesson />);

    expect(screen.getByRole("heading", { name: "Introduction to Algorithms" })).toBeInTheDocument();
    const lessonNav = screen.getByRole("navigation", { name: "Learning navigation" });
    expect(within(lessonNav).getByText("Start Here")).toBeInTheDocument();
    expect(within(lessonNav).getByRole("link", { name: /Introduction/ })).toHaveAttribute("href", "/learn/introduction");

    expect(screen.getByTestId("algorithm-definition")).toHaveTextContent("finite, unambiguous sequence of steps");
    expect(screen.getByTestId("data-structure-definition")).toHaveTextContent("organizing and relating data");
    expect(screen.getByTestId("same-output-different-work")).toHaveTextContent("Correctness");
    expect(screen.getByTestId("same-output-different-work")).toHaveTextContent("Efficiency");
    expect(screen.getByTestId("complexity-introduction")).toHaveTextContent("does not mean takes n^2 seconds");
    expect(screen.getByTestId("platform-learning-model")).toHaveTextContent("Visual intuition");
    expect(screen.getByTestId("source-and-trace-onboarding")).toHaveTextContent("TypeScript, JavaScript, Python, Java");

    const progression = screen.getByRole("navigation", { name: "Learning progression" });
    expect(within(progression).queryByText("Previous")).not.toBeInTheDocument();
    expect(within(progression).getByRole("link", { name: /Next Bubble Sort/ })).toHaveAttribute("href", "/learn/sorting/bubble-sort");
    expect(screen.getAllByRole("link", { name: "Start with Bubble Sort" })[0]).toHaveAttribute("href", "/learn/sorting/bubble-sort");
  });

  it("steps through the maximum-value demonstration deterministically", async () => {
    const user = userEvent.setup();
    render(<IntroductionLesson />);

    const demo = screen.getByRole("heading", { name: "A familiar example" }).closest("article") as HTMLElement;
    expect(within(demo).getByTestId("maximum-best")).toHaveTextContent("4");
    expect(within(demo).getByTestId("maximum-decision")).toHaveTextContent("Initial maximum = 4");

    await user.click(within(demo).getByRole("button", { name: "Next" }));
    expect(within(demo).getByTestId("maximum-comparison")).toHaveTextContent("Compare 9 with current maximum 4");
    expect(within(demo).getByTestId("maximum-decision")).toHaveTextContent("New maximum = 9");
    expect(within(demo).getByTestId("maximum-best")).toHaveTextContent("9");

    await user.click(within(demo).getByRole("button", { name: "Next" }));
    expect(within(demo).getByTestId("maximum-decision")).toHaveTextContent("Keep 9");
    await user.click(within(demo).getByRole("button", { name: "Next" }));
    expect(within(demo).getByTestId("maximum-decision")).toHaveTextContent("Keep 9");
    await user.click(within(demo).getByRole("button", { name: "Next" }));
    expect(within(demo).getByTestId("maximum-decision")).toHaveTextContent("Result = 9");
    expect(within(demo).getByRole("button", { name: "Next" })).toBeDisabled();

    await user.click(within(demo).getByRole("button", { name: "Previous" }));
    expect(within(demo).getByTestId("maximum-step")).toHaveTextContent("Step 4 of 5");
    await user.click(within(demo).getByRole("button", { name: "Restart" }));
    expect(within(demo).getByTestId("maximum-best")).toHaveTextContent("4");
  });

  it("shows strategy cards, data-structure examples, learning path, and theme switching", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeControl />
        <IntroductionLesson />
      </ThemeProvider>,
    );

    const strategies = screen.getByTestId("same-problem-different-algorithms");
    for (const name of ["Bubble Sort", "Selection Sort", "Insertion Sort", "Merge Sort", "Quick Sort"]) {
      expect(within(strategies).getByText(name)).toBeInTheDocument();
    }
    expect(screen.getByTestId("data-structure-definition")).toHaveTextContent("Heap");
    expect(screen.getByTestId("data-structure-definition")).toHaveTextContent("Graph");
    expect(screen.getByTestId("learning-path")).toHaveTextContent("Heap Sort");
    expect(screen.getByTestId("learning-path")).toHaveTextContent("Coming next");
    expect(screen.getByRole("link", { name: "Open Sorting Comparison Laboratory" })).toHaveAttribute("href", "/learn/sorting/compare");

    await user.click(screen.getByRole("button", { name: /Change appearance/ }));
    await user.click(screen.getByRole("menuitemradio", { name: /Dark/ }));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(screen.getByRole("navigation", { name: "Learning navigation" })).toHaveTextContent("Start Here");
  });
});
