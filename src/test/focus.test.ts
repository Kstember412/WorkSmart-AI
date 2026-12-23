import { describe, expect, it } from "vitest";
import { pickFocus, type ScheduleItem } from "@/lib/tools";

const item = (task: string, priority: ScheduleItem["priority"]): ScheduleItem => ({
  time: "09:00 – 10:00",
  task,
  priority,
  notes: "",
});

describe("Today's Focus", () => {
  it("shows the high-priority items of the plan, at most three", () => {
    const plan = [item("a", "Low"), item("b", "High"), item("c", "High"), item("d", "High"), item("e", "High")];
    expect(pickFocus(plan).map((i) => i.task)).toEqual(["b", "c", "d"]);
  });

  it("falls back to the first items when nothing is high priority", () => {
    expect(pickFocus([item("a", "Low"), item("b", "Medium")]).map((i) => i.task)).toEqual(["a", "b"]);
  });
});
