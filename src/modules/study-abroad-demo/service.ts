import "server-only";

import { z } from "zod";
import type { Logger } from "@/infrastructure/logging/logger";

const inviteSchema = z.string().regex(/^[0-9a-f]{32}$/);

const versionSchema = z.string().regex(/^v[1-9]\d{0,5}$/);

type DemoRecords = {
  findProspects(invite: string): Promise<{ invite?: string; campaigns: string[] }[]>;
  getPublishedVersion(campaignId: string): Promise<string | undefined>;
};

type DemoAccess =
  | { status: "invalid" }
  | { status: "unavailable" }
  | { status: "ready"; videoUrl: string; captionsUrl: string };

export class StudyAbroadDemoService {
  constructor(
    private readonly records: DemoRecords,
    private readonly signReadUrl: (pathname: string) => Promise<string>,
    private readonly campaignId: string,
    private readonly logger: Pick<Logger, "error">,
  ) {}

  async open(rawInvite: string): Promise<DemoAccess> {
    const invite = inviteSchema.safeParse(rawInvite);

    if (!invite.success) {
      return { status: "invalid" };
    }

    let stage = "prospect_lookup";

    try {
      const matches = await this.records.findProspects(invite.data);

      const [prospect] = matches;

      if (
        matches.length !== 1 ||
        prospect?.invite !== invite.data ||
        !prospect.campaigns.includes(this.campaignId)
      ) {
        return { status: "invalid" };
      }

      stage = "published_version";
      const version = versionSchema.parse(await this.records.getPublishedVersion(this.campaignId));

      stage = "playback_urls";
      const prefix = `study-abroad/${version}`;

      const [videoUrl, captionsUrl] = await Promise.all([
        this.signReadUrl(`${prefix}/walkthrough.mp4`),
        this.signReadUrl(`${prefix}/captions.vtt`),
      ]);

      return { status: "ready", videoUrl, captionsUrl };
    } catch {
      this.logger.error("study_abroad_demo.load_failed", { stage });

      return { status: "unavailable" };
    }
  }
}
