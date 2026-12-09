import assert from "node:assert/strict";
import test from "node:test";
import { AirtableClient } from "@/infrastructure/airtable/client";
import { CalendarAvailabilityService } from "@/infrastructure/google-calendar/service";
import { StudyAbroadRepository } from "@/modules/study-abroad/repository";
import { WalkthroughBookingService } from "@/modules/walkthrough-booking";
import { StudyAbroadService } from "@/modules/study-abroad/service";

const INVITE = "00000000-0000-4000-8000-000000000001";

const PROSPECT = { id: "recFixture" };

const blob = { readUrl: async (path: string) => `https://blob.example.test/${path}` };

function createService(airtable: Pick<AirtableClient, "listRecords">) {
  const unused = async () => assert.fail("Only the walkthrough dependencies should be called");

  return new StudyAbroadService(
    new StudyAbroadRepository({
      listRecords: airtable.listRecords.bind(airtable),
      upsertRecord: unused,
    }),
    blob,
    new WalkthroughBookingService(
      new CalendarAvailabilityService({ getBusyPeriods: unused }),
      {
        getEvent: unused,
        createEvent: unused,
        inviteGuest: unused,
      },
      { info: () => {} },
    ),
    { deleteEvent: unused },
  );
}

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

  assert.equal(await createService(client).validateInvite(INVITE), PROSPECT.id);
  assert.equal(requests, 1);
});

test("malformed UUIDs are rejected before Airtable is contacted", async () => {
  const service = createService({
    listRecords: async () => assert.fail("Airtable must not be called"),
  });

  assert.equal(await service.validateInvite("invalid-invite"), null);
});

test("missing, duplicate and incomplete matches return no prospect", async () => {
  for (const page of [
    { records: [] },
    { records: [PROSPECT, { id: "recOtherFixture" }] },
    { records: [PROSPECT], offset: "next" },
  ]) {
    const service = createService({ listRecords: async () => page });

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

  const service = createService(client);

  await assert.rejects(service.validateInvite(INVITE), /Airtable request failed/);
});

test("video loading reads the current private pair without a second Airtable lookup", async () => {
  const service = createService({
    listRecords: async () => assert.fail("Playback must not query Airtable"),
  });

  assert.deepEqual(await service.loadVideo(), {
    videoUrl: "https://blob.example.test/study-abroad/current/walkthrough.mp4",
    captionsUrl: "https://blob.example.test/study-abroad/current/captions.vtt",
  });
});
