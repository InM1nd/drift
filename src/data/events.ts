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
