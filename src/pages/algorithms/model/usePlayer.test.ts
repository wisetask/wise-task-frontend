// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, ref } from "vue";
import { runBfs, runDijkstra, runMaxFlow, type Trace } from "@/entities/graph";
import { flowExample, weightedExample } from "../lib/examples";
import { RIGHT_PAUSE, usePlayer } from "./usePlayer";

function startTrying(trace: Trace, question: string) {
  let player: ReturnType<typeof usePlayer> | undefined;
  mount(
    defineComponent({
      setup() {
        player = usePlayer(ref(trace.steps));
        return () => h("div");
      },
    }),
  );
  if (player === undefined) {
    throw new Error("Проигрыватель не создан");
  }
  const position = trace.steps.findIndex((step) => step.choice?.question.includes(question));
  player.jump(position - 1);
  player.mode.value = "try";
  return player;
}

describe("answers in the try mode", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("gives another try after a wrong vertex and goes on after the right one", async () => {
    const player = startTrying(runDijkstra(weightedExample(), "v1"), "обработаем следующей");
    await vi.advanceTimersByTimeAsync(0);
    const start = player.index.value;
    const right = player.pending.value?.answers[0] ?? "";
    player.pick("v1");
    expect(player.missed.value).toBe(true);
    expect(player.answered.value).toBe(false);
    player.pick(right);
    expect(player.missed.value).toBe(false);
    expect(player.answered.value).toBe(true);
    vi.advanceTimersByTime(RIGHT_PAUSE);
    expect(player.index.value).toBe(start + 1);
  });

  it("accepts a typed number", async () => {
    const player = startTrying(runMaxFlow(flowExample(), "v1", "v6"), "На сколько");
    await vi.advanceTimersByTimeAsync(0);
    player.pick("999");
    expect(player.missed.value).toBe(true);
    player.pick(player.pending.value?.answers[0] ?? "");
    expect(player.correct.value).toBe(true);
  });

  it("collects several vertices before checking", async () => {
    const player = startTrying(runBfs(weightedExample(), "v1"), "попадут в очередь");
    await vi.advanceTimersByTimeAsync(0);
    const answers = player.pending.value?.answers ?? [];
    player.pick(answers[0]);
    expect(player.answered.value).toBe(false);
    player.submit();
    expect(player.missed.value).toBe(answers.length > 1);
    for (const id of answers.slice(1)) {
      player.pick(id);
    }
    player.submit();
    expect(player.correct.value).toBe(true);
    expect(player.answered.value).toBe(true);
  });

  it("shows the options as a hint and then checks only once", async () => {
    const player = startTrying(runDijkstra(weightedExample(), "v1"), "обработаем следующей");
    await vi.advanceTimersByTimeAsync(0);
    expect(player.direct.value).toBe(true);
    player.hint();
    expect(player.direct.value).toBe(false);
    const wrong = player.pending.value?.options.find(
      (option) => !player.pending.value?.answers.includes(option.id),
    );
    player.pick(wrong?.id ?? "");
    expect(player.answered.value).toBe(true);
    expect(player.correct.value).toBe(false);
  });
});
