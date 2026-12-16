import type { WorkflowAssessmentDetails } from "@/contracts/workflow-assessment.contract";

export type FieldName = keyof WorkflowAssessmentDetails;

export const fields: {
  name: FieldName;
  label: string;
  optional?: boolean;
  multiline?: boolean;
  autoComplete?: string;
  type?: "email";
  inputMode?: "url";
}[] = [
  { name: "name", label: "Full name", autoComplete: "name" },
  { name: "email", label: "Email address", type: "email", autoComplete: "email" },
  { name: "businessName", label: "Business name", autoComplete: "organization" },
  { name: "website", label: "Website", autoComplete: "url", inputMode: "url", optional: true },
  { name: "industry", label: "Industry" },
  { name: "businessDescription", label: "What does your business do?", multiline: true },
  { name: "challenge", label: "What would you like to improve?", optional: true, multiline: true },
];

export const initialDetails: WorkflowAssessmentDetails = {
  name: "",
  email: "",
  businessName: "",
  website: "",
  industry: "",
  businessDescription: "",
  challenge: "",
};
