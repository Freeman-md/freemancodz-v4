import assert from "node:assert/strict";

import type { BookingBrowser, BookingPage } from "./booking-browser";
import { studyAbroadBookingLocators } from "./study-abroad-browser-journey";

function fixtureControl() {
  const fixture = new URL("/control", process.env.STUDY_ABROAD_FIXTURE_ORIGIN);

  assert.equal(fixture.hostname, "127.0.0.1");

  return fixture;
}

export async function configureFixture(body: object) {
  const result = await fetch(fixtureControl(), { method: "POST", body: JSON.stringify(body) });

  assert.equal(result.status, 200);
}

export async function verifyStudyAbroadBooking(
  page: BookingPage,
  engine: BookingBrowser,
  phone: boolean,
  finishWalkthrough: () => Promise<void>,
) {
  const { booking, grid, slots, stepFrame } = studyAbroadBookingLocators(page);

  const firstSlot: string | null = await slots.first().getAttribute("data-booking-slot");

  const frameHeight = await stepFrame.evaluate((element: HTMLElement) => element.offsetHeight);

  assert.ok(frameHeight);
  assert.ok(firstSlot);
  await slots.first().click();
  assert.equal(await slots.first().getAttribute("aria-pressed"), "true");
  await booking.getByRole("button", { name: "Clear" }).click();
  assert.equal(await slots.first().getAttribute("aria-pressed"), "false");
  assert.equal(
    await slots.first().evaluate((element: HTMLElement) => element === document.activeElement),
    true,
  );
  await slots.first().click();
  await booking.getByRole("button", { name: "Book it" }).click();
  await booking.getByRole("form", { name: "Your details" }).waitFor();
  assert.equal(
    await stepFrame.evaluate((element: HTMLElement) => element.offsetHeight),
    frameHeight,
  );
  const name = booking.getByLabel("Name");

  const email = booking.getByLabel("Email");

  const confirm = booking.getByRole("button", { name: "Confirm booking" });

  assert.equal(await name.inputValue(), "");
  assert.equal(await email.inputValue(), "");
  await confirm.click();
  await booking.getByRole("alert").filter({ hasText: "Enter your name." }).waitFor();
  await booking.getByRole("alert").filter({ hasText: "Enter your email address." }).waitFor();
  assert.equal(
    await name.evaluate((element: HTMLElement) => element === document.activeElement),
    true,
  );
  await name.fill("Booking Fixture");
  await email.fill("invalid");
  await confirm.click();
  await booking.getByRole("alert").filter({ hasText: "Enter a valid email address." }).waitFor();
  assert.equal(
    await email.evaluate((element: HTMLElement) => element === document.activeElement),
    true,
  );
  const beforeBooking = await (await fetch(fixtureControl())).json();

  assert.deepEqual(beforeBooking.writes, []);
  await email.fill("visitor@example.test");
  if (!phone) {
    await booking.getByLabel("Note").fill("Discuss document intake");
  }

  await booking.getByRole("button", { name: "Back" }).click();
  await grid.waitFor();
  await booking.getByRole("button", { name: "Book it" }).click();
  assert.equal(await email.inputValue(), "visitor@example.test");

  await configureFixture({
    busy: [
      {
        start: firstSlot,
        end: new Date(Date.parse(firstSlot) + 30 * 60_000).toISOString(),
      },
    ],
    meetReady: false,
    meetReadsRemaining: phone ? 0 : 3,
    loseAirtableAcknowledgement: engine === "webkit" && phone,
  });
  await confirm.click();
  await booking
    .getByRole("alert")
    .filter({ hasText: "That time is no longer available" })
    .waitFor();
  await slots.first().waitFor();
  assert.equal(await grid.locator(`[data-booking-slot="${firstSlot}"]`).count(), 0);

  const replacement: string | null = await slots.first().getAttribute("data-booking-slot");

  assert.ok(replacement);
  await slots.first().click();
  await booking.getByRole("button", { name: "Book it" }).click();
  assert.equal(await name.inputValue(), "Booking Fixture");
  assert.equal(await email.inputValue(), "visitor@example.test");
  await confirm.click();

  if (phone) {
    await booking.getByRole("heading", { name: "Booked · invitation pending" }).waitFor();
    await configureFixture({ meetReady: true });
    await booking.getByRole("button", { name: "Retry invitation" }).click();
  }

  await booking.getByRole("heading", { name: "Call confirmed" }).waitFor();
  assert.equal(await booking.getByRole("button", { name: "Retry invitation" }).count(), 0);
  assert.equal(
    await stepFrame.evaluate((element: HTMLElement) => element.offsetHeight),
    frameHeight,
  );
  const recorded = await (await fetch(fixtureControl())).json();

  assert.deepEqual(recorded.writes, ["create", "save", "invite"]);
  assert.equal(recorded.events.length, 1);
  assert.deepEqual(recorded.events[0].attendees, [{ email: "visitor@example.test" }]);
  assert.deepEqual(recorded.calls, [
    {
      "Calendar Event ID": recorded.events[0].id,
      Prospect: ["recBookingFixture"],
      "Starts At": replacement,
      Name: "Booking Fixture",
      Email: "visitor@example.test",
      Note: phone ? "" : "Discuss document intake",
    },
  ]);

  await finishWalkthrough();
  assert.equal(await grid.locator(`[data-booking-slot="${replacement}"]`).count(), 0);
}
