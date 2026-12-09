import "server-only";

import { createHmac } from "node:crypto";
import type { ConsumeRateLimitInput, RateLimitResult, RateLimitStore } from "./rate-limit.types";
import { requireNonEmpty, validateRateLimitRules } from "./validation";

export class RateLimitService {
  constructor(
    private readonly repository: RateLimitStore,
    private readonly getHmacSecret: () => string,
  ) {}

  consume(input: ConsumeRateLimitInput): Promise<RateLimitResult> {
    return this.consumeTogether([input]);
  }

  async consumeTogether(inputs: readonly ConsumeRateLimitInput[]): Promise<RateLimitResult> {
    const now = new Date();

    const secret = this.getHmacSecret();

    return this.repository.consumeTogether(
      inputs.map((input) => {
        requireNonEmpty(input.scope, "Rate-limit scope");
        requireNonEmpty(input.identifier, "Rate-limit identifier");
        validateRateLimitRules(input.rules);

        const keyHash = createHmac("sha256", secret)
          .update(JSON.stringify([input.scope, input.identifier]), "utf8")
          .digest("hex");

        return { scope: input.scope, keyHash, rules: input.rules, now };
      }),
    );
  }
}
