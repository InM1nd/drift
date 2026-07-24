import { describe, expect, it } from "vitest";
import { MAX_INJECTORS, useRunStore } from "./runStore";
import { useMetaStore } from "./metaStore";
import { MODULES } from "../data/modules";
import { INJECTORS } from "../data/injectors";
import { LEGACY_SIGNAL_EVENT_ID, SIGNAL_EVENTS } from "../data/events";
import { createInitialCombatState } from "../engine/combatState";
import { createRng } from "../engine/rng";
import type { MapNodeType } from "../types";

/** Карта теперь генерируется за забег (Milestone B) — ids не фиксированы, ищем узел по типу. */
function nodeIdOfType(type: MapNodeType): string {
  const node = useRunStore.getState().mapNodes.find((n) => n.type === type);
  if (!node) throw new Error(`Нет узла типа ${type} в сгенерированной карте`);
  return node.id;
}

describe("runStore — Модули (docs/05-items.md)", () => {
  it("победа над Стражем (элитой) выдаёт случайный ещё не полученный Модуль", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({ currentNodeId: nodeIdOfType("elite") });
    useRunStore.getState().resolveCombat("victory", 70, 0);

    const state = useRunStore.getState();
    expect(state.ownedModuleIds.length).toBe(1);
    expect(MODULES.some((m) => m.id === state.ownedModuleIds[0])).toBe(true);
    expect(state.pendingModuleId).toBe(state.ownedModuleIds[0]);
  });

  it("если все Модули уже получены, повторная победа над элитой не выдаёт дубликат", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({ currentNodeId: nodeIdOfType("elite"), ownedModuleIds: MODULES.map((m) => m.id) });
    useRunStore.getState().resolveCombat("victory", 70, 0);

    const state = useRunStore.getState();
    expect(state.ownedModuleIds.length).toBe(MODULES.length);
    expect(state.pendingModuleId).toBeNull();
  });

  it("обычный Отсек не выдаёт Модуль", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({ currentNodeId: nodeIdOfType("compartment") });
    useRunStore.getState().resolveCombat("victory", 70, 0);
    expect(useRunStore.getState().ownedModuleIds).toEqual([]);
  });

  it("Боевой рекордер: Форсаж переносится в carriedOverdrive только если Модуль получен", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({ currentNodeId: nodeIdOfType("compartment"), ownedModuleIds: ["combat-recorder"] });
    useRunStore.getState().resolveCombat("victory", 70, 4);
    expect(useRunStore.getState().carriedOverdrive).toBe(4);
  });

  it("без Боевого рекордера Форсаж не переносится между боями", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({ currentNodeId: nodeIdOfType("compartment") });
    useRunStore.getState().resolveCombat("victory", 70, 4);
    expect(useRunStore.getState().carriedOverdrive).toBe(0);
  });
});

describe("runStore — Инъекторы (docs/05-items.md)", () => {
  // Дроп теперь шанс, не гарантия (см. lootRolls.test.ts) — перебираем сиды,
  // пока не встретим успешный, и проверяем инварианты именно на нём.
  it("победа над боем может выдать случайный Инъектор, пока есть свободный слот", () => {
    let granted = false;
    for (let seed = 0; seed < 50 && !granted; seed++) {
      useRunStore.getState().startNewRun();
      useRunStore.setState({ currentNodeId: nodeIdOfType("compartment"), rng: createRng(seed) });
      useRunStore.getState().resolveCombat("victory", 70, 0);
      const state = useRunStore.getState();
      if (state.injectorIds.length === 1) {
        granted = true;
        expect(INJECTORS.some((i) => i.id === state.injectorIds[0])).toBe(true);
        expect(state.pendingInjectorId).toBe(state.injectorIds[0]);
      }
    }
    expect(granted).toBe(true);
  });

  it("инвентарь не растёт сверх MAX_INJECTORS", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({
      currentNodeId: nodeIdOfType("compartment"),
      injectorIds: Array(MAX_INJECTORS).fill(INJECTORS[0].id),
    });
    useRunStore.getState().resolveCombat("victory", 70, 0);

    const state = useRunStore.getState();
    expect(state.injectorIds.length).toBe(MAX_INJECTORS);
    expect(state.pendingInjectorId).toBeNull();
  });

  it("updateActiveCombat зеркалит расход Инъектора из боя в инвентарь забега", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({ injectorIds: ["shield-injector", "medgel"] });
    const combat = createInitialCombatState(70, ["strike"], ["hull-turret"], 1, {
      injectorIds: ["medgel"], // как будто shield-injector уже потрачен в этом бою
    });
    useRunStore.getState().updateActiveCombat(combat);
    expect(useRunStore.getState().injectorIds).toEqual(["medgel"]);
  });
});

