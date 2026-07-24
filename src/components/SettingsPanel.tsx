import type { CombatState } from "../engine/combatState";
import type { CombatMachineEvent } from "../engine/combatMachine";
import { useMetaStore } from "../state/metaStore";
import { DevPanel } from "./DevPanel";
import "./SettingsPanel.css";

interface SettingsPanelProps {
  /** Присутствует только когда настройки открыты изнутри боя — dev-инструменты бою и принадлежат. */
  devTools?: { combat: CombatState; send: (event: CombatMachineEvent) => void };
}

export function SettingsPanel({ devTools }: SettingsPanelProps) {
  const onboarding = useMetaStore((s) => s.onboarding);
  const resetOnboarding = useMetaStore((s) => s.resetOnboarding);

  return (
    <div className="settings-panel">
      <div className="settings-section">
        <span className="settings-label">Обучение</span>
        <button className="secondary-button" onClick={resetOnboarding} type="button">
          Повторить боевое обучение
        </button>
        <small>
          {onboarding.currentStep
            ? "Обучение активно: прогресс сохраняется автоматически."
            : "Кнопка запускает обучение с первого шага."}
        </small>
      </div>
      {import.meta.env.DEV && devTools ? (
        <div className="settings-section">
          <span className="settings-label">Dev-инструменты</span>
          <DevPanel combat={devTools.combat} send={devTools.send} />
        </div>
      ) : null}
    </div>
  );
}
