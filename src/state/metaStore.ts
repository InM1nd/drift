import { create } from "zustand";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import { get as idbGet, set as idbSet, del as idbDel } from "idb-keyval";

// Отдельный от runStore ключ/стор: разблокировка Уровня угрозы (docs/11-threat-level.md)
// должна пережить startNewRun (тот пересоздаёт весь RunState с нуля) — здесь
// живёт то немногое, что переживает конкретный забег.
export const META_SAVE_KEY = "drift-meta-v1";

export const ONBOARDING_STEPS = [
  "inspect-intent",
  "play-untargeted-card",
  "select-targeted-card",
  "choose-target",
  "end-turn",
  "read-status",
  "choose-reward",
  "choose-route",
] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export interface OnboardingProgress {
  currentStep: OnboardingStep | null;
  completedSteps: OnboardingStep[];
  skipped: boolean;
}

interface MetaState {
  threatLevelsUnlocked: boolean;
  onboarding: OnboardingProgress;
}

interface MetaActions {
  unlockThreatLevels: () => void;
  completeOnboardingStep: (step: OnboardingStep) => void;
  skipOnboarding: () => void;
  resetOnboarding: () => void;
}

type MetaStore = MetaState & MetaActions;

export type PersistedMetaState = MetaState;

export function createInitialOnboardingProgress(): OnboardingProgress {
  return {
    currentStep: ONBOARDING_STEPS[0],
    completedSteps: [],
    skipped: false,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeOnboardingProgress(value: unknown): OnboardingProgress {
  if (!isRecord(value)) return createInitialOnboardingProgress();

  const requestedSteps = new Set(
    Array.isArray(value.completedSteps)
      ? value.completedSteps.filter(
          (step): step is OnboardingStep =>
            typeof step === "string" &&
            ONBOARDING_STEPS.includes(step as OnboardingStep),
        )
      : [],
  );
  const completedSteps: OnboardingStep[] = [];

  for (const step of ONBOARDING_STEPS) {
    if (!requestedSteps.has(step)) break;
    completedSteps.push(step);
  }

  const skipped = value.skipped === true;
  return {
    currentStep: skipped ? null : (ONBOARDING_STEPS[completedSteps.length] ?? null),
    completedSteps,
    skipped,
  };
}

export function normalizePersistedMetaState(value: unknown): PersistedMetaState {
  const persisted = isRecord(value) ? value : {};
  return {
    threatLevelsUnlocked: persisted.threatLevelsUnlocked === true,
    onboarding: normalizeOnboardingProgress(persisted.onboarding),
  };
}

export function selectPersistedMetaState(state: MetaStore): PersistedMetaState {
  return {
    threatLevelsUnlocked: state.threatLevelsUnlocked,
    onboarding: state.onboarding,
  };
}

const idbStorage: StateStorage = {
  getItem: async (name) => (await idbGet(name)) ?? null,
  setItem: async (name, value) => {
    await idbSet(name, value);
  },
  removeItem: async (name) => {
    await idbDel(name);
  },
};

export const useMetaStore = create<MetaStore>()(
  persist(
    (set) => ({
      threatLevelsUnlocked: false,
      onboarding: createInitialOnboardingProgress(),
      unlockThreatLevels: () => set({ threatLevelsUnlocked: true }),
      completeOnboardingStep: (step) =>
        set((state) => {
          if (
            state.onboarding.skipped ||
            state.onboarding.currentStep !== step
          ) {
            return state;
          }

          const completedSteps = [...state.onboarding.completedSteps, step];
          return {
            onboarding: {
              currentStep: ONBOARDING_STEPS[completedSteps.length] ?? null,
              completedSteps,
              skipped: false,
            },
          };
        }),
      skipOnboarding: () =>
        set((state) => ({
          onboarding: {
            ...state.onboarding,
            currentStep: null,
            skipped: true,
          },
        })),
      resetOnboarding: () =>
        set({ onboarding: createInitialOnboardingProgress() }),
    }),
    {
      name: META_SAVE_KEY,
      storage: createJSONStorage(() => idbStorage),
      skipHydration: true,
      version: 1,
      migrate: (persistedState) =>
        normalizePersistedMetaState(persistedState),
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...normalizePersistedMetaState(persistedState),
      }),
      partialize: selectPersistedMetaState,
    },
  ),
);
