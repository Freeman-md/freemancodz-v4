import "server-only";

export class AirtableClient {
  constructor(
    private readonly baseId: string,
    private readonly getToken: () => string,
    private readonly request: typeof fetch = fetch,
  ) {}

  async listRecords(tableId: string, query: URLSearchParams): Promise<unknown> {
    const url = new URL(`https://api.airtable.com/v0/${this.baseId}/${tableId}`);

    url.search = query.toString();

    const response = await this.request(url, {
      headers: { Authorization: `Bearer ${this.getToken()}` },
      cache: "no-store",
      signal: AbortSignal.timeout(4_000),
    });

    if (!response.ok) {
      throw new Error("Airtable request failed.");
    }

    return response.json();
  }
}
