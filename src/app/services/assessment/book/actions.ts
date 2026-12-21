"use server";

import { headers } from "next/headers";
import {
  assessmentCheckoutIdSchema,
  type WorkflowAssessmentReceipt,
} from "@/contracts/workflow-assessment.contract";
import {
  workflowReviewBookingSchema,
  type WorkflowReviewAvailability,
  type WorkflowReviewResult,
} from "@/contracts/workflow-review.contract";
import {
  getLocalAssessmentOrigin,
  getLocalWorkflowReviewOrigin,
  isVercelRuntime,
  isWorkflowReviewReady,
} from "@/infrastructure/config/env";
import { logger } from "@/infrastructure/logging/logger";
import { assessmentBooking, legacyShoppingBooking, workflowReview } from "@/modules/composition";
import { publicBookingIdentity } from "../../_lib/public-booking-identity";

async function reviewIdentity() {
  return publicBookingIdentity(await headers(), isVercelRuntime(), getLocalWorkflowReviewOrigin());
}

export async function loadReviewSlots(): Promise<WorkflowReviewAvailability> {
  const identity = await reviewIdentity();

  if (!identity || !isWorkflowReviewReady()) {
    return { status: "unavailable" };
  }

  try {
    return await workflowReview.getSlots(identity.ip);
  } catch {
    logger.error("workflow_review.slots_unavailable");

    return { status: "unavailable" };
  }
}

export async function bookWorkflowReview(input: unknown): Promise<WorkflowReviewResult> {
  const request = workflowReviewBookingSchema.safeParse(input);

  if (!request.success) {
    return { status: "invalid_details" };
  }

  const identity = await reviewIdentity();

  if (!identity || !isWorkflowReviewReady()) {
    return { status: "unavailable" };
  }

  try {
    return await workflowReview.book(request.data, identity.ip);
  } catch {
    logger.error("workflow_review.booking_unavailable");

    return { status: "unavailable" };
  }
}

export async function getAssessmentReceipt(
  id: unknown,
  legacy?: boolean,
): Promise<WorkflowAssessmentReceipt> {
  const checkout = assessmentCheckoutIdSchema.safeParse(id);

  const identity = publicBookingIdentity(
    await headers(),
    isVercelRuntime(),
    legacy === true ? null : getLocalAssessmentOrigin(),
  );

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
