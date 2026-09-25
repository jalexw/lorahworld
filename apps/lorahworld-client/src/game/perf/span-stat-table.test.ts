import { describe, expect, it } from "bun:test";
import { EventCountTable, SpanStatTable } from "./span-stat-table";

describe("SpanStatTable", () => {
  it("totals, counts and keeps the worst occurrence per label", () => {
    const table = new SpanStatTable();
    table.add("blocks.group", 2);
    table.add("blocks.group", 5);
    table.add("socket.playerMoved", 1);
    expect(table.sorted()).toEqual([
      { label: "blocks.group", ms: 7, count: 2, max_ms: 5 },
      { label: "socket.playerMoved", ms: 1, count: 1, max_ms: 1 },
    ]);
    expect(table.sorted(1)).toHaveLength(1);
  });

  it("merges another table and hands out copies", () => {
    const a = new SpanStatTable();
    const b = new SpanStatTable();
    a.add("x", 1);
    b.add("x", 3);
    b.add("y", 2);
    a.addAll(b);
    const sorted = a.sorted();
    expect(sorted).toEqual([
      { label: "x", ms: 4, count: 2, max_ms: 3 },
      { label: "y", ms: 2, count: 1, max_ms: 2 },
    ]);
    sorted[0]!.ms = 999;
    expect(a.sorted()[0]!.ms).toBe(4);
    a.clear();
    expect(a.size).toBe(0);
  });
});

describe("EventCountTable", () => {
  it("counts occurrences, most frequent first", () => {
    const table = new EventCountTable();
    table.add("socket.timeSync");
    table.add("socket.playerMoved", 3);
    table.add("socket.timeSync");
    expect(table.sorted()).toEqual([
      { label: "socket.playerMoved", count: 3 },
      { label: "socket.timeSync", count: 2 },
    ]);
  });
});
