import Image from "next/image";
import Link from "next/link";
import { publishedOffers } from "../_config/offers";

export function LandingOffers() {
  return (
    <section id="services" className="landing-offers" aria-labelledby="offers-heading">
      <div className="max-w-site mx-auto">
        <h2 id="offers-heading" className="text-display-l md:text-display-xl text-ink">
          AI assistants built around how your business works
        </h2>
        <div className="landing-offer-list">
          {publishedOffers.map((offer) => (
            <article key={offer.path} className="landing-offer">
              <div className="landing-offer-copy">
                <h3 className="text-heading-xl text-ink">{offer.name}</h3>
                <p className="text-body-l">{offer.summary}</p>
                <Link className="landing-offer-link" href={offer.path}>
                  See the {offer.name} <span aria-hidden="true">→</span>
                </Link>
              </div>
              <Image
                className="landing-offer-poster"
                src={offer.poster}
                width={1920}
                height={1080}
                alt=""
                unoptimized
              />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
