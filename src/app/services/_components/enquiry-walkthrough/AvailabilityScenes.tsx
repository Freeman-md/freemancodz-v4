import { AppBar, AvailableSlot, CalendarSource, Connector } from "./AppDetails";
import { enquiry, reply, enquirySteps } from "./story";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri"];

export function AvailabilityScenes() {
  return (
    <>
      <section
        className="workflow-film-shot ea-shot"
        data-shot=""
        aria-label={enquirySteps[3].label}
        hidden
      >
        <div className="ea-calendar-view">
          <p className="ea-request-line" data-reveal={0.1}>
            <span>Sam Morgan</span> {enquiry}
          </p>
          <article className="ea-app ea-calendar" data-reveal={0.28}>
            <AppBar app="calendar" context="This week" />
            <div className="ea-body ea-calendar-body">
              <strong>Bookings calendar</strong>
              <div className="ea-week" aria-hidden="true">
                {weekdays.map((day) => (
                  <span
                    key={day}
                    className={day === "Thu" ? "ea-day-focus" : undefined}
                    data-focused={day === "Thu" ? "" : undefined}
                  >
                    {day}
                  </span>
                ))}
              </div>
              <AvailableSlot data-reveal={1.22} />
            </div>
          </article>
        </div>
      </section>

      <section
        className="workflow-film-shot ea-shot"
        data-shot=""
        aria-label={enquirySteps[4].label}
        hidden
      >
        <div className="ea-pair">
          <article className="ea-app ea-calendar ea-compact" data-reveal={0.06}>
            <AppBar app="calendar" />
            <div className="ea-body">
              <strong>Bookings calendar</strong>
              <AvailableSlot data-from="" />
            </div>
          </article>
          <Connector reveal={0.45} />
          <article className="ea-app ea-gmail" data-reveal={0.44}>
            <AppBar app="gmail" context="Reply to Sam Morgan" />
            <div className="ea-body ea-compose">
              <p className="ea-original-query">{enquiry}</p>
              <p className="ea-draft-copy">
                <span className="sr-only">{reply}</span>
                <span data-typed-draft="" aria-hidden="true">
                  {reply}
                </span>
              </p>
              <CalendarSource />
              <span className="ea-status ea-pending" data-reveal={3.42}>
                Ready for review
              </span>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
