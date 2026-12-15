import {
  BadgeCheck,
  Building2,
  Check,
  FileText,
  Globe2,
  Mail,
  MapPin,
  Search,
  Send,
  UserRound,
} from "lucide-react";
import type { ReactNode } from "react";

const prospects = [
  {
    portrait: "amara",
    name: "Amara Okafor",
    role: "Founder",
    company: "Fieldwork Studio",
    location: "Bristol",
  },
  {
    portrait: "sophie",
    name: "Sophie Ellison",
    role: "Design Director",
    company: "Common Thread",
    location: "Leeds",
  },
  {
    portrait: "james",
    name: "James Lin",
    role: "Partner",
    company: "North & Form",
    location: "Manchester",
  },
] as const;

const orbitProspects = [
  ...prospects,
  {
    portrait: "leila",
    name: "Leila Haddad",
    role: "Strategy Lead",
    company: "Daybreak Studio",
    location: "Glasgow",
  },
  {
    portrait: "noah",
    name: "Noah Williams",
    role: "Design Lead",
    company: "Second Story",
    location: "Cardiff",
  },
  {
    portrait: "priya",
    name: "Priya Shah",
    role: "Studio Director",
    company: "Object House",
    location: "Birmingham",
  },
] as const;

type Prospect = (typeof orbitProspects)[number];

const lead = prospects[0];

const leadEmail = "amara@fieldwork.studio";

const discovery = "Independent design studios";

const researchTitle = "Fieldwork opens a second studio";

const subject = "Enquiries across both studios";

const opening = "I saw you opened a second studio.";

const question = "How are you handling new enquiries across both?";

const draft = `${opening} ${question}`;

export const outreachExample = {
  prospects,
  lead,
  leadEmail,
  discovery,
  researchTitle,
  subject,
  opening,
  question,
};

export const fragmentKinds = [
  "discovery",
  "qualification",
  "research",
  "contact",
  "message",
] as const;

export type FragmentKind = (typeof fragmentKinds)[number];

export function Portrait({ prospect }: { prospect: Prospect }) {
  return (
    <span className="outreach-portrait" data-portrait={prospect.portrait} aria-hidden="true" />
  );
}

function Identity({ prospect }: { prospect: Prospect }) {
  return (
    <div className="outreach-identity">
      <Portrait prospect={prospect} />
      <div>
        <strong>{prospect.name}</strong>
        <span>
          {prospect.role}, {prospect.company}
        </span>
      </div>
    </div>
  );
}

export function ProspectOrbit() {
  return (
    <div className="outreach-hero-visual site-full-bleed" aria-hidden="true">
      <div className="outreach-hero-orbit" />
      <div className="outreach-orbit-track">
        {orbitProspects.map((prospect, index) => (
          <div
            className="outreach-orbit-item"
            data-desktop-only={index >= prospects.length || undefined}
            key={prospect.portrait}
          >
            <div className="outreach-orbit-card">
              <Identity prospect={prospect} />
              <span className="outreach-orbit-location">
                <MapPin size={13} /> {prospect.location}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Discovery() {
  return (
    <>
      <div className="outreach-search-query">
        <Search size={16} aria-hidden="true" /> {discovery}
      </div>
      <ul className="outreach-search-results" role="list">
        {prospects.map(({ company, location }, index) => (
          <li key={company} data-match={index === 0 || undefined}>
            <Building2 size={16} aria-hidden="true" />
            <strong>{company}</strong>
            <span>{location}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Qualification() {
  return (
    <>
      <div className="outreach-fit-meter">
        <span>Matches the brief</span>
        <strong>3 / 3</strong>
      </div>
      <ul className="outreach-fit-checks" role="list">
        {["Independent studio", "Works with businesses", "Active portfolio"].map((check) => (
          <li key={check}>
            <Check size={15} aria-hidden="true" /> {check}
          </li>
        ))}
      </ul>
    </>
  );
}

function Research() {
  return (
    <>
      <div className="outreach-research-photo" aria-hidden="true" />
      <div className="outreach-research-caption">
        <strong>{researchTitle}</strong>
        <span>
          <Globe2 size={13} aria-hidden="true" /> Company website
        </span>
      </div>
    </>
  );
}

function Contact() {
  return (
    <>
      <Identity prospect={lead} />
      <div className="outreach-contact-email">
        <Mail size={15} aria-hidden="true" /> {leadEmail}
      </div>
      <div className="outreach-email-verified">
        <BadgeCheck size={15} aria-hidden="true" /> Verified email
      </div>
    </>
  );
}

function Message() {
  return (
    <>
      <div className="outreach-message-to">
        <span>To</span>
        <Portrait prospect={lead} />
        <strong>{lead.name}</strong>
      </div>
      <strong className="outreach-message-subject">{subject}</strong>
      <p>Hi Amara, {draft}</p>
      <div className="outreach-message-footer">
        <span className="outreach-message-send">
          <Send size={14} aria-hidden="true" /> Send
        </span>
        <span>Draft</span>
      </div>
    </>
  );
}

const fragments = {
  discovery: { title: "Discovery", icon: Search, Content: Discovery },
  qualification: { title: "Qualification", icon: BadgeCheck, Content: Qualification },
  research: { title: "Research", icon: FileText, Content: Research },
  contact: { title: "Contact discovery", icon: UserRound, Content: Contact },
  message: { title: "Personalised message", icon: Mail, Content: Message },
} satisfies Record<FragmentKind, { title: string; icon: typeof Search; Content: () => ReactNode }>;

export function ProspectFragment({ kind }: { kind: FragmentKind }) {
  const { title, icon: Icon, Content } = fragments[kind];

  return (
    <div className={`outreach-fragment outreach-fragment-${kind}`}>
      <div className="outreach-fragment-label">
        <Icon size={17} aria-hidden="true" />
        <span>{title}</span>
      </div>
      <div className="outreach-fragment-content">
        <Content />
      </div>
    </div>
  );
}

type RecordFocus = "qualification" | "research" | "message";

export function ProspectRecord({ focus }: { focus?: RecordFocus }) {
  return (
    <div className="outreach-record" data-focus={focus}>
      <div className="outreach-record-bar">
        <Identity prospect={lead} />
      </div>
      <div className="outreach-record-body">
        <div className="outreach-record-detail outreach-fragment-qualification">
          <BadgeCheck size={19} aria-hidden="true" />
          <div>
            <strong>Matches the brief</strong>
            <span>Independent studio with an active portfolio</span>
          </div>
        </div>
        <div className="outreach-record-detail outreach-fragment-research">
          <FileText size={19} aria-hidden="true" />
          <div>
            <strong>{researchTitle}</strong>
            <span>Company website</span>
          </div>
        </div>
        <div className="outreach-record-detail outreach-fragment-message">
          <Mail size={19} aria-hidden="true" />
          <div>
            <strong>Draft to Amara</strong>
            <span>Hi Amara, {opening}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
