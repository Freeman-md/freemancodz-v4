import type { Metadata } from "next";
import Link from "next/link";
import { ServiceIntro } from "@/app/_components/service/ServiceIntro";
import { siteConfig } from "../../_config/site-metadata";
import { ShoppingAssistantDemo } from "./_components/ShoppingAssistantDemo";
import { getShoppingAssistantMedia } from "./media";
import "./shopping-assistant.css";

const title = "A shopping assistant for your online store.";

const description =
  "I build shopping assistants that answer questions from your catalogue, help shoppers build a basket, and send them to your checkout.";

const path = "/services/shopping-assistant";

export const metadata: Metadata = {
  title: "Shopping assistant pilot",
  description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path, type: "website", images: [siteConfig.ogImage] },
  twitter: { card: "summary_large_image", title, description, images: [siteConfig.ogImage] },
};

export default function ShoppingAssistantPage() {
  return (
    <>
      <ServiceIntro title={title}>
        <p>{description}</p>
        <a href="#shopping-demo" className="home-action">
          Watch the demo
        </a>
      </ServiceIntro>
      <section
        id="shopping-demo"
        className="shopping-assistant-section"
        aria-labelledby="shopping-demo-title"
      >
        <h2 id="shopping-demo-title">From product question to confirmed basket</h2>
        <p>Sample catalogue</p>
        <ShoppingAssistantDemo
          media={getShoppingAssistantMedia()}
          transcript={
            <div className="shopping-assistant-transcript">
              <h3>Demo transcript</h3>
              <ol>
                <li>A shopper asks a product question in their own words.</li>
                <li>The assistant shows relevant products, with prices and availability.</li>
                <li>The shopper selects a product and reviews the exact change to their basket.</li>
                <li>The shopper approves the change and sees their updated basket.</li>
              </ol>
            </div>
          }
        />
        <p>
          Can’t book here? Email{" "}
          <a href="mailto:freemanmadudili@gmail.com">freemanmadudili@gmail.com</a>.
        </p>
      </section>
      <section className="shopping-assistant-section" aria-labelledby="pilot-scope">
        <h2 id="pilot-scope">Start with one store</h2>
        <p>
          If you already have a catalogue and checkout, we’ll start with a small set of products and
          the questions your team answers most. I’ll check how your catalogue connects and how to
          hand the basket to your existing checkout.
        </p>
        <p>
          The pilot tests whether your team answers fewer repetitive questions and shoppers get from
          advice to a basket more easily.
        </p>
        <Link href="/work/jpscents">Related storefront work: JPScents</Link>
      </section>
    </>
  );
}
