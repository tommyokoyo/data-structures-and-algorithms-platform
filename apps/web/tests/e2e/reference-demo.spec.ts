import { expect, test, type Page } from "@playwright/test";

test.setTimeout(90_000);

async function next(page: Page, count: number) {
  for (let index = 0; index < count; index += 1) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
  }
}

async function nextUntilPrediction(page: Page, maxSteps = 120) {
  for (let index = 0; index < maxSteps; index += 1) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
    if (await page.getByText("Prediction pause").isVisible()) {
      return;
    }
  }
  throw new Error("Prediction pause did not appear.");
}

async function answerActivePrediction(page: Page) {
  const prediction = page.getByLabel("Prediction pause");
  const buttons = prediction.getByRole("button");
  const count = await buttons.count();
  for (let index = 0; index < count; index += 1) {
    const button = buttons.nth(index);
    const label = await button.textContent();
    if (label && !["Submit", "Skip", "Continue"].includes(label.trim())) {
      await button.click();
      break;
    }
  }
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(prediction.getByRole("status")).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}

async function openAppearanceMenu(page: Page) {
  await page.getByRole("button", { name: /Change appearance/ }).evaluate((button) => {
    button.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  });
}

async function nextUntilComplete(page: Page, maxSteps = 200) {
  for (let index = 0; index < maxSteps; index += 1) {
    if ((await page.getByTestId("playback-status").textContent())?.trim() === "Complete") {
      return;
    }
    await page.getByRole("button", { name: "Next", exact: true }).click();
  }
  throw new Error("Playback did not complete.");
}

