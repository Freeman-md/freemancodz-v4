import {
  ArrowLeft,
  ArrowRight,
  CircleHelp,
  CloudRain,
  Search,
  ShoppingBag,
  Store,
  X,
} from "lucide-react";
import Image from "next/image";
import { rainySearch } from "./shopping-timeline";

const trainers = {
  city: {
    title: "City Trainer",
    colour: "Charcoal",
    price: "£68",
    details: ["Textile upper", "Cushioned insole"],
  },
  trail: {
    title: "Trail Trainer",
    colour: "Olive",
    price: "£82",
    details: ["Mesh lining", "Grip sole"],
  },
} as const;

type Trainer = keyof typeof trainers;

function TrainerPhoto({ shoe, reveal }: { shoe: Trainer; reveal?: boolean }) {
  const { colour, title } = trainers[shoe];

  return (
    <Image
      className="sa-photo"
      src={`/images/services-shopping/${shoe}-trainer.webp`}
      width={520}
      height={318}
      unoptimized
      loading="eager"
      alt={`${colour} ${title}`}
      data-reveal={reveal ? "" : undefined}
    />
  );
}

function TrainerCard({ shoe, reveal, open }: { shoe: Trainer; reveal?: boolean; open?: boolean }) {
  const { title, price } = trainers[shoe];

  return (
    <article
      className="sa-product"
      data-click={open ? shoe : undefined}
      data-reveal={reveal ? "" : undefined}
    >
      <TrainerPhoto shoe={shoe} />
      <div className="sa-product-copy">
        <h3>{title}</h3>
        <p>{price}</p>
      </div>
    </article>
  );
}

function TrainerDetail({ shoe }: { shoe: Trainer }) {
  const { title, price, details } = trainers[shoe];

  return (
    <section className="sa-view sa-detail-view" data-view={shoe} hidden>
      <p className="sa-crumb">
        <ArrowLeft /> Walking shoes
      </p>
      <div className="sa-detail">
        <TrainerPhoto shoe={shoe} reveal />
        <div className="sa-product-details" data-reveal="">
          <h3>{title}</h3>
          <p className="sa-price">{price}</p>
          <ul>
            {details.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
          <span className="sa-action">Add to basket</span>
        </div>
      </div>
    </section>
  );
}

export function ShoppingStorefront() {
  return (
    <div className="sa-window">
      <div className="sa-chrome">
        <span className="sa-shop-name">
          <Store /> Footwear
        </span>
        <div className="sa-tools">
          <span className="sa-basket" aria-label="Basket, 0 items">
            <ShoppingBag /> <span>0</span>
          </span>
          <span className="sa-close" data-click="close">
            <X />
          </span>
        </div>
      </div>
      <div className="sa-history">
        <section className="sa-view sa-search-view" data-view="search">
          <div className="sa-rain" data-reveal="">
            <CloudRain />
          </div>
          <h3 data-reveal="">Walking shoes</h3>
          <div className="sa-search-bar" data-reveal="">
            <span className="sa-search-value is-empty">
              <span data-query="">Search shoes</span>
              <span className="sa-caret" />
            </span>
            <span className="sa-action sa-search-action" data-click="search">
              Search
            </span>
          </div>
        </section>
        <section className="sa-view sa-results-view" data-view="results" hidden>
          <div className="sa-query-line" data-reveal="">
            <Search />
            <span>{rainySearch}</span>
          </div>
          <div className="sa-product-grid">
            <TrainerCard shoe="city" reveal open />
            <TrainerCard shoe="trail" reveal />
          </div>
        </section>
        <TrainerDetail shoe="city" />
        <section className="sa-view sa-suggestion-view" data-view="recommendation" hidden>
          <p className="sa-crumb">
            <ArrowLeft /> {trainers.city.title}
          </p>
          <h3 data-reveal="">You might also like</h3>
          <article className="sa-product sa-suggested-product" data-click="trail" data-reveal="">
            <TrainerPhoto shoe="trail" />
            <div className="sa-product-copy">
              <h4>{trainers.trail.title}</h4>
              <p>{trainers.trail.price}</p>
              <ArrowRight />
            </div>
          </article>
        </section>
        <TrainerDetail shoe="trail" />
        <section className="sa-view sa-decision-view" data-view="decision" hidden>
          <div className="sa-product-grid" data-reveal="">
            <TrainerCard shoe="city" />
            <TrainerCard shoe="trail" />
          </div>
          <p className="sa-question" data-question="">
            <CircleHelp />
            <span>Will either pair keep my feet dry?</span>
          </p>
        </section>
      </div>
    </div>
  );
}
