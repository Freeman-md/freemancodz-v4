import "server-only";

import type { OutreachToolkitRegistration } from "@/contracts/outreach-toolkit.contract";
import type { RateLimitService } from "@/modules/rate-limit/public-types";
import type { OutreachToolkitRepository } from "./repository";

const requesterRules = [{ id: "registration-burst", limit: 20, windowMs: 600_000 }];

const emailRules = [{ id: "registration-repeat", limit: 6, windowMs: 3_600_000 }];

const signupMilestoneStep = 10;

export class OutreachToolkitService {
  readonly signupMilestoneBaseline = 7;

  constructor(
    private readonly repository: Pick<
      OutreachToolkitRepository,
      "register" | "countRegistrationsBefore"
    >,
    private readonly rateLimits: Pick<RateLimitService, "consumeTogether">,
  ) {}

  async register(
    { email }: OutreachToolkitRegistration,
    requester: string,
  ): Promise<"registered" | "rate_limited"> {
    const allowance = await this.rateLimits.consumeTogether([
      { scope: "outreach-toolkit-requester", identifier: requester, rules: requesterRules },
      { scope: "outreach-toolkit-email", identifier: email, rules: emailRules },
    ]);

    if (!allowance.allowed) {
      return "rate_limited";
    }

    await this.repository.register(email);

    return "registered";
  }

  async getPublishedSignupMilestone(asOf: Date): Promise<number> {
    // Keep today's registrations out of the public badge so it cannot react to a submission.
    const startOfDay = new Date(asOf);

    startOfDay.setUTCHours(0, 0, 0, 0);
    const count = await this.repository.countRegistrationsBefore(startOfDay);

    const total = this.signupMilestoneBaseline + count;

    return Math.max(this.signupMilestoneBaseline, total - (total % signupMilestoneStep));
  }
}