describe("runStore — Терминал снабжения продаёт Модули/Инъекторы (docs/06-map.md, B2.5)", () => {
  it("ассортимент включает Протоколы, один Модуль и один Инъектор при первом визите", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({ currentNodeId: nodeIdOfType("shop") });
    useRunStore.getState().enterNode();

    const offers = useRunStore.getState().shopOffers;
    expect(offers.filter((o) => o.kind === "card").length).toBe(3);
    expect(offers.filter((o) => o.kind === "module").length).toBe(1);
    expect(offers.filter((o) => o.kind === "injector").length).toBe(1);
  });

  it("покупка Модуля списывает кредиты и добавляет его в ownedModuleIds", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({ currentNodeId: nodeIdOfType("shop"), credits: 500 });
    useRunStore.getState().enterNode();
    const offer = useRunStore.getState().shopOffers.find((o) => o.kind === "module")!;
    const creditsBefore = useRunStore.getState().credits;

    useRunStore.getState().buyShopOffer(offer);

    const state = useRunStore.getState();
    expect(state.ownedModuleIds).toContain(offer.id);
    expect(state.credits).toBe(creditsBefore - offer.price);
    expect(state.shopOffers.some((o) => o.kind === "module")).toBe(false);
  });

  it("покупка Инъектора добавляет его в injectorIds", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({ currentNodeId: nodeIdOfType("shop"), credits: 500 });
    useRunStore.getState().enterNode();
    const offer = useRunStore.getState().shopOffers.find((o) => o.kind === "injector")!;

    useRunStore.getState().buyShopOffer(offer);

    expect(useRunStore.getState().injectorIds).toContain(offer.id);
  });

  it("без денег покупка не проходит", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({ currentNodeId: nodeIdOfType("shop"), credits: 0 });
    useRunStore.getState().enterNode();
    const offer = useRunStore.getState().shopOffers.find((o) => o.kind === "module")!;

    useRunStore.getState().buyShopOffer(offer);

    expect(useRunStore.getState().ownedModuleIds).toEqual([]);
    expect(useRunStore.getState().shopOffers.some((o) => o.kind === "module")).toBe(true);
  });

  it("если все Модули уже получены, Терминал не предлагает Модуль", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({ currentNodeId: nodeIdOfType("shop"), ownedModuleIds: MODULES.map((m) => m.id) });
    useRunStore.getState().enterNode();
    expect(useRunStore.getState().shopOffers.some((o) => o.kind === "module")).toBe(false);
  });

  it("если инвентарь Инъекторов полон, Терминал не предлагает Инъектор", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({
      currentNodeId: nodeIdOfType("shop"),
      injectorIds: Array(MAX_INJECTORS).fill(INJECTORS[0].id),
    });
    useRunStore.getState().enterNode();
    expect(useRunStore.getState().shopOffers.some((o) => o.kind === "injector")).toBe(false);
  });
});

describe("runStore — Уровень угрозы (docs/11-threat-level.md)", () => {
  it("startNewRun(threatLevel) сохраняет уровень и применяет дельту стартовых кредитов", () => {
    useRunStore.getState().startNewRun(4);
    expect(useRunStore.getState().threatLevel).toBe(4);
    expect(useRunStore.getState().credits).toBe(79); // 99 - 20
  });

  it("startNewRun() без аргумента — Уровень 0, кредиты и HP врагов не меняются", () => {
    useRunStore.getState().startNewRun();
    expect(useRunStore.getState().threatLevel).toBe(0);
    expect(useRunStore.getState().credits).toBe(99);
  });

  it("на высоком Уровне угрозы дроп Инъектора реже, чем на Уровне 0 (по сумме за много сидов)", () => {
    function countDrops(threatLevel: number): number {
      let drops = 0;
      for (let seed = 0; seed < 150; seed++) {
        useRunStore.getState().startNewRun(threatLevel);
        useRunStore.setState({ currentNodeId: nodeIdOfType("compartment"), rng: createRng(seed) });
        useRunStore.getState().resolveCombat("victory", 70, 0);
        if (useRunStore.getState().injectorIds.length === 1) drops++;
      }
      return drops;
    }
    expect(countDrops(5)).toBeLessThan(countDrops(0));
  });

  it("победа над боссом разблокирует Уровни угрозы в metaStore, даже если сам забег шёл на Уровне 0", () => {
    useMetaStore.setState({ threatLevelsUnlocked: false });
    useRunStore.getState().startNewRun(0);
    useRunStore.setState({ currentNodeId: nodeIdOfType("boss") });
    useRunStore.getState().resolveCombat("victory", 70, 0);
    expect(useMetaStore.getState().threatLevelsUnlocked).toBe(true);
  });

  it("поражение не разблокирует Уровни угрозы", () => {
    useMetaStore.setState({ threatLevelsUnlocked: false });
    useRunStore.getState().startNewRun(0);
    useRunStore.setState({ currentNodeId: nodeIdOfType("boss") });
    useRunStore.getState().resolveCombat("defeat", 0, 0);
    expect(useMetaStore.getState().threatLevelsUnlocked).toBe(false);
  });
});

