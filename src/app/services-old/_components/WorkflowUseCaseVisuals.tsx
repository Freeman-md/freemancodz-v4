import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ClipboardList,
  FileText,
  GraduationCap,
  MessageCircle,
  Send,
  SlidersHorizontal,
} from "lucide-react";

export type WorkflowUseCaseKind = "enquiries" | "delivery" | "shopping";

function EnquiryVisual() {
  return (
    <div className="workflow-enquiry">
      <div className="workflow-enquiry-chat">
        <div className="workflow-chat-header">
          <MessageCircle size={17} /> Website enquiry
        </div>
        <p className="workflow-chat-message">Can you refresh our website?</p>
        <p className="workflow-chat-message workflow-chat-question" data-reveal="1">
          When would you like to launch?
        </p>
        <p className="workflow-chat-message" data-reveal="2">
          Early September, if possible.
        </p>
      </div>
      <div className="workflow-enquiry-arrow" data-reveal="3">
        <ArrowRight size={21} />
      </div>
      <div className="workflow-enquiry-brief" data-reveal="3">
        <span>
          <ClipboardList size={17} /> Brief ready
        </span>
        <strong>Website refresh</strong>
        <dl>
          <dt>Launch</dt>
          <dd>Early September</dd>
          <dt>Next step</dt>
          <dd>Scope call with the team</dd>
        </dl>
      </div>
    </div>
  );
}

function DeliveryVisual() {
  return (
    <div className="workflow-delivery">
      <div className="workflow-application">
        <div className="workflow-application-paper">
          <div className="workflow-application-icon">
            <GraduationCap size={26} />
          </div>
          <strong>Study-abroad application</strong>
          <span>September intake</span>
          <div className="workflow-application-file" data-reveal="3">
            <FileText size={16} /> Transcript <Check size={14} />
          </div>
        </div>
      </div>
      <ol className="workflow-application-timeline">
        <li>
          <span>
            <FileText size={16} />
          </span>
          <strong>Transcript requested</strong>
        </li>
        <li data-reveal="1">
          <span>
            <Send size={15} />
          </span>
          <strong>Reminder sent</strong>
        </li>
        <li data-reveal="3">
          <span>
            <Check size={17} />
          </span>
          <div>
            <strong>Transcript received</strong>
            <small>Ready for adviser review</small>
          </div>
        </li>
      </ol>
    </div>
  );
}

function ShoppingVisual() {
  return (
    <div className="workflow-shopping">
      <div className="workflow-shopping-request">
        <SlidersHorizontal size={17} />
        <strong>A backpack for my commute</strong>
      </div>
      <ul className="workflow-shopping-filters" data-reveal="1">
        <li>Under £80</li>
        <li>15″ laptop</li>
        <li>Water-resistant</li>
      </ul>
      <div className="workflow-shopping-products">
        <div className="workflow-shopping-option workflow-shopping-option--daypack">
          <div className="workflow-shopping-bag">
            <i />
          </div>
          <span>Daypack</span>
        </div>
        <div className="workflow-shopping-option workflow-shopping-option--match">
          <span className="workflow-shopping-check" data-reveal="3">
            <Check size={15} />
          </span>
          <div className="workflow-shopping-bag">
            <i />
          </div>
          <span>
            Commuter <strong>£65</strong>
          </span>
        </div>
        <div className="workflow-shopping-option workflow-shopping-option--weekender">
          <div className="workflow-shopping-bag">
            <i />
          </div>
          <span>Weekender</span>
        </div>
      </div>
      <div className="workflow-shopping-match" data-reveal="3">
        <ArrowUpRight size={15} /> Fits your laptop and handles the rain
      </div>
    </div>
  );
}

const visuals = {
  enquiries: EnquiryVisual,
  delivery: DeliveryVisual,
  shopping: ShoppingVisual,
};

export function WorkflowUseCaseVisual({
  kind,
  animate,
}: {
  kind: WorkflowUseCaseKind;
  animate: boolean;
}) {
  const Visual = visuals[kind];

  return (
    <div
      className="workflow-case-visual"
      data-kind={kind}
      data-animate={animate}
      aria-hidden="true"
    >
      <Visual />
    </div>
  );
}
