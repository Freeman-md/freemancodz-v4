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

export const orbitProspects = [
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

export type Prospect = (typeof orbitProspects)[number];

const lead = prospects[0];

const leadEmail = "amara@fieldwork.studio";

const discovery = "Independent design studios";

const researchTitle = "Fieldwork opens a second studio";

const subject = "Enquiries across both studios";

const opening = "I saw you opened a second studio.";

const question = "How are you handling new enquiries across both?";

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
