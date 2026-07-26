import { describe, expect, it } from "vitest";
import { createRng } from "../engine/rng";
import { CARDS } from "./cards";
import { ALL_ENEMIES } from "./enemies";
import { INJECTORS } from "./injectors";
import { MODULES } from "./modules";
import { resolveSignalOption, SIGNAL_EVENTS } from "./events";

const NEW_EVENT_IDS = [
  "signal-orphan-payroll",
  "signal-scrap-shrine",
  "signal-defense-lattice",
  "signal-pulse-well",
  "signal-ghost-market",
  "signal-black-box",
] as const;

describe("signal event catalog", () => {
  it("содержит восемь глобально уникальных событий с явным counterplay", () => {
    expect(SIGNAL_EVENTS).toHaveLength(8);
    expect(SIGNAL_EVENTS.slice(2).map((event) => event.id)).toEqual(NEW_EVENT_IDS);

    const signalIds = SIGNAL_EVENTS.flatMap((event) => [
      event.id,
      ...event.options.map((option) => option.id),
    ]);
    const contentIds = [
      ...CARDS.map((entry) => entry.id),
      ...ALL_ENEMIES.map((entry) => entry.id),
      ...MODULES.map((entry) => entry.id),
      ...INJECTORS.map((entry) => entry.id),
      ...signalIds,
    ];
    expect(new Set(contentIds).size).toBe(contentIds.length);

    for (const eventId of NEW_EVENT_IDS) {
      const event = SIGNAL_EVENTS.find((candidate) => candidate.id === eventId);
      const chance = event?.options.find((option) => option.kind === "chance");
      const leave = event?.options.find((option) => option.kind === "leave");
      expect(chance?.description).toMatch(/50%|1\/3/);
      expect(leave?.description).toContain("Безопасный отказ");
    }
  });

  it("одинаковые event, option и seed воспроизводят outcome и RNG cursor", () => {
    for (const event of SIGNAL_EVENTS) {
      for (const option of event.options) {
        if (option.kind !== "chance") continue;

        const firstRng = createRng(0x5eed);
        const replayRng = createRng(0x5eed);
        const first = resolveSignalOption(event, option.id, firstRng);
        const replay = resolveSignalOption(event, option.id, replayRng);

        expect({ resolution: replay, rng: replayRng }).toEqual({
          resolution: first,
          rng: firstRng,
        });
        expect(firstRng.seed).not.toBe(0x5eed);
        expect(option.outcomes).toContainEqual(
          first.kind === "outcome" ? first.outcome : undefined,
        );
      }
    }
  });
});
