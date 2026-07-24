import { getSignalEventById } from "../data/events";
import { useRunStore } from "../state/runStore";
import { GameMenu } from "./GameMenu";
import { RoomBackdrop } from "./RoomBackdrop";
import { ScreenHeader } from "./ScreenHeader";
import "./ScreenLayout.css";

export function EventScreen() {
  const activeSignalEventId = useRunStore((s) => s.activeSignalEventId);
  const resolveSignalOption = useRunStore((s) => s.resolveSignalOption);
  const signalOutcome = useRunStore((s) => s.signalOutcome);
  const acknowledgeSignalOutcome = useRunStore((s) => s.acknowledgeSignalOutcome);
  const event = getSignalEventById(activeSignalEventId);

  return (
    <div className="screen-layout event-screen">
      <RoomBackdrop kind="signal" />
      <ScreenHeader code={event.code} title={event.title} />
      {signalOutcome ? (
        <>
          <div className="section-heading">
            <span>{signalOutcome.kind === "success" ? "Результат сигнала" : "Контрмера сигнала"}</span>
            <small>{signalOutcome.kind === "success" ? `+₡ ${signalOutcome.creditsDelta}` : `-${signalOutcome.damage} HP`}</small>
          </div>
          <p className="screen-hint">{signalOutcome.text}</p>
          <button className="primary-button" onClick={acknowledgeSignalOutcome} type="button">
            Продолжить маршрут
          </button>
        </>
      ) : (
        <>
          <p className="screen-hint">{event.description}</p>

          <div className="rest-choices">
            {event.options.map((option) => (
              <div className="rest-choice" key={option.id}>
                <div className="card-name">{option.label}</div>
                <div className="card-desc">{option.description}</div>
                <button
                  type="button"
                  className={option.kind === "leave" ? "secondary-button" : "primary-button"}
                  onClick={() => resolveSignalOption(option.id)}
                >
                  {option.buttonLabel}
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      <GameMenu />
    </div>
  );
}
