import type { Metadata } from "next";
import Link from "next/link";
import { shoppingAssistantOffer } from "@/app/_config/offers";
import { siteConfig } from "@/app/_config/site-metadata";
import { ServiceIntro } from "@/app/_components/service/ServiceIntro";
import { Walkthrough } from "@/app/_components/service/Walkthrough";
import { shoppingCheckoutIdSchema } from "@/contracts/shopping-assistant-booking.contract";
import { getShoppingAssistantPrice, isShoppingBookingReady } from "@/infrastructure/config/env";
import { CheckoutStatus } from "./_components/CheckoutStatus";
import { ShoppingBooking } from "./_components/ShoppingBooking";
import { shoppingAssistantMedia } from "./media";
import "./shopping-assistant.css";

const title = "Turn product enquiries into sales.";

const description =
  "Answer questions from your catalogue, recommend products in stock, and let shoppers review and approve their basket before sending them to your checkout.";

const contact = "mailto:freemanmadudili@gmail.com?subject=Shopping%20Assistant%20walkthrough";

const path = shoppingAssistantOffer.path;

export const metadata: Metadata = {
  title: "Shopping Assistant pilot",
  description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path, type: "website", images: [siteConfig.ogImage] },
  twitter: { card: "summary_large_image", title, description, images: [siteConfig.ogImage] },
};

export default async function ShoppingAssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string | string[]; session_id?: string | string[] }>;
}) {
  const amount = getShoppingAssistantPrice();

  const bookingEnabled = isShoppingBookingReady(amount);

  const price = amount
    ? new Intl.NumberFormat("en-GB", {
        style: "currency",
        currency: "GBP",
        minimumFractionDigits: amount % 100 === 0 ? 0 : 2,
      }).format(amount / 100)
    : null;

  const { checkout, session_id } = await searchParams;

  const returnedFromCheckout = checkout === "returned";

  const sessionId = returnedFromCheckout
    ? shoppingCheckoutIdSchema.safeParse(session_id).data
    : undefined;

  return (
    <>
      <div className="shopping-hero">
        <ServiceIntro title={title}>
          <p>{description}</p>
          <div className="shopping-actions">
            <a href="#shopping-demo" className="home-action">
              Watch the demo
            </a>
            {returnedFromCheckout ? (
              <a className="shopping-secondary-action" href="#booking-status">
                View booking status
              </a>
            ) : (
              <a className="shopping-secondary-action" href="#store-walkthrough">
                {bookingEnabled ? "Book a store walkthrough" : "See what’s in the walkthrough"}
              </a>
            )}
          </div>
        </ServiceIntro>

        <section id="shopping-demo" className="shopping-demo" aria-labelledby="shopping-demo-title">
          <h2 id="shopping-demo-title">See the journey from enquiry to checkout</h2>
          <Walkthrough label="Shopping assistant demo" media={shoppingAssistantMedia} />
        </section>
      </div>

      <section className="shopping-pilot" aria-labelledby="pilot-scope">
        <div>
          <h2 id="pilot-scope">Build around how your store sells.</h2>
          <p>
            I’ll look at where enquiries come in, what your team has to do to answer them, and where
            shoppers get stuck before checkout. Then we’ll design an assistant around your sales
            process and the systems your team already uses.
          </p>
          <p>
            The pilot gives us two things to measure. How many repeat enquiries still need your
            team’s attention, and how often shoppers go from asking a question to reaching checkout.
          </p>
        </div>
        <Link className="case-study-link" href="/work/jpscents">
          See related storefront work on JPScents <span aria-hidden="true">→</span>
        </Link>
      </section>

      <section
        id="store-walkthrough"
        className="shopping-session"
        aria-labelledby="walkthrough-title"
      >
        <div className="shopping-session-copy">
          <h2 id="walkthrough-title">A walkthrough for your store.</h2>
          <p>
            Bring your store link and a real customer enquiry. We’ll trace how your team handles it
            today, show where the assistant could help, and pick the first change worth testing.
          </p>
          <p>
            Within one working day, I’ll email you three bullets covering the workflow, the systems
            it needs, and your next step.
          </p>
        </div>
        <div className="shopping-session-booking">
          <p className="shopping-price">
            {amount === 0 ? "Free" : (price ?? "Walkthrough")}{" "}
            <span>· 25 minutes · Google Meet</span>
          </p>
          {bookingEnabled && !returnedFromCheckout && (
            <p>
              {price
                ? "Choose a time and pay securely with Stripe. Your Calendar invite confirms the booking."
                : "Choose a time and we’ll email your Calendar invitation."}
            </p>
          )}
          {price && (
            <p>
              <a href={contact}>Email to cancel</a> before the session for a full refund.
            </p>
          )}
          {!bookingEnabled && !returnedFromCheckout && (
            <>
              <a className="home-action" href={contact}>
                Email about a walkthrough
              </a>
              <p>Online booking is currently unavailable.</p>
            </>
          )}
        </div>
      </section>
      {checkout === "cancelled" && (
        <p className="shopping-checkout-status" role="status">
          You returned from checkout. Choose a time to book again. If you paid and your invitation
          hasn’t arrived, <a href={contact}>contact Freeman</a> before starting another payment.
        </p>
      )}
      {returnedFromCheckout ? (
        <CheckoutStatus key={sessionId} sessionId={sessionId} contact={contact} />
      ) : (
        bookingEnabled && <ShoppingBooking price={price} />
      )}
    </>
  );
}
