import { describe, expect, it } from "vitest";
import {
  EXPERIMENT_STAGES,
  advanceStage,
  elapsedSeconds,
  isClosed,
  nextStage,
  stageProgress,
  withEvent,
  type Experiment,
  type ExperimentStage,
} from "../experiment";

const T0 = 1_700_000_000_000;

function make(overrides: Partial<Experiment> = {}): Experiment {
  return {
    id: "x-1",
    code: "EXP-001",
    title: "Test run",
    objective: "",
    reagents: [],
    stage: "planned",
    createdAt: T0,
    startedAt: null,
    closedAt: null,
    noteIds: [],
    recordHashes: [],
    events: [],
    ...overrides,
  };
}

describe("stages", () => {
  it("walks the whole rail in order", () => {
    let stage: ExperimentStage = EXPERIMENT_STAGES[0];
    const seen: ExperimentStage[] = [stage];
    for (;;) {
      const next = nextStage(stage);
      if (next === null) break;
      stage = next;
      seen.push(stage);
    }
    expect(seen).toEqual([...EXPERIMENT_STAGES]);
  });

  it("has no stage after sealed", () => {
    expect(nextStage("sealed")).toBeNull();
  });

  it("reports progress from 0 to 1", () => {
    expect(stageProgress("planned")).toBe(0);
    expect(stageProgress("sealed")).toBe(1);
    expect(stageProgress("running")).toBeCloseTo(0.5, 5);
  });

  it("treats only sealed as closed", () => {
    expect(isClosed(make({ stage: "review" }))).toBe(false);
    expect(isClosed(make({ stage: "sealed" }))).toBe(true);
  });
});

describe("advanceStage", () => {
  it("moves one stage on and logs the move", () => {
    const next = advanceStage(make(), T0);
    expect(next.stage).toBe("prep");
    expect(next.events).toHaveLength(1);
    expect(next.events[0]).toMatchObject({ kind: "stage", summary: "prep", at: T0 });
  });

  it("stamps startedAt the first time it reaches running", () => {
    const prep = advanceStage(make(), T0);
    const running = advanceStage(prep, T0 + 5000);
    expect(running.stage).toBe("running");
    expect(running.startedAt).toBe(T0 + 5000);
  });

  it("does not restamp startedAt on later stages", () => {
    const running = make({ stage: "running", startedAt: T0 });
    const review = advanceStage(running, T0 + 90_000);
    expect(review.startedAt).toBe(T0);
  });

  it("stamps closedAt when it reaches sealed", () => {
    const sealed = advanceStage(make({ stage: "review", startedAt: T0 }), T0 + 60_000);
    expect(sealed.stage).toBe("sealed");
    expect(sealed.closedAt).toBe(T0 + 60_000);
  });

  it("refuses to advance past sealed instead of logging a no-op", () => {
    const sealed = make({ stage: "sealed", closedAt: T0, events: [] });
    const again = advanceStage(sealed, T0 + 1000);
    expect(again).toBe(sealed);
    expect(again.events).toHaveLength(0);
  });

  it("never mutates the input", () => {
    const original = make();
    advanceStage(original, T0);
    expect(original.stage).toBe("planned");
    expect(original.events).toHaveLength(0);
  });
});

describe("elapsedSeconds", () => {
  it("is zero before the run starts", () => {
    expect(elapsedSeconds(make(), T0 + 999_999)).toBe(0);
  });

  it("counts from startedAt while open", () => {
    const running = make({ stage: "running", startedAt: T0 });
    expect(elapsedSeconds(running, T0 + 65_000)).toBe(65);
  });

  it("freezes at closedAt once sealed", () => {
    const sealed = make({ stage: "sealed", startedAt: T0, closedAt: T0 + 30_000 });
    expect(elapsedSeconds(sealed, T0 + 10_000_000)).toBe(30);
  });
});

describe("withEvent", () => {
  it("appends newest last", () => {
    const one = withEvent(make(), { kind: "observation", summary: "first" }, T0);
    const two = withEvent(one, { kind: "observation", summary: "second" }, T0 + 10);
    expect(two.events.map((e) => e.summary)).toEqual(["first", "second"]);
  });

  it("gives distinct ids to events logged in the same millisecond", () => {
    const one = withEvent(make(), { kind: "observation", summary: "a" }, T0);
    const two = withEvent(one, { kind: "observation", summary: "b" }, T0);
    expect(two.events[0].id).not.toBe(two.events[1].id);
  });

  it("omits detail and ref when they are not supplied", () => {
    const next = withEvent(make(), { kind: "observation", summary: "bare" }, T0);
    expect(next.events[0]).not.toHaveProperty("detail");
    expect(next.events[0]).not.toHaveProperty("ref");
  });

  it("keeps detail and ref when they are", () => {
    const next = withEvent(
      make(),
      { kind: "seal", summary: "sealed prep", detail: "abc123", ref: "abc123" },
      T0,
    );
    expect(next.events[0]).toMatchObject({ detail: "abc123", ref: "abc123" });
  });
});
