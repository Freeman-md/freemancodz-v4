import { ArrowRight, CakeSlice, CalendarClock, CalendarDays, PhoneCall } from "lucide-react";

export function OperationsCakeFrames() {
  return (
    <>
      <section className="bo-frame" data-case="cake" data-frame="1">
        <div className="bo-pair">
          <article className="bo-window">
            <h3>
              <CakeSlice /> Birthday cake
            </h3>
            <div className="bo-row">
              <span>Collection</span>
              <strong>Saturday</strong>
            </div>
          </article>
          <article className="bo-window">
            <h3>
              <CalendarDays /> Friday decorating
            </h3>
            <div className="bo-row">
              <span>Last slot</span>
              <strong className="bo-status bo-done">Available</strong>
            </div>
          </article>
        </div>
      </section>
      <section className="bo-frame" data-case="cake" data-frame="2">
        <article className="bo-window">
          <h3>
            <CakeSlice /> First birthday cake
          </h3>
          <div className="bo-row">
            <span>Collection</span>
            <strong>Saturday</strong>
          </div>
          <div className="bo-row">
            <span>Deposit</span>
            <strong className="bo-status bo-done">Received</strong>
          </div>
          <div className="bo-row">
            <span>Order status</span>
            <strong className="bo-status bo-done">Confirmed</strong>
          </div>
        </article>
      </section>
      <section className="bo-frame" data-case="cake" data-frame="3">
        <article className="bo-window">
          <h3>
            <CalendarDays /> Friday decorating
          </h3>
          <div className="bo-note bo-slot">
            <strong>Last decorating slot</strong>
            <span className="bo-status bo-done">Available</span>
          </div>
        </article>
      </section>
      <section className="bo-frame" data-case="cake" data-frame="4">
        <div className="bo-transfer">
          <article className="bo-window">
            <h3>
              <CalendarDays /> Friday decorating
            </h3>
            <div className="bo-row">
              <span>Last slot</span>
              <strong className="bo-status bo-done">Available</strong>
            </div>
          </article>
          <span className="bo-arrow">
            <ArrowRight />
          </span>
          <article className="bo-window">
            <h3>
              <CakeSlice /> Second birthday cake
            </h3>
            <div className="bo-row">
              <span>Collection</span>
              <strong>Saturday</strong>
            </div>
            <div className="bo-row">
              <span>Order status</span>
              <strong className="bo-status bo-done">Confirmed</strong>
            </div>
          </article>
        </div>
      </section>
      <section className="bo-frame" data-case="cake" data-frame="5">
        <article className="bo-window">
          <h3>
            <CalendarDays /> Friday decorating
          </h3>
          <div className="bo-collision">
            <strong>Last decorating slot</strong>
            <div className="bo-row">
              <span>First birthday cake</span>
              <strong className="bo-status bo-done">Confirmed</strong>
            </div>
            <div className="bo-row">
              <span>Second birthday cake</span>
              <strong className="bo-status bo-done">Confirmed</strong>
            </div>
          </div>
        </article>
      </section>
      <OperationsCakeEnding />
    </>
  );
}

export function OperationsCakeEnding({ still = false }: { still?: boolean }) {
  return (
    <section
      className="bo-frame"
      data-case="cake"
      data-frame="6"
      data-active={still ? "" : undefined}
    >
      <div className="bo-stack">
        <div className="bo-transfer">
          <article className="bo-window">
            <h3>
              <CalendarDays /> Friday decorating
            </h3>
            <div className="bo-row">
              <span>Earlier decorating slot</span>
              <strong className="bo-status bo-waiting">Full</strong>
            </div>
            <div className="bo-row">
              <span>Last decorating slot</span>
              <strong className="bo-status bo-risk">Two orders</strong>
            </div>
          </article>
          <span className="bo-arrow">
            <ArrowRight />
          </span>
          <article className="bo-window">
            <h3>
              <PhoneCall /> Customer call
            </h3>
            <p>Discuss a later collection</p>
          </article>
        </div>
        <p className="bo-ending">
          <CalendarClock /> Two cakes. One decorating slot.
        </p>
      </div>
    </section>
  );
}
