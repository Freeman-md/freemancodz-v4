import "server-only";

import { AirtableClient } from "@/infrastructure/airtable/client";
import {
  getAirtableToken,
  getPaidBookingCalendarConfig,
  getBlobReadWriteToken,
  getGoogleCalendarConfig,
  getNotificationOwnerEmail,
  getResendConfig,
  getRateLimitHmacSecret,
  getShoppingAssistantCalendarConfig,
  getStripeConfig,
  isBrandedWalkthroughEmailEnabled,
} from "@/infrastructure/config/env";
import { createPrismaClient, prisma } from "@/infrastructure/database/prisma";
import { GoogleCalendarClient } from "@/infrastructure/google-calendar/client";
import { CalendarAvailabilityService } from "@/infrastructure/google-calendar/service";
import { logger } from "@/infrastructure/logging/logger";
import { ResendClient } from "@/infrastructure/resend/client";
import { StripeCheckoutClient } from "@/infrastructure/stripe/client";
import { VercelBlobClient } from "@/infrastructure/vercel/blob-client";
import { ContactRequestRepository, ContactService } from "./contact";
import { NotificationService } from "./notification";
import { walkthroughBookingEmail, walkthroughPaymentEmail } from "./notification/email/walkthrough";
import { OutreachToolkitRepository } from "./outreach-toolkit/repository";
import { OutreachToolkitService } from "./outreach-toolkit/service";
import {
  PortfolioSeedService,
  PrismaPortfolioSeedRepository,
  PrismaPublicPortfolioRepository,
  PublicPortfolioService,
} from "./portfolio";
import { RateLimitRepository } from "./rate-limit/repository";
import { RateLimitService } from "./rate-limit/service";
import { ShoppingWalkthroughEmailDelivery } from "./shopping-assistant/email-delivery";
import { BOOKING_SCHEDULE, WalkthroughBookingService } from "./walkthrough-booking";
import { CalendarCheckoutBookingService } from "./walkthrough-booking/checkout-service";
import { OUTREACH_BASE_ID, StudyAbroadRepository, StudyAbroadService } from "./study-abroad";

const resend = new ResendClient(getResendConfig);

const notificationService = new NotificationService(
  resend,
  () => ({ adminEmail: getNotificationOwnerEmail(), fromEmail: getResendConfig().fromEmail }),
  logger,
);

export const contactService = new ContactService(
  new ContactRequestRepository(prisma),
  notificationService,
);

export const publicPortfolioService = new PublicPortfolioService(
  new PrismaPublicPortfolioRepository(prisma),
);

const googleCalendar = new GoogleCalendarClient(getGoogleCalendarConfig);

const calendarAvailability = new CalendarAvailabilityService(googleCalendar);

const walkthroughBooking = new WalkthroughBookingService(
  calendarAvailability,
  googleCalendar,
  logger,
);

export const stripeCheckout = new StripeCheckoutClient(getStripeConfig);

const rateLimits = new RateLimitService(new RateLimitRepository(prisma), getRateLimitHmacSecret);

export const outreachToolkit = new OutreachToolkitService(
  new OutreachToolkitRepository(prisma),
  rateLimits,
);

const shoppingGoogle = new GoogleCalendarClient(getShoppingAssistantCalendarConfig);

const shoppingCalendar = new WalkthroughBookingService(
  new CalendarAvailabilityService(shoppingGoogle),
  shoppingGoogle,
  logger,
  undefined,
  { ...BOOKING_SCHEDULE, durationMinutes: 25, stepMinutes: BOOKING_SCHEDULE.durationMinutes },
);

export const legacyShoppingBooking: Pick<
  CalendarCheckoutBookingService,
  "completeCheckout" | "getReceipt"
> = new CalendarCheckoutBookingService(
  shoppingCalendar,
  rateLimits,
  getRateLimitHmacSecret,
  stripeCheckout,
  shoppingGoogle,
  undefined,
  "shopping_walkthrough",
  {
    enabled: isBrandedWalkthroughEmailEnabled,
    delivery: new ShoppingWalkthroughEmailDelivery(
      resend,
      stripeCheckout,
      () => ({ from: getResendConfig().fromEmail, replyTo: getNotificationOwnerEmail() }),
      { payment: walkthroughPaymentEmail, booking: walkthroughBookingEmail },
      logger,
    ),
  },
);

const paidGoogle = new GoogleCalendarClient(getPaidBookingCalendarConfig);

const assessmentCalendar = new WalkthroughBookingService(
  new CalendarAvailabilityService(paidGoogle),
  paidGoogle,
  logger,
  undefined,
  { ...BOOKING_SCHEDULE, durationMinutes: 60 },
);

export const assessmentBooking = new CalendarCheckoutBookingService(
  assessmentCalendar,
  rateLimits,
  getRateLimitHmacSecret,
  stripeCheckout,
  paidGoogle,
  undefined,
  "workflow_assessment",
);

export const studyAbroadService = new StudyAbroadService(
  new StudyAbroadRepository(new AirtableClient(OUTREACH_BASE_ID, getAirtableToken)),
  new VercelBlobClient(getBlobReadWriteToken),
  walkthroughBooking,
  googleCalendar,
);

export function createPortfolioSeedSession(connection: string) {
  const client = createPrismaClient(connection);

  return {
    service: new PortfolioSeedService(new PrismaPortfolioSeedRepository(client)),
    disconnect: () => client.$disconnect(),
  };
}
