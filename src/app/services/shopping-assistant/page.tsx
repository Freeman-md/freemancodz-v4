import type { Metadata } from "next";
import Link from "next/link";
import { shoppingAssistantOffer } from "@/app/_config/offers";
import { siteConfig } from "@/app/_config/site-metadata";
import { ServiceIntro } from "@/app/_components/service/ServiceIntro";
import { Walkthrough } from "@/app/_components/service/Walkthrough";
import { getShoppingAssistantPrice, isShoppingBookingReady } from "@/infrastructure/config/env";
import { ShoppingBooking } from "./_components/ShoppingBooking";
import { shoppingAssistantMedia } from "./media";
import "./shopping-assistant.css";

const title = "Help shoppers choose what to buy.";

const description =
  "Give shoppers answers about your products, prices and availability, then help them build a basket and get to your existing checkout.";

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
  searchParams: Promise<{ checkout?: string | string[] }>;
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

  const { checkout } = await searchParams;

  return (
    <>
      <div className="shopping-hero">
        <ServiceIntro title={title}>
          <p>{description}</p>
          <div className="shopping-actions">
            <a href="#shopping-demo" className="home-action">
              Watch the demo
            </a>
            <a className="shopping-secondary-action" href="#store-walkthrough">
              {bookingEnabled ? "Book a store walkthrough" : "See what’s in the walkthrough"}
            </a>
          </div>
        </ServiceIntro>

        <section id="shopping-demo" className="shopping-demo" aria-labelledby="shopping-demo-title">
          <h2 id="shopping-demo-title">From product question to basket</h2>
          <Walkthrough
            label="Shopping assistant demo"
            media={shoppingAssistantMedia}
            transcript={
              <details className="shopping-transcript">
                <summary>Demo transcript</summary>
                <ol>
                  <li>A shopper asks a product question in their own words.</li>
                  <li>The assistant shows relevant products, with prices and availability.</li>
                  <li>The shopper chooses a product and reviews the exact basket change.</li>
                  <li>
                    They approve the change and see their updated basket and a checkout preview.
                  </li>
                </ol>
              </details>
            }
          />
          <p className="shopping-demo-note">Sample catalogue and checkout preview</p>
        </section>
      </div>

      <section className="shopping-pilot" aria-labelledby="pilot-scope">
        <div>
          <h2 id="pilot-scope">Start with one store.</h2>
          <p>
            We’ll pick one product category and the questions your team answers most. I’ll check how
            to connect your catalogue and hand the basket to your existing checkout.
          </p>
          <p>
            The pilot tests whether staff can spend less time on repeat questions and shoppers can
            get from advice to a basket more easily.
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
            Bring your store link and one question your team keeps answering. We’ll walk through the
            assistant, look at your current setup, and choose the first workflow worth testing.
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
          {bookingEnabled && (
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
          {!bookingEnabled && (
            <>
              <a className="home-action" href={contact}>
                Email about a walkthrough
              </a>
              <p>Online booking is currently unavailable.</p>
            </>
          )}
        </div>
      </section>
      {checkout === "returned" && (
        <p className="shopping-checkout-status" role="status">
          If Stripe accepted your payment, we’ll check your slot and send a Calendar invite with a
          Meet link. If the slot has been taken, we’ll refund the payment.{" "}
          <a href={contact}>Need help?</a>
        </p>
      )}
      {checkout === "cancelled" && (
        <p className="shopping-checkout-status" role="status">
          You returned from checkout. Choose a time to book again. If you paid and your invitation
          hasn’t arrived, <a href={contact}>contact Freeman</a> before starting another payment.
        </p>
      )}
      {bookingEnabled && checkout !== "returned" && <ShoppingBooking price={price} />}
    </>
  );
}
