import assert from "node:assert/strict";
import test from "node:test";
import { AirtableClient } from "@/infrastructure/airtable/client";
import { StudyAbroadService } from "@/modules/study-abroad/service";

const INVITE = "00000000-0000-4000-8000-000000000001";

const PROSPECT = { id: "recFixture" };

const blob = { readUrl: async (path: string) => `https://blob.example.test/${path}` };

test("a unique UUID match returns the prospect ID with one UUID-only request", async () => {
  let requests = 0;

  const client = new AirtableClient(
    "appFixture",
    () => "fixture",
    async (input, options) => {
      requests++;
      const url = new URL(String(input));

      assert.equal(url.pathname, "/v0/appFixture/tbl9pOUEmRvpyY83l");
      assert.deepEqual(
        [...url.searchParams],
        [
          ["filterByFormula", `{UUID} = "${INVITE}"`],
          ["maxRecords", "2"],
          ["fields[]", "UUID"],
        ],
      );
      assert.equal(options?.cache, "no-store");

      return Response.json({ records: [PROSPECT] });
    },
  );

  assert.equal(await new StudyAbroadService(client, blob).validateInvite(INVITE), PROSPECT.id);
  assert.equal(requests, 1);
});

test("malformed UUIDs are rejected before Airtable is contacted", async () => {
  const service = new StudyAbroadService(
    { listRecords: async () => assert.fail("Airtable must not be called") },
    blob,
  );

  assert.equal(await service.validateInvite("invalid-invite"), null);
});

test("missing, duplicate and incomplete matches return no prospect", async () => {
  for (const page of [
    { records: [] },
    { records: [PROSPECT, { id: "recOtherFixture" }] },
    { records: [PROSPECT], offset: "next" },
  ]) {
    const service = new StudyAbroadService({ listRecords: async () => page }, blob);

    assert.equal(await service.validateInvite(INVITE), null);
  }
});

test("an Airtable outage stays an error", async () => {
  const client = new AirtableClient(
    "appFixture",
    () => "fixture",
    async () => {
      return new Response(null, { status: 503 });
    },
  );

  const service = new StudyAbroadService(client, blob);

  await assert.rejects(service.validateInvite(INVITE), /Airtable request failed/);
});

test("video loading reads the private v3 pair without a second Airtable lookup", async () => {
  const service = new StudyAbroadService(
    { listRecords: async () => assert.fail("Playback must not query Airtable") },
    blob,
  );

  assert.deepEqual(await service.loadVideo(), {
    videoUrl: "https://blob.example.test/study-abroad/v3/walkthrough.mp4",
    captionsUrl: "https://blob.example.test/study-abroad/v3/captions.vtt",
  });
});