describe("runStore — Сигнал и отложенный outcome reveal", () => {
  it("при входе выбирает строку события детерминированно и сохраняет её id", () => {
    function enterWithSeed(seed: number) {
      useRunStore.getState().startNewRun();
      const state = useRunStore.getState();
      useRunStore.setState({
        mapNodes: state.mapNodes.map((node) =>
          node.id === state.currentNodeId ? { ...node, type: "signal" } : node,
        ),
        rng: createRng(seed),
      });
      useRunStore.getState().enterNode();
      const entered = useRunStore.getState();
      return { eventId: entered.activeSignalEventId, rng: entered.rng };
    }

    const first = enterWithSeed(42);
    const replay = enterWithSeed(42);
    expect(replay).toEqual(first);
    expect(SIGNAL_EVENTS.some((event) => event.id === first.eventId)).toBe(true);
  });

  it("одинаковый seed и вариант дают одинаковый outcome", () => {
    function resolveWithSeed(seed: number) {
      useRunStore.getState().startNewRun();
      useRunStore.setState({
        screen: "event",
        activeSignalEventId: "signal-echo-relay",
        rng: createRng(seed),
      });
      useRunStore.getState().resolveSignalOption("signal-echo-relay-sync");
      const state = useRunStore.getState();
      return { outcome: state.signalOutcome, rng: state.rng };
    }

    expect(resolveWithSeed(7)).toEqual(resolveWithSeed(7));
  });

  it("legacy actions используют варианты активного echo-relay", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({
      screen: "event",
      activeSignalEventId: "signal-echo-relay",
      rng: createRng(0),
    });
    useRunStore.getState().resolveSignalHack();
    const outcome = useRunStore.getState().signalOutcome;
    expect(
      outcome?.creditsDelta === 15 ||
        outcome?.damage === 5,
    ).toBe(true);

    useRunStore.setState({
      screen: "event",
      activeSignalEventId: "signal-echo-relay",
      signalOutcome: null,
      uiNotice: null,
    });
    useRunStore.getState().skipSignal();
    const skipped = useRunStore.getState();
    expect(skipped.screen).toBe("map");
    expect(skipped.uiNotice?.text).toBe("Ретранслятор оставлен позади. Маршрут продолжен.");
  });

  it("взлом сначала фиксирует outcome и не уводит с экрана события", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({ screen: "event", activeSignalEventId: null, rng: createRng(0) });
    useRunStore.getState().resolveSignalHack();
    const state = useRunStore.getState();
    expect(state.screen).toBe("event");
    expect(state.signalOutcome).not.toBeNull();
    expect(state.activeSignalEventId).toBeNull();
    expect(LEGACY_SIGNAL_EVENT_ID).toBe(SIGNAL_EVENTS[0].id);
  });

  it("подтверждение успешного outcome начисляет кредиты и завершает узел", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({
      screen: "event",
      signalOutcome: { kind: "success", text: "ok", creditsDelta: 20, damage: 0 },
      credits: 100,
    });
    useRunStore.getState().acknowledgeSignalOutcome();
    const state = useRunStore.getState();
    expect(state.credits).toBe(120);
    expect(state.signalOutcome).toBeNull();
    expect(state.screen).toBe("map");
  });

  it("подтверждение урона может завершить забег при летальном HP", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({
      screen: "event",
      player: { hp: 6, maxHp: 70 },
      signalOutcome: { kind: "damage", text: "boom", creditsDelta: 0, damage: 8 },
    });
    useRunStore.getState().acknowledgeSignalOutcome();
    const state = useRunStore.getState();
    expect(state.screen).toBe("runEnd");
    expect(state.runOutcome).toBe("defeat");
    expect(state.signalOutcome).toBeNull();
  });

  it("обход по-прежнему сразу завершает событие", () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState({ screen: "event", activeSignalEventId: null });
    useRunStore.getState().skipSignal();
    const state = useRunStore.getState();
    expect(state.screen).toBe("map");
    expect(state.activeSignalEventId).toBeNull();
    expect(state.signalOutcome).toBeNull();
  });
});
