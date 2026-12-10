import "server-only";

import { createHash, createHmac } from "node:crypto";
import type {
  ShoppingAvailability,
  ShoppingBookingInput,
  ShoppingBookingResult,
} from "@/contracts/shopping-assistant-booking.contract";
import type { RateLimitService } from "@/modules/rate-limit/service";
import type { WalkthroughBookingService } from "@/modules/walkthrough-booking";

const minute = 60_000;

function limitRule(id: string, identifier: string, limit: number, windowMs: number) {
  return { scope: `shopping-assistant:${id}`, identifier, rules: [{ id, limit, windowMs }] };
}

export class ShoppingAssistantBookingService {
  constructor(
    private readonly booking: Pick<
      WalkthroughBookingService,
      "getSlots" | "lookup" | "reserve" | "matches" | "sendInvitation"
    >,
    private readonly limits: Pick<RateLimitService, "consumeTogether">,
    private readonly getSecret: () => string,
  ) {}

  async getSlots(ip: string): Promise<ShoppingAvailability> {
    const allowed = await this.allow(limitRule("availability", ip, 20, 10 * minute)).catch(
      () => null,
    );

    if (!allowed) {
      return { status: allowed === null ? "unavailable" : "denied" };
    }

    return this.booking.getSlots();
  }

  async book(input: ShoppingBookingInput, ip: string): Promise<ShoppingBookingResult> {
    try {
      return await this.bookGuarded(input, ip);
    } catch (error) {
      if (error instanceof BookingGuardUnavailable) {
        return { status: "unavailable" };
      }

      throw error;
    }
  }

  private async bookGuarded(
    input: ShoppingBookingInput,
    ip: string,
  ): Promise<ShoppingBookingResult> {
    if (!(await this.allow(limitRule("submission", ip, 5, 15 * minute)))) {
      return { status: "denied" };
    }

    const name = input.name.replace(/\s+/g, " ");

    const email = input.email.toLowerCase();

    const startsAt = new Date(input.startsAt).toISOString();

    const eventId = createHash("sha256")
      .update(`shopping-assistant:${input.attemptId}`)
      .digest("hex");

    const proof = createHmac("sha256", this.getSecret())
      .update(JSON.stringify(["shopping-assistant", eventId, startsAt, name, email]))
      .digest("hex");

    const reservation = { eventId, startsAt, proof };

    let event = await this.booking.lookup(eventId);

    if (!event) {
      const result = await this.booking.reserve(
        reservation,
        {
          title: "Shopping Assistant walkthrough call",
          privateDescription: `Name: ${name}\nEmail: ${email}`,
        },
        () =>
          this.allow(
            limitRule("recipient", email, 2, 24 * 60 * minute),
            limitRule("global", "public", 4, 60 * minute),
          ),
      );

      if (result.status !== "reserved") {
        return { status: result.status };
      }

      event = result.event;
    }

    if (!this.booking.matches(event, reservation)) {
      return { status: "invalid_details" };
    }

    return this.booking.sendInvitation(event, reservation, email);
  }

  private async allow(...checks: ReturnType<typeof limitRule>[]) {
    try {
      const decision = await this.limits.consumeTogether(checks);

      return decision.allowed;
    } catch {
      throw new BookingGuardUnavailable();
    }
  }
}

class BookingGuardUnavailable extends Error {}
