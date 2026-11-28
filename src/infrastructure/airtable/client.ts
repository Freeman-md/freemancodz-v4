import "server-only";

export class AirtableClient {
  constructor(
    private readonly baseId: string,
    private readonly getToken: () => string,
    private readonly request: typeof fetch = fetch,
  ) {}

  async listRecords(tableId: string, query: URLSearchParams): Promise<unknown> {
    const url = this.tableUrl(tableId);

    url.search = query.toString();

    const response = await this.call(url);

    if (!response.ok) {
      throw new Error("Airtable request failed.");
    }

    return response.json();
  }

  async upsertRecord(
    tableId: string,
    mergeField: string,
    fields: Record<string, string | string[]>,
  ) {
    const response = await this.call(this.tableUrl(tableId), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        performUpsert: { fieldsToMergeOn: [mergeField] },
        records: [{ fields }],
      }),
    });

    if ([400, 401, 403, 404, 422].includes(response.status)) {
      return { status: "rejected" } as const;
    }

    if (!response.ok) {
      throw new Error("Airtable write outcome is unavailable.");
    }

    const data: unknown = await response.json();

    return { status: "saved", data } as const;
  }

  private tableUrl(tableId: string) {
    return new URL(`https://api.airtable.com/v0/${this.baseId}/${tableId}`);
  }

  private call(url: URL, options: RequestInit = {}) {
    const headers = new Headers(options.headers);

    headers.set("Authorization", `Bearer ${this.getToken()}`);

    return this.request(url, {
      ...options,
      headers,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(4_000),
    });
  }
}
