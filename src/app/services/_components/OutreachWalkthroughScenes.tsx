import { ArrowDown, ArrowRight, Check, FileText, Globe2, Mail, Search, Send } from "lucide-react";
import { outreachExample, type FragmentKind } from "./outreach-example";
import { Portrait } from "./ProspectIllustration";

const { lead, prospects, leadEmail, discovery, researchTitle, subject, opening, question } =
  outreachExample;

const candidates = [
  { prospect: prospects[1], outcome: "outside", label: "Outside target sector" },
  { prospect: lead, outcome: "retained", label: "Qualified" },
  { prospect: prospects[2], outcome: "review", label: "Portfolio needs review" },
] as const;

function DiscoveryScene() {
  return (
    <>
      <div className="outreach-discovery-query">
        <Search size={20} />
        <strong>{discovery}</strong>
        <span>United Kingdom</span>
      </div>
      <ul className="outreach-discovery-prospects" role="list">
        {candidates.map(({ prospect }) => (
          <li key={prospect.portrait} className="outreach-discovery-prospect">
            <Portrait prospect={prospect} />
            <strong>{prospect.company}</strong>
            <span>{prospect.location}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function QualificationScene() {
  return (
    <>
      <div className="outreach-qualification-brief">
        <p className="outreach-scene-headline">Who fits the brief?</p>
        <ul className="outreach-qualification-criteria" role="list">
          {["Independent studio", "Hospitality work", "Active portfolio"].map((criterion) => (
            <li key={criterion}>
              <Check size={16} /> {criterion}
            </li>
          ))}
        </ul>
      </div>
      <div className="outreach-qualification-filter">
        <span className="outreach-qualification-gate" />
        <ul role="list">
          {candidates.map(({ prospect, outcome, label }) => (
            <li key={prospect.portrait} data-outcome={outcome}>
              <Portrait prospect={prospect} />
              <strong>{prospect.company}</strong>
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function ResearchScene() {
  return (
    <>
      <div className="outreach-research-source">
        <div className="outreach-research-photo" />
        <span>
          <Globe2 size={14} /> Company website
        </span>
        <strong>{researchTitle}</strong>
      </div>
      <div className="outreach-research-person">
        <Portrait prospect={lead} />
        <strong>{lead.company}</strong>
        <span>
          {lead.name}, {lead.role.toLowerCase()}
        </span>
      </div>
      <div className="outreach-research-note">
        <span>
          <FileText size={16} /> What to ask
        </span>
        <strong>{question}</strong>
      </div>
    </>
  );
}

function ContactScene() {
  return (
    <>
      <div className="outreach-contact-trail">
        <div className="outreach-contact-site">
          <Globe2 size={23} />
          <div>
            <strong>{lead.company}</strong>
            <span>Company contact page</span>
          </div>
        </div>
        <span className="outreach-contact-connector">
          <ArrowDown size={20} />
        </span>
        <div className="outreach-contact-result">
          <div className="outreach-contact-person">
            <Portrait prospect={lead} />
            <div>
              <strong>{lead.name}</strong>
              <span>{lead.role}</span>
            </div>
          </div>
          <strong className="outreach-contact-address">{leadEmail}</strong>
          <span className="outreach-contact-check">
            <Check size={15} /> Listed on the studio’s website
          </span>
        </div>
      </div>
      <p className="outreach-scene-headline">Find the right person.</p>
    </>
  );
}

function MessageScene() {
  return (
    <>
      <div className="outreach-message-findings">
        <div className="outreach-message-finding">
          <Mail size={19} />
          <div>
            <span>Recipient</span>
            <strong>{leadEmail}</strong>
          </div>
        </div>
        <div className="outreach-message-finding">
          <FileText size={19} />
          <div>
            <span>Research</span>
            <strong>{researchTitle}</strong>
          </div>
        </div>
      </div>
      <span className="outreach-message-transfer">
        <ArrowRight size={25} />
      </span>
      <div className="outreach-message-composer">
        <div className="outreach-compose-to">
          <span>To</span> <strong>{leadEmail}</strong>
        </div>
        <div className="outreach-compose-body">
          <strong>{subject}</strong>
          <p>Hi Amara,</p>
          <p>
            <mark>{opening}</mark> {question}
          </p>
        </div>
        <div className="outreach-compose-footer">
          <span className="outreach-compose-review">
            <Check size={15} /> Reviewed
          </span>
          <span className="outreach-demo-send">
            <span className="outreach-message-send outreach-demo-send-ready">
              <Send size={14} /> Send
            </span>
            <span className="outreach-message-send outreach-demo-send-complete">
              <Check size={14} /> Sent
            </span>
          </span>
        </div>
      </div>
    </>
  );
}

const scenes = {
  discovery: DiscoveryScene,
  qualification: QualificationScene,
  research: ResearchScene,
  contact: ContactScene,
  message: MessageScene,
} satisfies Record<FragmentKind, () => React.JSX.Element>;

export function OutreachWalkthroughScene({ kind }: { kind: FragmentKind }) {
  const Scene = scenes[kind];

  return (
    <div className={`outreach-scene outreach-scene-${kind}`} data-scene={kind} aria-hidden="true">
      <Scene />
    </div>
  );
}