test("bubble sort learner journey", async ({ page }) => {
  await page.goto("/learn/sorting/bubble-sort");
  await page.getByLabel("Array input").fill("4, 1, 3, 2");
  await page.getByRole("button", { name: "Generate trace", exact: true }).click();
  await expect(page.getByTestId("array-value-0")).toContainText("4");
  await expect(page.getByTestId("array-value-1")).toContainText("1");
  await expect(page.getByTestId("array-value-2")).toContainText("3");
  await expect(page.getByTestId("array-value-3")).toContainText("2");

  await expect(page.getByTestId("action-title")).toContainText("Ready to begin");
  await expect(page.getByRole("tab", { name: "Pseudocode" })).toHaveAttribute("aria-selected", "true");
  await next(page, 5);
  await expect(page.getByTestId("action-title")).toContainText("Comparing 4 and 1");
  await expect(page.getByTestId("active-source-line")).toContainText("compare the left and right values");
  await page.getByRole("tab", { name: "TypeScript" }).click();
  await expect(page.getByTestId("active-source-line")).toContainText("if (values[index] > values[index + 1])");
  await page.getByRole("tab", { name: "JavaScript" }).click();
  await expect(page.getByTestId("active-source-line")).toContainText("if (values[index] > values[index + 1])");
  await page.getByRole("tab", { name: "Python" }).click();
  await expect(page.getByTestId("active-source-line")).toContainText("if values[index] > values[index + 1]:");
  await page.getByRole("tab", { name: "Java", exact: true }).click();
  await expect(page.getByTestId("active-source-line")).toContainText("if (values[index] > values[index + 1])");
  await next(page, 1);
  await expect(page.getByTestId("active-source-line").first()).toContainText("temporary");
  await page.getByRole("button", { name: "Previous", exact: true }).click();
  await expect(page.getByTestId("active-source-line")).toContainText("if (values[index] > values[index + 1])");
  await expect(page.getByText("COMPARE_VALUES")).toHaveCount(0);
  await expect(page.getByText("compare-adjacent")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Practice" })).toHaveCount(0);

  await nextUntilComplete(page);
  await expect(page.getByTestId("playback-status")).toHaveText("Complete");
  await expect(page.getByTestId("run-metrics")).toContainText("Actual comparisons");
  await expect(page.getByTestId("array-value-0")).toContainText("1");
  await expect(page.getByTestId("array-value-3")).toContainText("4");
});

test("introduction onboarding journey", async ({ page }) => {
  await page.goto("/learn/introduction");
  const lessonNav = page.getByRole("navigation", { name: "Learning navigation" });
  await expect(lessonNav).toContainText("Start Here");
  await expect(lessonNav.getByRole("link", { name: /Introduction/ })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Introduction to Algorithms" })).toBeVisible();

  const demo = page.getByTestId("maximum-demo");
  await demo.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByTestId("maximum-decision")).toContainText("New maximum = 9");
  await demo.getByRole("button", { name: "Next", exact: true }).click();
  await demo.getByRole("button", { name: "Next", exact: true }).click();
  await demo.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByTestId("maximum-decision")).toContainText("Result = 9");

  const strategies = page.getByTestId("same-problem-different-algorithms");
  for (const name of ["Bubble Sort", "Selection Sort", "Insertion Sort", "Merge Sort", "Quick Sort"]) {
    await expect(strategies).toContainText(name);
  }
  await expect(page.getByTestId("data-structure-definition")).toContainText("Heap");
  await expect(page.getByTestId("data-structure-definition")).toContainText("Graph");
  await expect(page.getByTestId("complexity-introduction")).toContainText("O(n^2)");
  await expect(page.getByTestId("platform-learning-model")).toContainText("Prediction");
  await expect(page.getByTestId("source-and-trace-onboarding")).toContainText("Pseudocode");

  await page.getByRole("link", { name: "Open Sorting Comparison Laboratory" }).click();
  await expect(page).toHaveURL(/\/learn\/sorting\/compare/);
  await expect(page.getByRole("heading", { name: "Sorting Comparison Laboratory" })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/learn\/introduction/);
  await page.getByRole("link", { name: "Start with Bubble Sort" }).first().click();
  await expect(page).toHaveURL(/\/learn\/sorting\/bubble-sort/);
  await expect(page.getByRole("heading", { name: "Bubble Sort", exact: true })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Learning progression" }).getByRole("link", { name: /Previous\s+Introduction/ })).toBeVisible();

  await openAppearanceMenu(page);
  await page.getByRole("menuitemradio", { name: /Dark/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("navigation", { name: "Learning navigation" })).toContainText("Start Here");

  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/learn/introduction");
  await page.getByRole("button", { name: /Menu/ }).click();
  const drawer = page.getByRole("dialog", { name: "Learning navigation drawer" });
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText("Start Here");
  await expect(drawer.getByRole("link", { name: /Introduction/ })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Close navigation" }).click();
  await expect(drawer).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});

test("guided prediction journey", async ({ page }) => {
  await page.goto("/learn/sorting/bubble-sort");
  await page.getByLabel("Guided prediction mode").check();
  await expect(page.getByTestId("guided-progress")).toContainText("0 of 4 completed");
  for (let checkpoint = 1; checkpoint <= 4; checkpoint += 1) {
    await nextUntilPrediction(page, 240);
    await answerActivePrediction(page);
    await expect(page.getByTestId("guided-progress")).toContainText(`${checkpoint} of 4 completed`);
  }
  await expect(page.getByText("Prediction pause")).toHaveCount(0);
  await page.getByRole("button", { name: "Restart", exact: true }).click();
  await expect(page.getByTestId("playback-status")).toHaveText("Ready");
  await expect(page.getByTestId("guided-progress")).toContainText("0 of 4 completed");
});

test("selection sort learner journey", async ({ page }) => {
  await page.goto("/learn/sorting");
  await page.getByRole("link", { name: /Selection Sort/ }).click();
  await expect(page).toHaveURL(/\/learn\/sorting\/selection-sort/);
  await expect(page.getByRole("heading", { name: "Selection Sort", exact: true })).toBeVisible();

  await page.getByLabel("Array input").fill("8, 3, 5, 4, 7, 6, 1, 2");
  await page.getByRole("button", { name: "Generate trace", exact: true }).click();
  await page.getByLabel("Guided prediction mode").check();
  await expect(page.getByTestId("guided-progress")).toContainText("0 of 4 completed");

  await nextUntilPrediction(page);
  await answerActivePrediction(page);
  await expect(page.getByTestId("guided-progress")).toContainText("1 of 4 completed");

  for (let index = 0; index < 30; index += 1) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
    if (await page.getByText("minimum").first().isVisible()) {
      break;
    }
  }
  await expect(page.getByText("minimum").first()).toBeVisible();

  await page.getByRole("tab", { name: "Python" }).click();
  await expect(page.getByRole("tab", { name: "Python" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("source-highlight")).toBeVisible();

  await nextUntilPrediction(page);
  await answerActivePrediction(page);
  await expect(page.getByTestId("guided-progress")).toContainText("2 of 4 completed");
  await nextUntilPrediction(page);
  await answerActivePrediction(page);
  await expect(page.getByTestId("guided-progress")).toContainText("3 of 4 completed");
  await nextUntilPrediction(page);
  await answerActivePrediction(page);
  await expect(page.getByTestId("guided-progress")).toContainText("4 of 4 completed");

  await nextUntilComplete(page);
  await expect(page.getByTestId("playback-status")).toHaveText("Complete");
  await expect(page.getByTestId("array-value-0")).toContainText("1");
  await expect(page.getByTestId("array-value-7")).toContainText("8");
  await expect(page.getByTestId("array-value-7")).toContainText("finalized");
  await expect(page.getByTestId("run-metrics")).toContainText("Expected comparisons");
  await expect(page.getByTestId("run-metrics")).toContainText("28");
  await expect(page.getByTestId("run-metrics")).toContainText("Writes");
  await expect(page.getByTestId("run-metrics")).toContainText("Completed passes");

  await page.getByRole("button", { name: "Restart", exact: true }).click();
  await expect(page.getByTestId("guided-progress")).toContainText("0 of 4 completed");
});

test("v1.5 grouped navigation theme recursion and insertion sort journey", async ({ page }) => {
  await page.goto("/learn/sorting");
  await page.getByRole("link", { name: /Bubble Sort/ }).click();
  await expect(page).toHaveURL(/\/learn\/sorting\/bubble-sort/);

  await expect(page.getByRole("navigation", { name: "Learning navigation" })).toBeVisible();
  await page.getByRole("navigation", { name: "Learning navigation" }).getByRole("link", { name: /Selection Sort/ }).click();
  await expect(page).toHaveURL(/\/learn\/sorting\/selection-sort/);

  await page.getByRole("navigation", { name: "Learning progression" }).getByRole("link", { name: /Next\s+Insertion Sort/ }).click();
  await expect(page).toHaveURL(/\/learn\/sorting\/insertion-sort/);
  await expect(page.getByRole("link", { name: /Insertion Sort/ }).first()).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("link", { name: /Next\s+Recursion Foundations/ })).toBeVisible();

  await openAppearanceMenu(page);
  await page.getByRole("menuitemradio", { name: /Dark/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.getByRole("navigation", { name: "Learning navigation" }).getByRole("link", { name: /Recursion Foundations/ }).click();
  await expect(page).toHaveURL(/\/learn\/fundamentals\/recursion/);
  await expect(page.getByRole("heading", { name: "Recursion Foundations", exact: true })).toBeVisible();
  await page.getByLabel("Factorial input n").fill("4");
  await page.getByRole("button", { name: "Generate trace", exact: true }).click();
  await page.getByLabel("Guided prediction mode").check();
  await nextUntilPrediction(page);
  await answerActivePrediction(page);
  await expect(page.getByTestId("guided-progress")).toContainText("1 of 4 completed");
  for (let index = 0; index < 40; index += 1) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
    if (await page.getByTestId("empty-stack").isVisible()) {
      break;
    }
  }
  await expect(page.getByTestId("empty-stack")).toBeVisible();
  await expect(page.getByTestId("recursion-counters")).toContainText("Maximum stack depth");
  await page.getByRole("tab", { name: "Python" }).click();
  await expect(page.getByRole("tab", { name: "Python" })).toHaveAttribute("aria-selected", "true");

  await page.getByRole("navigation", { name: "Learning progression" }).getByRole("link", { name: /Previous\s+Insertion Sort/ }).click();
  await expect(page).toHaveURL(/\/learn\/sorting\/insertion-sort/);

  await page.getByLabel("Array input").fill("8, 3, 5, 4, 7, 6, 1, 2");
  await page.getByRole("button", { name: "Generate trace", exact: true }).click();
  await page.getByLabel("Guided prediction mode").check();
  await nextUntilPrediction(page);
  await answerActivePrediction(page);
  await expect(page.getByTestId("guided-progress")).toContainText("1 of 4 completed");

  for (let index = 0; index < 30; index += 1) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
    if (await page.getByText("Saved key:").isVisible()) {
      break;
    }
  }
  await expect(page.getByText("Saved key:")).toBeVisible();
  await expect(page.getByText(/current key|shifting|insert here/i).first()).toBeVisible();

  await page.getByRole("tab", { name: "Java", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Java", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("source-highlight")).toBeVisible();

  for (let checkpoint = 2; checkpoint <= 4; checkpoint += 1) {
    await nextUntilPrediction(page);
    await answerActivePrediction(page);
    await expect(page.getByTestId("guided-progress")).toContainText(`${checkpoint} of 4 completed`);
  }

  await nextUntilComplete(page, 260);
  await expect(page.getByTestId("playback-status")).toHaveText("Complete");
  await expect(page.getByTestId("array-value-0")).toContainText("1");
  await expect(page.getByTestId("array-value-7")).toContainText("8");
  await expect(page.getByTestId("run-metrics")).toContainText("Shifts");
  await expect(page.getByTestId("run-metrics")).toContainText("Key placements");

  await openAppearanceMenu(page);
  await page.getByRole("menuitemradio", { name: /Light/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByTestId("playback-status")).toHaveText("Complete");
  await expect(page.getByRole("tab", { name: "Java", exact: true })).toHaveAttribute("aria-selected", "true");

  await page.getByRole("navigation", { name: "Learning progression" }).getByRole("link", { name: /Previous\s+Selection Sort/ }).click();
  await expect(page).toHaveURL(/\/learn\/sorting\/selection-sort/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("merge sort divide-and-conquer learner journey", async ({ page }) => {
  await page.goto("/learn/fundamentals/recursion");
  await page.getByRole("navigation", { name: "Learning progression" }).getByRole("link", { name: /Next\s+Merge Sort/ }).click();
  await expect(page).toHaveURL(/\/learn\/sorting\/merge-sort/);
  await expect(page.getByRole("link", { name: /Merge Sort/ }).first()).toHaveAttribute("aria-current", "page");

  await page.getByLabel("Array input").fill("8, 3, 5, 4, 7, 6, 1, 2");
  await page.getByRole("button", { name: "Generate trace", exact: true }).click();
  await page.getByLabel("Guided prediction mode").check();
  await expect(page.getByTestId("guided-progress")).toContainText("0 of 4 completed");

  await nextUntilPrediction(page);
  await answerActivePrediction(page);
  await expect(page.getByTestId("guided-progress")).toContainText("1 of 4 completed");

  for (let index = 0; index < 40; index += 1) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
    if ((await page.getByTestId("stack-frame").count()) >= 3) {
      break;
    }
  }
  await expect(page.getByTestId("call-stack")).toContainText("mergeSort");
  await expect(page.getByTestId("recursion-tree")).toContainText("[0..7]");

  await nextUntilPrediction(page, 160);
  await answerActivePrediction(page);
  await expect(page.getByTestId("guided-progress")).toContainText("2 of 4 completed");

  for (let index = 0; index < 120; index += 1) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
    if (await page.getByTestId("merge-workspace").getByText("Selected:").isVisible()) {
      const text = await page.getByTestId("merge-workspace").textContent();
      if (text && !text.includes("Selected: not set")) break;
    }
  }
  await expect(page.getByTestId("merge-workspace")).toContainText("Left sorted range");
  await expect(page.getByTestId("merge-workspace")).toContainText("Right sorted range");
  await expect(page.getByTestId("merge-workspace")).toContainText("Temporary output");

  await nextUntilPrediction(page, 220);
  await answerActivePrediction(page);
  await expect(page.getByTestId("guided-progress")).toContainText("3 of 4 completed");

  await page.getByRole("tab", { name: "TypeScript" }).click();
  await expect(page.getByRole("tab", { name: "TypeScript" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("source-highlight")).toBeVisible();

  await nextUntilPrediction(page, 260);
  await answerActivePrediction(page);
  await expect(page.getByTestId("guided-progress")).toContainText("4 of 4 completed");

  await nextUntilComplete(page, 420);
  await expect(page.getByTestId("playback-status")).toHaveText("Complete");
  await expect(page.getByTestId("array-value-0")).toContainText("1");
  await expect(page.getByTestId("array-value-7")).toContainText("8");
  await expect(page.getByTestId("empty-stack")).toBeVisible();
  await expect(page.getByTestId("recursion-tree")).toContainText("completed");
  await expect(page.getByTestId("run-metrics")).toContainText("Actual comparisons");
  await expect(page.getByTestId("run-metrics")).toContainText("Temporary writes");
  await expect(page.getByTestId("run-metrics")).toContainText("Writes");

  await openAppearanceMenu(page);
  await page.getByRole("menuitemradio", { name: /Dark/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByTestId("playback-status")).toHaveText("Complete");

  await page.setViewportSize({ width: 320, height: 720 });
  await page.getByRole("button", { name: /Menu/ }).click();
  await expect(page.getByRole("dialog", { name: "Learning navigation drawer" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Learning navigation drawer" }).getByRole("link", { name: /Merge Sort/ })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Close navigation" }).click();
  await expect(page.getByRole("dialog", { name: "Learning navigation drawer" })).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});

test("quick sort lomuto partition learner journey", async ({ page }) => {
  await page.goto("/learn/sorting/quick-sort");
  await expect(page).toHaveURL(/\/learn\/sorting\/quick-sort/);
  await expect(page.getByRole("link", { name: /Quick Sort/ }).first()).toHaveAttribute("aria-current", "page");

  await page.getByRole("button", { name: "Balanced example", exact: true }).click();
  await expect(page.getByLabel("Array input")).toHaveValue("4, 2, 6, 1, 3, 5, 7");
  await page.getByLabel("Guided prediction mode").check();
  await expect(page.getByTestId("guided-progress")).toContainText("0 of 4 completed");

  await nextUntilPrediction(page, 80);
  await answerActivePrediction(page);
  await expect(page.getByTestId("guided-progress")).toContainText("1 of 4 completed");

  for (let index = 0; index < 80; index += 1) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
    const workspace = await page.getByTestId("partition-workspace").textContent();
    if (workspace?.includes("Boundary: 0") || workspace?.includes("Boundary: 1")) break;
  }
  await expect(page.getByTestId("partition-workspace")).toContainText("Pivot");
  await expect(page.getByTestId("partition-workspace")).toContainText("Boundary");
  await expect(page.getByTestId("partition-workspace")).toContainText("Scan");
  await expect(page.getByTestId("partition-workspace")).toContainText("Lower partition");
  await expect(page.getByTestId("partition-workspace")).toContainText("Inspected greater values");

  await nextUntilPrediction(page, 160);
  await answerActivePrediction(page);
  await expect(page.getByTestId("guided-progress")).toContainText("2 of 4 completed");

  for (let index = 0; index < 120; index += 1) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
    const workspace = await page.getByTestId("partition-workspace").textContent();
    if (workspace?.includes("Finalized pivots:") && !workspace.includes("Finalized pivots: none")) break;
  }
  await expect(page.getByTestId("partition-workspace")).toContainText("Finalized pivots:");
  await expect(page.getByTestId("recursion-tree")).toContainText("[0..6]");
  await expect(page.getByTestId("call-stack")).toContainText("quickSort");

  await page.getByRole("tab", { name: "JavaScript" }).click();
  await expect(page.getByRole("tab", { name: "JavaScript" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("source-highlight")).toBeVisible();

  for (let checkpoint = 3; checkpoint <= 4; checkpoint += 1) {
    await nextUntilPrediction(page, 220);
    await answerActivePrediction(page);
    await expect(page.getByTestId("guided-progress")).toContainText(`${checkpoint} of 4 completed`);
  }

  await nextUntilComplete(page, 420);
  await expect(page.getByTestId("playback-status")).toHaveText("Complete");
  await expect(page.getByTestId("array-value-0")).toContainText("1");
  await expect(page.getByTestId("array-value-6")).toContainText("7");
  await expect(page.getByTestId("empty-stack")).toBeVisible();
  await expect(page.getByTestId("run-metrics")).toContainText("Partitions");
  await expect(page.getByTestId("run-metrics")).toContainText("Pivot placements");

  await page.getByRole("button", { name: "Already sorted", exact: true }).click();
  await expect(page.getByLabel("Array input")).toHaveValue("1, 2, 3, 4, 5, 6, 7, 8");
  await expect(page.getByTestId("run-metrics")).toContainText("Maximum recursion depth");
  await expect(page.getByText(/last-element pivot/i).first()).toBeVisible();

  await openAppearanceMenu(page);
  await page.getByRole("menuitemradio", { name: /Dark/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByText(/Trace step 0 of/)).toBeVisible();

  await page.setViewportSize({ width: 320, height: 720 });
  await page.getByRole("button", { name: /Menu/ }).click();
  await expect(page.getByRole("dialog", { name: "Learning navigation drawer" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Learning navigation drawer" }).getByRole("link", { name: /Quick Sort/ })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Close navigation" }).click();
  await expect(page.getByRole("dialog", { name: "Learning navigation drawer" })).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});

test("sorting comparison laboratory journey", async ({ page }) => {
  await page.goto("/learn/sorting");
  await page.getByRole("link", { name: /Compare Algorithms/ }).first().click();
  await expect(page).toHaveURL(/\/learn\/sorting\/compare/);
  await expect(page.getByRole("heading", { name: "Sorting Comparison Laboratory" })).toBeVisible();

  for (const name of ["Bubble Sort", "Selection Sort", "Insertion Sort", "Merge Sort", "Quick Sort"]) {
    await expect(page.getByRole("checkbox", { name })).toBeChecked();
  }

  await page.getByRole("button", { name: "Already sorted", exact: true }).click();
  await page.getByRole("button", { name: "Run comparison", exact: true }).click();
  await expect(page.getByTestId("comparison-results")).toContainText("Already sorted input");
  await expect(page.getByTestId("comparison-results")).toContainText("early exit");
  await expect(page.getByTestId("comparison-results")).toContainText("Insertion Sort");
  await expect(page.getByTestId("comparison-results")).toContainText("Merge Sort");
  await expect(page.getByTestId("comparison-results")).toContainText("Quick Sort");
  await expect(page.getByTestId("comparison-results")).toContainText("Not applicable");

  const firstQuestion = page.getByText("Reasoning check").first().locator("..");
  await firstQuestion.getByRole("button").first().click();
  await firstQuestion.getByRole("button", { name: "Submit answer" }).click();
  await expect(firstQuestion.getByRole("status")).toBeVisible();

  await page.getByRole("button", { name: "Reverse sorted", exact: true }).click();
  await page.getByRole("button", { name: "Run comparison", exact: true }).click();
  await expect(page.getByTestId("comparison-results")).toContainText("Reverse sorted input");

  await page.getByRole("checkbox", { name: "Bubble Sort" }).uncheck();
  await page.getByRole("button", { name: "Many duplicates", exact: true }).click();
  await page.getByRole("button", { name: "Run comparison", exact: true }).click();
  await expect(page.getByTestId("comparison-results")).toContainText("Duplicate-heavy numeric input");

  await page.getByRole("link", { name: "Review this run" }).nth(2).click();
  await expect(page).toHaveURL(/\/learn\/sorting\/merge-sort\?input=/);
  await expect(page.getByLabel("Array input")).toHaveValue("5, 3, 5, 2, 5, 1, 4, 5");

  await page.goBack();
  await openAppearanceMenu(page);
  await page.getByRole("menuitemradio", { name: /Dark/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByTestId("comparison-results")).toBeVisible();

  await page.setViewportSize({ width: 320, height: 720 });
  await page.getByRole("button", { name: /Menu/ }).click();
  await expect(page.getByRole("dialog", { name: "Learning navigation drawer" })).toBeVisible();
  await page.getByRole("dialog", { name: "Learning navigation drawer" }).getByRole("link", { name: /Compare Algorithms/ }).click();
  await page.getByRole("button", { name: "Small input", exact: true }).click();
  await page.getByRole("button", { name: "Run comparison", exact: true }).click();
  await expect(page.getByTestId("comparison-results")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});

test("heap foundations and priority queue learner journey", async ({ page }) => {
  await page.goto("/learn/sorting/compare");
  await page.getByRole("navigation", { name: "Learning progression" }).getByRole("link", { name: /Next\s+Heap Foundations/ }).click();
  await expect(page).toHaveURL(/\/learn\/data-structures\/heaps/);
  await expect(page.getByRole("heading", { name: "Heap Foundations" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Learning navigation" })).toContainText("Data Structures");
  await expect(page.getByRole("link", { name: /Heap Foundations/ }).first()).toHaveAttribute("aria-current", "page");

  await page.getByLabel("Custom values").fill("4, 10, 3, 5, 1, 8, 2");
  await page.getByLabel("Heap kind").selectOption("max");
  await page.getByRole("button", { name: "Build heap", exact: true }).click();
  await next(page, 53);
  await expect(page.getByTestId("heap-tree")).toContainText("10");
  await expect(page.getByTestId("index-explorer")).toContainText("Parent");
  await expect(page.getByTestId("heap-metrics")).toContainText("Valid heap");
  await expect(page.getByTestId("heap-metrics")).toContainText("Yes");

  await page.getByLabel("Insert value").fill("12");
  await page.getByRole("button", { name: "Insert", exact: true }).click();
  const question = page.getByText("Prediction").first().locator("..");
  await question.getByRole("button").first().click();
  await question.getByRole("button", { name: "Submit answer" }).click();
  await expect(question.getByRole("status")).toBeVisible();
  await next(page, 25);
  await expect(page.getByTestId("heap-tree")).toContainText("12");
  await expect(page.getByTestId("heap-metrics")).toContainText("Sift-up levels");

  await page.getByRole("button", { name: "Peek", exact: true }).click();
  await next(page, 3);
  await expect(page.getByTestId("heap-metrics")).toContainText("Peek result");
  await expect(page.getByTestId("heap-metrics")).toContainText("12");

  await page.getByRole("button", { name: "Remove root", exact: true }).click();
  await next(page, 32);
  await expect(page.getByTestId("heap-metrics")).toContainText("Removed value");
  await expect(page.getByTestId("heap-metrics")).toContainText("12");
  await expect(page.getByTestId("heap-metrics")).toContainText("Valid heap");
  await expect(page.getByTestId("heap-metrics")).toContainText("Yes");

  await page.getByLabel("Heap kind").selectOption("min");
  await page.getByRole("button", { name: "Build heap", exact: true }).click();
  await next(page, 53);
  await expect(page.getByTestId("heap-tree")).toContainText("1");
  await expect(page.getByTestId("heap-metrics")).toContainText("min");

  await page.getByRole("tab", { name: "Java", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Java", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("sift each parent down moving backward")).toBeVisible();

  await openAppearanceMenu(page);
  await page.getByRole("menuitemradio", { name: /Dark/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByTestId("heap-tree")).toContainText("1");
  await expect(page.getByRole("tab", { name: "Java", exact: true })).toHaveAttribute("aria-selected", "true");

  await page.setViewportSize({ width: 320, height: 720 });
  await page.getByRole("button", { name: /Menu/ }).click();
  const drawer = page.getByRole("dialog", { name: "Learning navigation drawer" });
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText("Data Structures");
  await expect(drawer.getByRole("link", { name: /Heap Foundations/ })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Close navigation" }).click();
  await expect(drawer).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});
