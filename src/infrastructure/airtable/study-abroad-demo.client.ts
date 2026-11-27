import "server-only";

import { z } from "zod";

const baseUrl = "https://api.airtable.com/v0/appQz7S65KE7SkkM7";

const prospectsTable = "tbl9pOUEmRvpyY83l";

const campaignsTable = "tblvO2bsbEADrcmV3";

const inviteField = "Demo Invite";

const campaignField = "Campaign";

const versionField = "Published Demo Version";

const prospectsSchema = z.object({
  records: z
    .array(
      z.object({
        fields: z.object({
          [inviteField]: z.string().optional(),
          [campaignField]: z.array(z.string()).optional(),
        }),
      }),
    )
    .max(2),
  offset: z.string().optional(),
});

const campaignsSchema = z.object({
  records: z
    .array(z.object({ fields: z.object({ [versionField]: z.string().optional() }) }))
    .max(1),
});

export class AirtableStudyAbroadDemoClient {
  constructor(
    private readonly getToken: () => string,
    private readonly request: typeof fetch = fetch,
  ) {}

  async findProspects(invite: string) {
    const query = new URLSearchParams({
      filterByFormula: `{${inviteField}} = ${JSON.stringify(invite)}`,
      maxRecords: "2",
    });

    query.append("fields[]", inviteField);
    query.append("fields[]", campaignField);

    const page = prospectsSchema.parse(await this.read(prospectsTable, query));

    if (page.offset && page.records.length < 2) {
      throw new Error("Airtable returned an incomplete demo invite lookup");
    }

    return page.records.map(({ fields }) => ({
      invite: fields[inviteField],
      campaigns: fields[campaignField] ?? [],
    }));
  }

  async getPublishedVersion(campaignId: string) {
    const query = new URLSearchParams({
      filterByFormula: `RECORD_ID() = ${JSON.stringify(campaignId)}`,
      maxRecords: "1",
    });

    query.append("fields[]", versionField);

    const page = campaignsSchema.parse(await this.read(campaignsTable, query));

    return page.records[0]?.fields[versionField];
  }

  private async read(pathname: string, query: URLSearchParams): Promise<unknown> {
    const url = new URL(`${baseUrl}/${pathname}`);

    url.search = query.toString();

    const response = await this.request(url, {
      headers: { Authorization: `Bearer ${this.getToken()}` },
      cache: "no-store",
      signal: AbortSignal.timeout(4_000),
    });

    if (!response.ok) {
      throw new Error("Airtable demo request failed");
    }

    return response.json();
  }
}
