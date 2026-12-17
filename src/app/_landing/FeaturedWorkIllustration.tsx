"use client";

import { useInView } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Globe2,
  Search,
  Sparkles,
} from "lucide-react";
import { useRef } from "react";
import type { FeaturedWorkSlug } from "./featured-work-slugs";

function ShoppingIllustration() {
  return (
    <>
      <div className="featured-work-demo-label">
        <Search size={18} /> Find a fragrance
      </div>
      <div className="featured-shopping-preferences">
        <span>Fresh scents</span>
        <span>Under £40</span>
      </div>
      <div className="featured-shopping-options">
        <div className="featured-shopping-option" data-bottle="amber">
          Warm amber
        </div>
        <div className="featured-shopping-option featured-shopping-match" data-bottle="citrus">
          Citrus &amp; cedar
        </div>
        <div className="featured-shopping-option" data-bottle="rose">
          Soft rose
        </div>
      </div>
      <p className="featured-work-demo-result">
        <Sparkles size={16} /> Best match <ArrowRight size={15} />
        <span>View product</span>
      </p>
    </>
  );
}

function PaymentsIllustration() {
  return (
    <>
      <div className="featured-work-demo-label">
        <Globe2 size={18} /> International payment
      </div>
      <div className="featured-payment-currencies">
        <div>
          <small>You send</small>
          <strong>£250</strong>
          <span>GBP</span>
        </div>
        <ArrowRight size={19} />
        <div>
          <small>Recipient gets</small>
          <strong>€288</strong>
          <span>EUR</span>
        </div>
      </div>
      <p className="featured-payment-review">Review rate and fees before sending</p>
      <p className="featured-work-demo-result">
        <CheckCircle2 size={17} /> Payment confirmed
      </p>
    </>
  );
}

function BookingIllustration() {
  return (
    <>
      <div className="featured-work-demo-label">
        <CalendarDays size={18} /> Study-abroad enquiry
      </div>
      <p className="featured-booking-enquiry">“I’d like to discuss my study options.”</p>
      <div className="featured-booking-slots">
        <span>10:00</span>
        <span className="featured-booking-time">11:30</span>
        <span>14:00</span>
      </div>
      <p className="featured-work-demo-result">
        <Check size={17} /> Appointment confirmed <span>Tue · 11:30</span>
      </p>
    </>
  );
}

const illustrations = {
  jpscents: ShoppingIllustration,
  "pay4me-withradius": PaymentsIllustration,
  "study-abroad-workflow": BookingIllustration,
};

export function FeaturedWorkIllustration({ slug }: { slug: FeaturedWorkSlug }) {
  const preview = useRef<HTMLDivElement>(null);

  const hasEntered = useInView(preview, { amount: 0.6, once: true });

  const Illustration = illustrations[slug];

  return (
    <div
      aria-hidden="true"
      className="featured-work-visual"
      data-example={slug}
      data-animate={hasEntered || undefined}
      ref={preview}
    >
      <div className="featured-work-demo">
        <Illustration />
      </div>
    </div>
  );
}
