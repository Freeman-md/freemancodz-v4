import type { WorkflowReviewDetails } from "@/contracts/workflow-review.contract";

export type FieldName = keyof WorkflowReviewDetails;

export const fields = [
  { name: "name", label: "Full name", type: "text", autoComplete: "name" },
  { name: "email", label: "Email address", type: "email", autoComplete: "email" },
] as const;

export const initialDetails: WorkflowReviewDetails = { name: "", email: "" };
