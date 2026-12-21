import { ArrowRight, Inbox, Mail, MousePointer2 } from "lucide-react";
import type { CSSProperties } from "react";
import { enquiryActions, enquiryDuration, enquiryFields } from "./enquiry-timeline";
import { enquiryAnimation, useEnquiryPlayback } from "./use-enquiry-playback";

function EnquiryRequest() {
  return (
    <>
      <div className="flow-layer flow-form-layer">
        <div className="flow-window">
          <dl className="flow-fields">
            {enquiryFields.map(({ label }, index) => (
              <div className={index === 2 ? "flow-message-field" : undefined} key={label}>
                <dt>{label}</dt>
                <dd>
                  <span data-enquiry-field="" />
                </dd>
              </div>
            ))}
          </dl>
          <span className="flow-send">
            Send <ArrowRight />
          </span>
        </div>
      </div>
      <div className="flow-layer flow-inbox-layer">
        <div className="flow-window flow-inbox">
          <h3>
            <Inbox /> Inbox
          </h3>
          <div className="flow-inbox-anchor" />
        </div>
      </div>
      <div className="flow-cursor">
        <MousePointer2 />
      </div>
    </>
  );
}

function EnquiryStatus({ animate }: { animate: boolean }) {
  return (
    <div className="flow-layer flow-request-layer">
      <div className="flow-date">
        <div className="flow-day flow-monday">
          <strong>Monday</strong>
          <time>09:00</time>
        </div>
        <span className="flow-day-arrow">
          <ArrowRight />
        </span>
        <div className="flow-day flow-tuesday">
          <strong>Tuesday</strong>
          <time>09:00</time>
        </div>
      </div>
      {animate ? <div className="flow-request-anchor" /> : <EnquiryEntry />}
      <ul className="flow-actions">
        {enquiryActions.map((action) => (
          <li key={action}>{action}</li>
        ))}
      </ul>
    </div>
  );
}

function EnquiryEntry() {
  return (
    <article className="flow-entry">
      <span className="flow-unread" />
      <span className="flow-mail">
        <Mail />
      </span>
      <div className="flow-entry-copy">
        <h3>New enquiry</h3>
        <p className="flow-sender">{enquiryFields[0].value}</p>
        <p className="flow-message">{enquiryFields[2].value}</p>
      </div>
    </article>
  );
}

export function EnquiryHandoff({
  animate,
  playing,
  onComplete,
}: {
  animate: boolean;
  playing: boolean;
  onComplete: () => void;
}) {
  const ref = useEnquiryPlayback(animate, playing);

  return (
    <div
      className="enquiry-flow"
      data-enquiry-animate={animate ? "" : undefined}
      style={{ "--enquiry-duration": `${enquiryDuration}s` } as CSSProperties}
      ref={ref}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === enquiryAnimation) {
          onComplete();
        }
      }}
    >
      {animate && <EnquiryRequest />}
      <EnquiryStatus animate={animate} />
      {animate && <EnquiryEntry />}
    </div>
  );
}
