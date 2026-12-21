import { z } from "zod";
import { bookingDetailsSchema, type AvailableBookingSlots } from "./booking.contract";
import { WORKFLOW_ASSESSMENT_BOOKING_PATH } from "./workflow-assessment.contract";

export const WORKFLOW_REVIEW_TITLE = "Workflow Review";
export const WORKFLOW_REVIEW_OFFER = "Free · 30-minute Workflow Review";
export const WORKFLOW_REVIEW_BOOKING_PATH = WORKFLOW_ASSESSMENT_BOOKING_PATH;
export const WORKFLOW_REVIEW_SECTION = "/services#services-closing-cta";

export const workflowReviewDetailsSchema = bookingDetailsSchema.omit({ note: true });

export const workflowReviewBookingSchema = workflowReviewDetailsSchema.extend({
  startsAt: z.iso.datetime(),
  attemptId: z.uuidv4(),
});

export type WorkflowReviewDetails = z.infer<typeof workflowReviewDetailsSchema>;
export type WorkflowReviewInput = z.infer<typeof workflowReviewBookingSchema>;
export type WorkflowReviewAvailability =
  AvailableBookingSlots | { status: "denied" | "unavailable" };
export type WorkflowReviewResult =
  | { status: "confirmed" | "invitation_pending"; startsAt: string }
  | { status: "unavailable" | "invalid_details" | "denied" | "slot_taken" | "booking_pending" };
