import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeControl } from "../features/theme/theme-control";
import { ThemeProvider } from "../features/theme/theme-provider";
import { RecursionLesson } from "../features/recursion/recursion-lesson";

async function advance(times: number, user: ReturnType<typeof userEvent.setup>) {
  for (let index = 0; index < times; index += 1) {
    await user.click(screen.getByRole("button", { name: "Next" }));
  }
}

describe("RecursionLesson", () => {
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
  });

  it("renders grouped navigation, stack frames, source sync, and completion", async () => {
    const user = userEvent.setup();
    render(<RecursionLesson />);

    expect(screen.getByRole("heading", { name: "Recursion Foundations" })).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Learning navigation" });
    expect(within(nav).getByRole("link", { name: /Recursion Foundations/ })).toHaveAttribute("href", "/learn/fundamentals/recursion");
    expect(screen.queryByRole("heading", { name: "Practice" })).not.toBeInTheDocument();

    await advance(2, user);
    expect(screen.getAllByTestId("stack-frame")[0]).toHaveTextContent("factorial(4)");
    expect(screen.getByTestId("recursion-counters")).toHaveTextContent("Total calls");

    await user.click(screen.getByRole("tab", { name: "Python" }));
    expect(screen.getByRole("tab", { name: "Python" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("active-source-line")).toHaveTextContent("def factorial");

    for (let index = 0; index < 80; index += 1) {
      if (screen.getByTestId("playback-status").textContent === "Complete") break;
      await user.click(screen.getByRole("button", { name: "Next" }));
    }
    expect(screen.getByTestId("playback-status")).toHaveTextContent("Complete");
    expect(screen.getByTestId("empty-stack")).toHaveTextContent("empty");
    expect(screen.getByTestId("recursion-counters")).toHaveTextContent("Maximum stack depth");
    expect(screen.getByTestId("recursion-counters")).toHaveTextContent("4");
  });

  it("validates input and preserves state through theme changes", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeControl />
        <RecursionLesson />
      </ThemeProvider>,
    );

    await user.clear(screen.getByLabelText("Factorial input n"));
    await user.type(screen.getByLabelText("Factorial input n"), "9");
    await user.click(screen.getByRole("button", { name: "Generate trace" }));
    expect(screen.getByRole("alert")).toHaveTextContent("0 through 8");

    await user.clear(screen.getByLabelText("Factorial input n"));
    await user.type(screen.getByLabelText("Factorial input n"), "4");
    await user.click(screen.getByRole("button", { name: "Generate trace" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText(/Trace step 1 of/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Change appearance/ }));
    await user.click(screen.getByRole("menuitemradio", { name: /Dark/ }));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(screen.getByText(/Trace step 1 of/)).toBeInTheDocument();
  });
});
