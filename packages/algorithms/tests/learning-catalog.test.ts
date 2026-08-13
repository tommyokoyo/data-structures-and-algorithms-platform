import { describe, expect, it } from "vitest";
import { createLearningProgression, learningNavigationGroups } from "../src";

describe("learning catalog", () => {
  it("groups Introduction under Start Here, recursion under Fundamentals, and sorting algorithms under Sorting", () => {
    const startHere = learningNavigationGroups.find((group) => group.id === "start-here");
    const fundamentals = learningNavigationGroups.find((group) => group.id === "fundamentals");
    const sorting = learningNavigationGroups.find((group) => group.id === "sorting");

    expect(learningNavigationGroups.map((group) => group.title)).toEqual([
      "Start Here",
      "Fundamentals",
      "Data Structures",
      "Sorting",
    ]);
    expect(startHere?.items.map((item) => item.title)).toEqual(["Introduction"]);
    expect(startHere?.items[0]?.href).toBe("/learn/introduction");
    expect(fundamentals?.items.map((item) => item.title)).toEqual(["Recursion Foundations"]);
    expect(sorting?.items.map((item) => item.title)).toEqual([
      "Bubble Sort",
      "Selection Sort",
      "Insertion Sort",
      "Merge Sort",
      "Quick Sort",
      "Compare Algorithms",
    ]);
    expect(learningNavigationGroups.find((group) => group.id === "data-structures")?.items.map((item) => item.title)).toEqual([
      "Heap Foundations",
    ]);
    expect(fundamentals?.items[0]?.href).toBe("/learn/fundamentals/recursion");
  });

  it("uses sorting-to-recursion progression order", () => {
    expect(createLearningProgression("introduction").previous).toBeUndefined();
    expect(createLearningProgression("introduction").next?.id).toBe("bubble-sort");
    expect(createLearningProgression("bubble-sort").previous?.id).toBe("introduction");
    expect(createLearningProgression("bubble-sort").next?.id).toBe("selection-sort");
    expect(createLearningProgression("selection-sort").next?.id).toBe("insertion-sort");
    expect(createLearningProgression("insertion-sort").next?.id).toBe("recursion");
    expect(createLearningProgression("recursion").next?.id).toBe("merge-sort");
    expect(createLearningProgression("recursion").previous?.id).toBe("insertion-sort");
    expect(createLearningProgression("merge-sort").previous?.id).toBe("recursion");
    expect(createLearningProgression("merge-sort").next?.id).toBe("quick-sort");
    expect(createLearningProgression("quick-sort").previous?.id).toBe("merge-sort");
    expect(createLearningProgression("quick-sort").next?.id).toBe("sorting-comparison");
    expect(createLearningProgression("sorting-comparison").previous?.id).toBe("quick-sort");
    expect(createLearningProgression("sorting-comparison").next?.id).toBe("heap-foundations");
    expect(createLearningProgression("heap-foundations").previous?.id).toBe("sorting-comparison");
    expect(createLearningProgression("heap-foundations").next).toBeUndefined();
  });
});
