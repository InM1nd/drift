import { nextInt, type RngState } from "../engine/rng";

export interface SignalOutcomeData {
  kind: "success" | "damage";
  text: string;
  creditsDelta: number;
  damage: number;
}

interface SignalOptionBase {
  id: string;
  label: string;
  description: string;
  buttonLabel: string;
}

export type SignalOptionData =
  | (SignalOptionBase & {
      kind: "chance";
      outcomes: readonly SignalOutcomeData[];
    })
  | (SignalOptionBase & {
      kind: "leave";
      notice: string;
    });

export interface SignalEventData {
  id: string;
  code: string;
  title: string;
  description: string;
  options: readonly SignalOptionData[];
}

export type SignalOptionResolution =
  | { kind: "outcome"; outcome: SignalOutcomeData }
  | { kind: "leave"; notice: string };

export const LEGACY_SIGNAL_EVENT_ID = "signal-data-container";

export const SIGNAL_EVENTS: readonly SignalEventData[] = [
  {
    id: LEGACY_SIGNAL_EVENT_ID,
    code: "SIGNAL // UNKNOWN SOURCE",
    title: "Сигнал",
    description:
      "Обнаружен повреждённый контейнер данных. Взлом может выдать полезные кредиты — или спровоцировать защитный разряд.",
    options: [
      {
        id: "signal-data-container-hack",
        kind: "chance",
        label: "Взломать",
        description: "50% — ₡ 20 · 50% — 8 урона",
        buttonLabel: "Взломать",
        outcomes: [
          {
            kind: "success",
            text: "Данные извлечены. Контейнер выдал кредитный пакет.",
            creditsDelta: 20,
            damage: 0,
          },
          {
            kind: "damage",
            text: "Контейнер выдал защитный разряд. Корпус получил повреждение.",
            creditsDelta: 0,
            damage: 8,
          },
        ],
      },
      {
        id: "signal-data-container-leave",
        kind: "leave",
        label: "Обойти стороной",
        description: "Ничего не происходит.",
        buttonLabel: "Пропустить",
        notice: "Сигнал проигнорирован. Маршрут без изменений.",
      },
    ],
  },
  {
    id: "signal-echo-relay",
    code: "SIGNAL // ECHO RELAY",
    title: "Эхо ретранслятора",
    description:
      "Слепой ретранслятор повторяет платёжный ключ. Синхронизация может открыть резерв — или перегрузить контур.",
    options: [
      {
        id: "signal-echo-relay-sync",
        kind: "chance",
        label: "Синхронизировать",
        description: "50% — ₡ 15 · 50% — 5 урона",
        buttonLabel: "Подключиться",
        outcomes: [
          {
            kind: "success",
            text: "Ключ принят. Ретранслятор открыл малый кредитный резерв.",
            creditsDelta: 15,
            damage: 0,
          },
          {
            kind: "damage",
            text: "Контур не выдержал обратного импульса.",
            creditsDelta: 0,
            damage: 5,
          },
        ],
      },
      {
        id: "signal-echo-relay-leave",
        kind: "leave",
        label: "Отключиться",
        description: "Сохранить целостность корпуса.",
        buttonLabel: "Отключиться",
        notice: "Ретранслятор оставлен позади. Маршрут продолжен.",
      },
    ],
  },
  {
    id: "signal-orphan-payroll",
    code: "SIGNAL // ORPHAN PAYROLL",
    title: "Бесхозная платёжная ведомость",
    description:
      "Платёжный узел всё ещё принимает старые ключи. Попытка авторизации может открыть кассу — или включить защиту.",
    options: [
      {
        id: "signal-orphan-payroll-authorize",
        kind: "chance",
        label: "Подать старый ключ",
        description: "50% — ₡ 16 · 50% — 4 урона",
        buttonLabel: "Авторизовать",
        outcomes: [
          {
            kind: "success",
            text: "Ключ принят. Остаток ведомости переведён на счёт.",
            creditsDelta: 16,
            damage: 0,
          },
          {
            kind: "damage",
            text: "Узел распознал подмену и ударил по контуру.",
            creditsDelta: 0,
            damage: 4,
          },
        ],
      },
      {
        id: "signal-orphan-payroll-leave",
        kind: "leave",
        label: "Не рисковать",
        description: "Безопасный отказ: сохранить HP, не получив кредиты.",
        buttonLabel: "Отключиться",
        notice: "Платёжный узел оставлен без вмешательства.",
      },
    ],
  },
  {
    id: "signal-scrap-shrine",
    code: "SIGNAL // SCRAP SHRINE",
    title: "Алтарь металлолома",
    description:
      "Сборочный автомат предлагает доступ к накопителю. Удачный цикл откроет лом, ошибка повредит корпус.",
    options: [
      {
        id: "signal-scrap-shrine-cycle",
        kind: "chance",
        label: "Запустить разбор",
        description: "50% — ₡ 18 · 50% — 4 урона",
        buttonLabel: "Запустить",
        outcomes: [
          {
            kind: "success",
            text: "Автомат принял внешний лом и открыл полный накопитель.",
            creditsDelta: 18,
            damage: 0,
          },
          {
            kind: "damage",
            text: "Манипулятор задел корпус, а накопитель заблокировался.",
            creditsDelta: 0,
            damage: 4,
          },
        ],
      },
      {
        id: "signal-scrap-shrine-leave",
        kind: "leave",
        label: "Сохранить корпус",
        description: "Безопасный отказ: не получать лом и не терять HP.",
        buttonLabel: "Пройти мимо",
        notice: "Сборочный автомат остался в спящем режиме.",
      },
    ],
  },
  {
    id: "signal-defense-lattice",
    code: "SIGNAL // DEFENSE LATTICE",
    title: "Оборонительная решётка",
    description:
      "За активной решёткой виден кредитный буфер. Короткое окно между импульсами позволяет попытаться забрать его.",
    options: [
      {
        id: "signal-defense-lattice-dash",
        kind: "chance",
        label: "Пройти между импульсами",
        description: "50% — ₡ 22 · 50% — 7 урона",
        buttonLabel: "Рискнуть",
        outcomes: [
          {
            kind: "success",
            text: "Тайминг рассчитан верно. Буфер извлечён до нового импульса.",
            creditsDelta: 22,
            damage: 0,
          },
          {
            kind: "damage",
            text: "Решётка закрылась раньше расчёта и прожгла обшивку.",
            creditsDelta: 0,
            damage: 7,
          },
        ],
      },
      {
        id: "signal-defense-lattice-leave",
        kind: "leave",
        label: "Обойти решётку",
        description: "Безопасный отказ: сохранить HP, оставив буфер.",
        buttonLabel: "Обойти",
        notice: "Маршрут проложен в обход оборонительной решётки.",
      },
    ],
  },
  {
    id: "signal-pulse-well",
    code: "SIGNAL // PULSE WELL",
    title: "Импульсный колодец",
    description:
      "Слабый энергетический колодец удерживает малый кредитный пакет. Низкая мощность снижает и награду, и риск.",
    options: [
      {
        id: "signal-pulse-well-extract",
        kind: "chance",
        label: "Извлечь пакет",
        description: "50% — ₡ 12 · 50% — 3 урона",
        buttonLabel: "Извлечь",
        outcomes: [
          {
            kind: "success",
            text: "Импульс погас. Пакет извлечён без повреждений.",
            creditsDelta: 12,
            damage: 0,
          },
          {
            kind: "damage",
            text: "Остаточный импульс прошёл по корпусу.",
            creditsDelta: 0,
            damage: 3,
          },
        ],
      },
      {
        id: "signal-pulse-well-leave",
        kind: "leave",
        label: "Не подключаться",
        description: "Безопасный отказ: нулевая награда и нулевой урон.",
        buttonLabel: "Пропустить",
        notice: "Импульсный колодец остался нетронутым.",
      },
    ],
  },
  {
    id: "signal-ghost-market",
    code: "SIGNAL // GHOST MARKET",
    title: "Призрачный рынок",
    description:
      "Автоторговец обещает крупный бесхозный депозит. Его повреждённый шлюз может вместо перевода ударить по корпусу.",
    options: [
      {
        id: "signal-ghost-market-claim",
        kind: "chance",
        label: "Запросить депозит",
        description: "50% — ₡ 30 · 50% — 9 урона",
        buttonLabel: "Подтвердить",
        outcomes: [
          {
            kind: "success",
            text: "Автоторговец подтвердил запрос и выдал депозит.",
            creditsDelta: 30,
            damage: 0,
          },
          {
            kind: "damage",
            text: "Шлюз сорвался в защитный цикл и перегрузил корпус.",
            creditsDelta: 0,
            damage: 9,
          },
        ],
      },
      {
        id: "signal-ghost-market-leave",
        kind: "leave",
        label: "Отклонить сделку",
        description: "Безопасный отказ: сохранить HP, отказавшись от крупной награды.",
        buttonLabel: "Отклонить",
        notice: "Запрос рынка отклонён без последствий.",
      },
    ],
  },
  {
    id: "signal-black-box",
    code: "SIGNAL // BLACK BOX",
    title: "Чёрный ящик",
    description:
      "Память погибшего рейдера содержит три повреждённых сектора: главный архив, резерв и ловушку стирания.",
    options: [
      {
        id: "signal-black-box-decrypt",
        kind: "chance",
        label: "Расшифровать сектор",
        description: "1/3 — ₡ 36 · 1/3 — ₡ 14 · 1/3 — 10 урона",
        buttonLabel: "Расшифровать",
        outcomes: [
          {
            kind: "success",
            text: "Открыт главный архив с полным кредитным слепком.",
            creditsDelta: 36,
            damage: 0,
          },
          {
            kind: "success",
            text: "Главный архив разрушен, но резервный сектор уцелел.",
            creditsDelta: 14,
            damage: 0,
          },
          {
            kind: "damage",
            text: "Ловушка стирания отправила разряд по подключённому контуру.",
            creditsDelta: 0,
            damage: 10,
          },
        ],
      },
      {
        id: "signal-black-box-leave",
        kind: "leave",
        label: "Не подключать",
        description: "Безопасный отказ: сохранить HP и оставить архив.",
        buttonLabel: "Оставить",
        notice: "Чёрный ящик оставлен без расшифровки.",
      },
    ],
  },
];

export function getSignalEventById(id: string | null | undefined): SignalEventData {
  return SIGNAL_EVENTS.find((event) => event.id === id) ?? SIGNAL_EVENTS[0];
}

export function resolveSignalOption(
  event: SignalEventData,
  optionId: string,
  rng: RngState,
): SignalOptionResolution {
  const option = event.options.find((candidate) => candidate.id === optionId);
  if (!option) throw new Error(`Неизвестный вариант события: ${optionId}`);
  if (option.kind === "leave") return { kind: "leave", notice: option.notice };
  if (option.outcomes.length === 0) throw new Error(`У варианта события нет исходов: ${optionId}`);
  return {
    kind: "outcome",
    outcome: { ...option.outcomes[nextInt(rng, option.outcomes.length)] },
  };
}
