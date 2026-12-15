import Link from "next/link";
import { ArrowRight, ArrowUp, Check, FileText, MessageCircle, Video } from "lucide-react";
import {
  WORKFLOW_ASSESSMENT_BOOKING_PATH,
  WORKFLOW_ASSESSMENT_PRICE,
  WORKFLOW_ASSESSMENT_TITLE,
} from "@/contracts/workflow-assessment.contract";

export function WorkflowAssessment() {
  return (
    <section
      className="workflow-assessment site-full-bleed"
      id="workflow-assessment"
      aria-labelledby="workflow-assessment-title"
    >
      <div className="workflow-assessment-content site-content">
        <header className="workflow-assessment-intro">
          <h2 id="workflow-assessment-title">
            What could this look like <span>for your business?</span>
          </h2>
          <p>
            Tell me how work gets done in your business. We’ll work out what’s worth improving and
            where to start.
          </p>
        </header>

        <ol className="assessment-deliverables" aria-label="What you get with your assessment">
          <li className="assessment-deliverable">
            <div className="assessment-art assessment-art--session" aria-hidden="true">
              <div className="assessment-session">
                <span className="assessment-session-label">
                  <Video size={16} /> Working session
                </span>
                <strong>
                  60<span>min</span>
                </strong>
                <span className="assessment-session-person">With Freeman</span>
              </div>
              <div className="assessment-session-bubble">
                <MessageCircle size={25} />
              </div>
            </div>
            <div className="assessment-deliverable-copy">
              <h3>A working session with me</h3>
              <p>We’ll spend up to 60 minutes on how you work and where things get held up.</p>
            </div>
          </li>

          <li className="assessment-deliverable">
            <div className="assessment-art assessment-art--priorities" aria-hidden="true">
              <div className="assessment-priorities">
                <div className="assessment-priority assessment-priority--first">
                  <span>1</span>
                  <div>
                    <strong>Reply to new enquiries</strong>
                    <small>Start here</small>
                  </div>
                </div>
                <div className="assessment-priority">
                  <span>2</span> Collect missing details
                </div>
                <div className="assessment-priority">
                  <span>3</span> Track work in progress
                </div>
              </div>
            </div>
            <div className="assessment-deliverable-copy">
              <h3>Three prioritised opportunities</h3>
              <p>I’ll put the changes in order so you know which one to tackle first and why.</p>
            </div>
          </li>

          <li className="assessment-deliverable">
            <div className="assessment-art assessment-art--toolkits" aria-hidden="true">
              <div className="assessment-toolkit">
                <span className="assessment-toolkit-title">
                  <FileText size={16} /> Implementation plan
                </span>
                <ul>
                  <li>
                    <Check size={14} /> Workflow map
                  </li>
                  <li>
                    <Check size={14} /> Setup steps and tools
                  </li>
                  <li>
                    <Check size={14} /> Test checklist
                  </li>
                </ul>
              </div>
            </div>
            <div className="assessment-deliverable-copy">
              <h3>A toolkit for each workflow</h3>
              <p>
                You’ll have the setup steps, tools and checks to put each workflow in place
                yourself.
              </p>
            </div>
          </li>
        </ol>

        <div className="assessment-close">
          <div className="assessment-close-copy">
            <h3>{WORKFLOW_ASSESSMENT_TITLE}</h3>
            <p>
              I’ll send your three priorities and toolkits within 24–48 hours after our session.
            </p>
          </div>
          <div className="assessment-close-action">
            <strong className="assessment-price">{WORKFLOW_ASSESSMENT_PRICE}</strong>
            <Link
              className="home-action assessment-book-link"
              href={WORKFLOW_ASSESSMENT_BOOKING_PATH}
            >
              Book your assessment <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <footer className="assessment-footer">
          <p>
            If you’d like me to build a workflow afterwards, I’ll scope that with you and credit the
            full {WORKFLOW_ASSESSMENT_PRICE} towards implementation.
          </p>
          <a href="#outreach-title">
            Back to top <ArrowUp size={15} aria-hidden="true" />
          </a>
        </footer>
      </div>
    </section>
  );
}
