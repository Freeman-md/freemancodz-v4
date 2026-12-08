import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "../../_config/site-metadata";
import { SiteLayout } from "../../_components/layout/SiteLayout";
import { HomeAction } from "../../_portfolio/components/HomeAction";
import "../../_portfolio/homepage.css";
import { ShoppingAssistantDemo } from "./_components/ShoppingAssistantDemo";
import { shoppingAssistantMedia } from "./media";
import "./shopping-assistant.css";

const title = "A shopping assistant for your online store.";

const description =
  "I build shopping assistants that answer questions from your catalogue, help shoppers build a basket, and send them to your checkout.";

const path = "/services/shopping-assistant";

const email = "freemanmadudili@gmail.com";

const subject = "Shopping assistant pilot walkthrough";

const prompts = [
  "Store URL",
  "Checkout platform, if known",
  "What do shoppers ask your team most?",
];

const mailto = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
  prompts.map((prompt) => (prompt.endsWith("?") ? prompt : `${prompt}:`)).join("\r\n\r\n"),
)}`;

export const metadata: Metadata = {
  title: "Shopping assistant pilot",
  description,
  alternates: { canonical: path },
  openGraph: {
    title,
    description,
    url: path,
    type: "website",
    images: [siteConfig.ogImage],
  },
  twitter: { card: "summary_large_image", title, description, images: [siteConfig.ogImage] },
};

export default function ShoppingAssistantPage() {
  return (
    <SiteLayout>
      <article className="home-section site-page-section shopping-assistant">
        <div className="shopping-assistant-hero">
          <header className="shopping-assistant-intro">
            <h1>{title}</h1>
            <p>{description}</p>
            <div className="shopping-assistant-action">
              <HomeAction href={mailto}>Request a pilot walkthrough</HomeAction>
              <p>Opens a draft in your email app.</p>
            </div>
          </header>
          <ShoppingAssistantDemo media={shoppingAssistantMedia} />
        </div>

        <section className="shopping-assistant-section" aria-labelledby="pilot-scope">
          <h2 id="pilot-scope">Start with one store</h2>
          <p>
            If you already have a catalogue and checkout, we’ll start with a small set of products
            and the questions your team answers most. I’ll check how your catalogue connects and how
            to hand the basket to your existing checkout.
          </p>
          <p>
            The pilot tests whether your team answers fewer repetitive questions and shoppers get
            from advice to a basket more easily.
          </p>
          <Link className="shopping-assistant-link" href="/work/jpscents">
            Related storefront work: JPScents
          </Link>
        </section>

        <section className="shopping-assistant-section" aria-labelledby="ask-about-pilot">
          <h2 id="ask-about-pilot">See how it could work in your shop</h2>
          <p>
            Send me your store link and a question your team keeps answering. I’ll look at your shop
            and reply with a suggested walkthrough.
          </p>
          <div className="shopping-assistant-action">
            <HomeAction href={mailto}>Request a pilot walkthrough</HomeAction>
            <p>Opens a draft in your email app.</p>
          </div>
          <p>Using webmail? Start a message with these details:</p>
          <dl className="shopping-assistant-draft">
            <div>
              <dt>To</dt>
              <dd>{email}</dd>
            </div>
            <div>
              <dt>Subject</dt>
              <dd>{subject}</dd>
            </div>
            <div>
              <dt>Include</dt>
              <dd>
                <ul>
                  {prompts.map((prompt) => (
                    <li key={prompt}>{prompt}</li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </section>
      </article>
    </SiteLayout>
  );
}
