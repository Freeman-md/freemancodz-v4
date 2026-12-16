"use server";

import { headers } from "next/headers";
import {
  WORKFLOW_ASSESSMENT_BOOKING_PATH,
  WORKFLOW_ASSESSMENT_PRICE_PENCE,
  assessmentCheckoutIdSchema,
  workflowAssessmentBookingSchema,
  type WorkflowAssessmentAvailability,
  type WorkflowAssessmentBookingResult,
  type WorkflowAssessmentReceipt,
} from "@/contracts/workflow-assessment.contract";
import {
  getLocalAssessmentOrigin,
  isAssessmentBookingReady,
  isVercelRuntime,
} from "@/infrastructure/config/env";
import { logger } from "@/infrastructure/logging/logger";
import { assessmentBooking, legacyShoppingBooking } from "@/modules/composition";
import { publicBookingIdentity } from "../../_lib/public-booking-identity";

async function assessmentIdentity(legacy = false) {
  return publicBookingIdentity(
    await headers(),
    isVercelRuntime(),
    legacy ? null : getLocalAssessmentOrigin(),
  );
}

export async function loadAssessmentSlots(): Promise<WorkflowAssessmentAvailability> {
  const identity = await assessmentIdentity();

  if (!identity || !isAssessmentBookingReady()) {
    return { status: "unavailable" };
  }

  try {
    return await assessmentBooking.getSlots(identity.ip, true);
  } catch {
    logger.error("workflow_assessment.slots_unavailable");

    return { status: "unavailable" };
  }
}

export async function startAssessmentCheckout(
  input: unknown,
  attemptStartedAt: unknown,
): Promise<WorkflowAssessmentBookingResult> {
  const booking = workflowAssessmentBookingSchema.safeParse(input);

  if (
    !booking.success ||
    typeof attemptStartedAt !== "number" ||
    !Number.isSafeInteger(attemptStartedAt)
  ) {
    return { status: "invalid_details" };
  }

  const identity = await assessmentIdentity();

  if (!identity || !isAssessmentBookingReady()) {
    return { status: "unavailable" };
  }

  try {
    const result = await assessmentBooking.book(
      booking.data,
      identity.ip,
      WORKFLOW_ASSESSMENT_PRICE_PENCE,
      identity.origin + WORKFLOW_ASSESSMENT_BOOKING_PATH,
      attemptStartedAt,
    );

    if ("startsAt" in result) {
      return { status: "unavailable" };
    }

    return result;
  } catch {
    logger.error("workflow_assessment.checkout_unavailable");

    return { status: "unavailable" };
  }
}

export async function getAssessmentReceipt(
  id: unknown,
  legacy?: boolean,
): Promise<WorkflowAssessmentReceipt> {
  const checkout = assessmentCheckoutIdSchema.safeParse(id);

  const identity = await assessmentIdentity(legacy === true);

  if (!checkout.success || !identity) {
    return { status: "unavailable" };
  }

  try {
    const booking = legacy === true ? legacyShoppingBooking : assessmentBooking;

    return await booking.getReceipt(checkout.data, identity.ip);
  } catch {
    logger.info("workflow_assessment.checkout_status_unavailable");

    return { status: "unavailable" };
  }
}
