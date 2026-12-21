import { z } from "zod";
import { bookingDetailsSchema, type AvailableBookingSlots } from "./booking.contract";

export const WORKFLOW_ASSESSMENT_TITLE = "Personalised Workflow Assessment";
export const WORKFLOW_ASSESSMENT_PRICE_PENCE = 10_000;
export const WORKFLOW_ASSESSMENT_PRICE = `£${WORKFLOW_ASSESSMENT_PRICE_PENCE / 100}`;
export const WORKFLOW_ASSESSMENT_BOOKING_PATH = "/services/assessment/book";
export const WORKFLOW_ASSESSMENT_SECTION = "/services-old#workflow-assessment";
export const LEGACY_SHOPPING_BOOKING_PATH = "/services/shopping-assistant";

const briefLimit = 450;

const website = z
  .string()
  .trim()
  .max(300, "Use a shorter website address.")
  .refine((value) => {
    if (!value) {
      return true;
    }

    try {
      const url = new URL(value.includes("://") ? value : `https://${value}`);

      return (
        ["https:", "http:"].includes(url.protocol) &&
        !url.username &&
        !url.password &&
        url.hostname.includes(".")
      );
    } catch {
      return false;
    }
  }, "Enter a website address such as yourbusiness.co.uk.")
  .default("");

export const workflowAssessmentDetailsSchema = bookingDetailsSchema.omit({ note: true }).extend({
  businessName: z.string().trim().min(1, "Enter your business name.").max(120),
  website,
  industry: z.string().trim().min(1, "Enter your industry or category.").max(100),
  businessDescription: z
    .string()
    .trim()
    .min(1, "Tell me briefly what your business does.")
    .max(briefLimit),
  challenge: z.string().trim().max(briefLimit).default(""),
});

export const workflowAssessmentBookingSchema = workflowAssessmentDetailsSchema.extend({
  attemptId: z.uuidv4(),
  startsAt: z.iso.datetime(),
});

export const workflowAssessmentCheckoutMetadataSchema = workflowAssessmentBookingSchema.extend({
  eventId: z.string().regex(/^[a-f0-9]{64}$/),
  proof: z.string().regex(/^[a-f0-9]{64}$/),
  purpose: z.literal("workflow_assessment"),
  amount: z
    .literal(String(WORKFLOW_ASSESSMENT_PRICE_PENCE))
    .transform(() => WORKFLOW_ASSESSMENT_PRICE_PENCE),
});

export const assessmentCheckoutIdSchema = z
  .string()
  .max(128)
  .regex(/^cs_(?:test|live)_[a-zA-Z0-9_]+$/);

export type WorkflowAssessmentDetails = z.infer<typeof workflowAssessmentDetailsSchema>;
export type WorkflowAssessmentBookingInput = z.infer<typeof workflowAssessmentBookingSchema>;

export type WorkflowAssessmentAvailability =
  AvailableBookingSlots | { status: "denied" | "unavailable" };

export type WorkflowAssessmentBookingResult =
  | { status: "checkout"; url: string }
  | { status: "denied" | "invalid_details" | "slot_taken" | "booking_pending" | "unavailable" };

export type WorkflowAssessmentReceipt =
  | { status: "confirmed"; startsAt?: string }
  | { status: "checking" | "payment_received" | "refund_pending" | "refunded" | "unavailable" };
