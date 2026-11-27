import assert from "node:assert/strict";
import test from "node:test";
import { AirtableStudyAbroadDemoClient } from "@/infrastructure/airtable/study-abroad-demo.client";
import { StudyAbroadDemoService } from "@/modules/study-abroad-demo/service";

const campaignId = "recFixtureCampaign";

const firstInvite = "a".repeat(32);

const secondInvite = "b".repeat(32);

function createDemo() {
  const invites = new Map([
    [firstInvite, [campaignId]],
    [secondInvite, [campaignId]],
  ]);

  let version = "v2";

  let failLookup = false;

  const requests: URL[] = [];

  const signed: string[] = [];

  const errors: unknown[] = [];

  const airtable = new AirtableStudyAbroadDemoClient(
    () => "fixture",
    async (url, options) => {
      const request = new URL(String(url));

      requests.push(request);
      assert.equal(options?.cache, "no-store");
      if (failLookup) {
        return new Response(null, { status: 503 });
      }

      if (request.searchParams.get("maxRecords") === "2") {
        const filter = request.searchParams.get("filterByFormula");

        assert.deepEqual(request.searchParams.getAll("fields[]"), ["Demo Invite", "Campaign"]);
        const matching = Array.from(invites).flatMap(([invite, campaigns]) =>
          filter === `{Demo Invite} = "${invite}"`
            ? campaigns.map((campaign) => ({
                fields: { "Demo Invite": invite, Campaign: [campaign] },
              }))
            : [],
        );

        return Response.json({ records: matching });
      }

      assert.equal(request.searchParams.get("filterByFormula"), `RECORD_ID() = "${campaignId}"`);
      assert.deepEqual(request.searchParams.getAll("fields[]"), ["Published Demo Version"]);

      return Response.json({ records: [{ fields: { "Published Demo Version": version } }] });
    },
  );

  const service = new StudyAbroadDemoService(
    airtable,
    async (pathname) => {
      signed.push(pathname);

      return `https://private.example/${pathname}`;
    },
    campaignId,
    { error: (...args) => errors.push(args) },
  );

  return {
    service,
    invites,
    requests,
    signed,
    errors,
    setVersion: (next: string) => {
      version = next;
    },
    failLookup: () => {
      failLookup = true;
    },
  };
}

test("distinct Airtable invites play the current video and keep working after a version change", async () => {
  const { service, setVersion } = createDemo();

  const v2 = {
    status: "ready",
    videoUrl: "https://private.example/study-abroad/v2/walkthrough.mp4",
    captionsUrl: "https://private.example/study-abroad/v2/captions.vtt",
  };

  assert.deepEqual(await service.open(firstInvite), v2);
  assert.deepEqual(await service.open(secondInvite), v2);

  setVersion("v3");
  assert.deepEqual(await service.open(firstInvite), {
    status: "ready",
    videoUrl: "https://private.example/study-abroad/v3/walkthrough.mp4",
    captionsUrl: "https://private.example/study-abroad/v3/captions.vtt",
  });
});

test("malformed, nonexistent, duplicate and wrong-campaign invites get no media URLs", async () => {
  const { service, invites, requests, signed } = createDemo();

  const unavailable = { status: "invalid" };

  assert.deepEqual(await service.open("'bad-token'"), unavailable);
  assert.equal(requests.length, 0);
  assert.deepEqual(await service.open("c".repeat(32)), unavailable);

  invites.set(firstInvite, [campaignId, "recOtherCampaign"]);
  invites.set(secondInvite, ["recOtherCampaign"]);
  assert.deepEqual(await service.open(firstInvite), unavailable);
  assert.deepEqual(await service.open(secondInvite), unavailable);
  assert.equal(requests.length, 3);
  assert.deepEqual(signed, []);
});

test("an invalid publication or Airtable outage returns a safe unavailable response", async () => {
  const { service, setVersion, failLookup, signed, errors } = createDemo();

  setVersion("../unpublished");
  assert.deepEqual(await service.open(firstInvite), { status: "unavailable" });

  failLookup();
  assert.deepEqual(await service.open(secondInvite), { status: "unavailable" });
  assert.deepEqual(signed, []);
  assert.deepEqual(errors, [
    ["study_abroad_demo.load_failed", { stage: "published_version" }],
    ["study_abroad_demo.load_failed", { stage: "prospect_lookup" }],
  ]);
});
