import { OfferEnquiry } from "./OfferEnquiry";
import { OfferPlayback } from "./OfferPlayback";
import { OfferScheduling } from "./OfferScheduling";
import { OfferShopping } from "./OfferShopping";
import { OfferStudy } from "./OfferStudy";

function Words({ text }: { text: string }) {
  return text.split(/(\s+)/).map((word, index) =>
    word.trim() ? (
      <span data-offer-word="" key={index}>
        {word}
      </span>
    ) : (
      word
    ),
  );
}

function OfferHeadline() {
  return (
    <h2 id="services-offer-title" className="offer-headline">
      <span data-headline-beat="0">
        <Words text="I build reliable workflows around" />
      </span>{" "}
      <span data-headline-beat="0">
        <mark className="offer-emphasis offer-emphasis-tools">
          <Words text="the tools you already use" />
        </mark>
      </span>{" "}
      <span data-headline-beat="1">
        <Words text="to reduce" />{" "}
        <mark className="offer-emphasis offer-emphasis-handoffs">
          <Words text="manual handoffs" />
        </mark>
      </span>{" "}
      <span data-headline-beat="2">
        <Words text="and save you" />{" "}
        <mark className="offer-emphasis offer-emphasis-value">
          <Words text="time and money" />
        </mark>
        <span data-offer-word="">.</span>
      </span>
    </h2>
  );
}

export function ServicesOfferIntroduction() {
  return (
    <section
      id="services-offer-introduction"
      className="offer-introduction site-full-bleed"
      aria-labelledby="services-offer-title"
    >
      <div className="site-content">
        <OfferPlayback
          heading={<OfferHeadline />}
          study={<OfferStudy />}
          shopping={<OfferShopping />}
          enquiry={<OfferEnquiry />}
          scheduling={<OfferScheduling />}
        />
      </div>
    </section>
  );
}
