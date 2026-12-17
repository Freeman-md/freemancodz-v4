import { Clock3, UsersRound } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";
import { logger } from "@/infrastructure/logging/logger";
import { outreachToolkit } from "@/modules/composition";
import { registerOutreachToolkit } from "../_actions/register-toolkit";
import { OutreachToolkitForm } from "./OutreachToolkitForm";

async function OutreachToolkitSignupCount() {
  await connection();

  const count = await outreachToolkit.getPublishedSignupCount(new Date()).catch(() => {
    logger.error("outreach_toolkit.signup_count_unavailable");

    return null;
  });

  if (!count) {
    return null;
  }

  return (
    <p className="outreach-toolkit-badge outreach-toolkit-signups">
      <UsersRound size={15} aria-hidden="true" /> <span>{count}+ signups</span>
    </p>
  );
}

export function OutreachToolkitSignup() {
  return (
    <section
      className="outreach-toolkit-signup site-full-bleed"
      id="outreach-toolkit"
      aria-labelledby="outreach-toolkit-title"
    >
      <div className="outreach-toolkit-content site-content">
        <h2 id="outreach-toolkit-title">
          Get the <span className="outreach-toolkit-free">Free</span> Intelligent Outreach System
        </h2>
        <p className="outreach-toolkit-description">
          A complete toolkit to set up your own outreach workflow, from finding prospects to
          following up.
        </p>
        <div className="outreach-toolkit-offer">
          <p className="outreach-toolkit-badge">
            <Clock3 size={15} aria-hidden="true" /> Ready in 48 hours
          </p>
          <Suspense fallback={null}>
            <OutreachToolkitSignupCount />
          </Suspense>
        </div>
        <OutreachToolkitForm registerAction={registerOutreachToolkit} />
      </div>
    </section>
  );
}
