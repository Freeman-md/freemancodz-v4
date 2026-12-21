"use server";

import { isIP } from "node:net";
import { headers } from "next/headers";
import {
  outreachToolkitRegistrationSchema,
  type OutreachToolkitSignupStatus,
} from "@/contracts/outreach-toolkit.contract";
import { isVercelRuntime } from "@/infrastructure/config/env";
import { logger } from "@/infrastructure/logging/logger";
import { outreachToolkit } from "@/modules/composition";

async function requesterIdentity() {
  if (!isVercelRuntime()) {
    return "direct";
  }

  const address = (await headers()).get("x-vercel-forwarded-for") ?? "";

  switch (isIP(address)) {
    case 4:
      return address;
    case 6:
      return URL.parse(`http://[${address}]`)?.hostname ?? null;
    default:
      return null;
  }
}

export async function registerOutreachToolkit(
  _previous: OutreachToolkitSignupStatus,
  form: FormData,
): Promise<OutreachToolkitSignupStatus> {
  const input = outreachToolkitRegistrationSchema.safeParse({
    email: form instanceof FormData ? form.get("email") : null,
  });

  if (!input.success) {
    return "invalid_email";
  }

  try {
    const requester = await requesterIdentity();

    if (!requester) {
      return "unavailable";
    }

    return await outreachToolkit.register(input.data, requester);
  } catch {
    logger.error("outreach_toolkit.registration_unavailable");

    return "unavailable";
  }
}
