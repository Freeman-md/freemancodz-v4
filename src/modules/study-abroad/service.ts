import "server-only";

import type { AirtableClient } from "@/infrastructure/airtable/client";
import type { VercelBlobClient } from "@/infrastructure/vercel/blob-client";
import { PROSPECTS_TABLE_ID, WALKTHROUGH_PREFIX } from "./constants";
import { inviteSchema, prospectRecordsSchema } from "./schema";

export class StudyAbroadService {
  constructor(
    private readonly airtable: Pick<AirtableClient, "listRecords">,
    private readonly blob: Pick<VercelBlobClient, "readUrl">,
  ) {}

  async validateInvite(uuid: string): Promise<string | null> {
    const parsed = inviteSchema.safeParse(uuid);

    if (!parsed.success) {
      return null;
    }

    const query = new URLSearchParams({
      filterByFormula: `{UUID} = ${JSON.stringify(parsed.data)}`,
      maxRecords: "2",
    });

    query.append("fields[]", "UUID");

    const { records, offset } = prospectRecordsSchema.parse(
      await this.airtable.listRecords(PROSPECTS_TABLE_ID, query),
    );

    const [prospect, duplicate] = records;

    if (!prospect || duplicate || offset) {
      return null;
    }

    return prospect.id;
  }

  async loadVideo() {
    const [videoUrl, captionsUrl] = await Promise.all([
      this.blob.readUrl(`${WALKTHROUGH_PREFIX}/walkthrough.mp4`),
      this.blob.readUrl(`${WALKTHROUGH_PREFIX}/captions.vtt`),
    ]);

    return { videoUrl, captionsUrl };
  }
}
