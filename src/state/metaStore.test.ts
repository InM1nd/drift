import { beforeEach, describe, expect, it } from "vitest";
import {
  createInitialOnboardingProgress,
  normalizePersistedMetaState,
  ONBOARDING_STEPS,
  selectPersistedMetaState,
  useMetaStore,
} from "./metaStore";

describe("metaStore — разблокировка Уровня угрозы, переживает startNewRun (docs/11-threat-level.md)", () => {
  beforeEach(() => {
    useMetaStore.setState({
      threatLevelsUnlocked: false,
      onboarding: createInitialOnboardingProgress(),
    });
  });

  it("по умолчанию не разблокировано", () => {
    expect(useMetaStore.getState().threatLevelsUnlocked).toBe(false);
  });

  it("unlockThreatLevels разблокирует", () => {
    useMetaStore.getState().unlockThreatLevels();
    expect(useMetaStore.getState().threatLevelsUnlocked).toBe(true);
  });
});

describe("metaStore — persisted onboarding progress", () => {
  beforeEach(() => {
    useMetaStore.setState({
      threatLevelsUnlocked: false,
      onboarding: createInitialOnboardingProgress(),
    });
  });

  it("migrates an existing meta save without onboarding to the safe default", () => {
    expect(
      normalizePersistedMetaState({ threatLevelsUnlocked: true }),
    ).toEqual({
      threatLevelsUnlocked: true,
      onboarding: createInitialOnboardingProgress(),
    });
  });

  it("keeps only the valid ordered completed prefix during hydration", () => {
    expect(
      normalizePersistedMetaState({
        threatLevelsUnlocked: false,
        onboarding: {
          currentStep: "read-status",
          completedSteps: [
            ONBOARDING_STEPS[0],
            ONBOARDING_STEPS[2],
            "unknown-step",
          ],
          skipped: false,
        },
      }).onboarding,
    ).toEqual({
      currentStep: ONBOARDING_STEPS[1],
      completedSteps: [ONBOARDING_STEPS[0]],
      skipped: false,
    });
  });

  it("continues a completed six-step legacy save at choose-reward", () => {
    expect(
      normalizePersistedMetaState({
        threatLevelsUnlocked: false,
        onboarding: {
          currentStep: null,
          completedSteps: ONBOARDING_STEPS.slice(0, 6),
          skipped: false,
        },
      }).onboarding,
    ).toEqual({
      currentStep: "choose-reward",
      completedSteps: ONBOARDING_STEPS.slice(0, 6),
      skipped: false,
    });
  });

  it("advances only the current named step and completes in order", () => {
    useMetaStore.getState().completeOnboardingStep(ONBOARDING_STEPS[1]);
    expect(useMetaStore.getState().onboarding).toEqual(
      createInitialOnboardingProgress(),
    );

    for (const step of ONBOARDING_STEPS) {
      useMetaStore.getState().completeOnboardingStep(step);
    }

    expect(useMetaStore.getState().onboarding).toEqual({
      currentStep: null,
      completedSteps: [...ONBOARDING_STEPS],
      skipped: false,
    });
  });

  it("skips and explicitly resets onboarding for replay", () => {
    useMetaStore.getState().completeOnboardingStep(ONBOARDING_STEPS[0]);
    useMetaStore.getState().skipOnboarding();
    expect(useMetaStore.getState().onboarding).toEqual({
      currentStep: null,
      completedSteps: [ONBOARDING_STEPS[0]],
      skipped: true,
    });

    useMetaStore.getState().resetOnboarding();
    expect(useMetaStore.getState().onboarding).toEqual(
      createInitialOnboardingProgress(),
    );
  });

  it("persists only serializable meta data, never action functions", () => {
    useMetaStore.getState().unlockThreatLevels();
    useMetaStore.getState().completeOnboardingStep(ONBOARDING_STEPS[0]);

    const persisted = selectPersistedMetaState(useMetaStore.getState());
    expect(JSON.parse(JSON.stringify(persisted))).toEqual(persisted);
    expect(Object.keys(persisted)).toEqual([
      "threatLevelsUnlocked",
      "onboarding",
    ]);
  });
});
