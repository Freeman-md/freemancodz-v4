"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { steps } from "./content";
import { LandingActions } from "./LandingActions";
import { cardReveal, cardSpring } from "./motion";
import { outcomes } from "./project-evidence";
import { WorkflowAnimation } from "./WorkflowAnimation";
import { useLandingReducedMotion } from "./useLandingReducedMotion";
import { RevealHeading } from "./RevealHeading";

const sectionEnter = {
  hidden: {},
  show: { transition: { delayChildren: 0.1, staggerChildren: 0.08 } },
};

export function Process() {
  const reduced = useLandingReducedMotion();

  return (
    <section
      id="how"
      className="bg-white px-4 md:px-6 py-20 md:py-28"
      aria-labelledby="how-heading"
    >
      <div className="mx-auto max-w-site">
        <RevealHeading
          id="how-heading"
          className="max-w-2xl"
          text="From rough idea to working software"
        />
        <motion.ol
          initial={reduced ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          variants={sectionEnter}
          className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5"
        >
          {steps.map(({ id, scene, title, description }, index) => (
            <motion.li
              data-landing-reveal
              id={id}
              key={id}
              variants={cardReveal}
              whileHover={reduced ? undefined : { y: -4 }}
              transition={cardSpring}
              style={{ scrollMarginTop: 96 }}
              className="group flex cursor-default flex-col rounded-3xl bg-cream-100 p-7 md:p-8 transition-shadow duration-200 hover:shadow-soft"
            >
              <motion.div
                className="flex items-center justify-center"
                whileHover={reduced ? undefined : { scale: 1.04 }}
                transition={{ type: "spring", stiffness: 220, damping: 22 }}
              >
                <WorkflowAnimation scene={scene} className="block aspect-[4/3] w-48 md:w-56" />
              </motion.div>
              <span className="mt-6 block text-display-l text-brand-pink leading-none">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 text-heading-l text-ink">{title}</h3>
              <p className="mt-2 text-body-l text-ink-subtle">{description}</p>
            </motion.li>
          ))}
        </motion.ol>
      </div>
    </section>
  );
}

export function Results() {
  const reduced = useLandingReducedMotion();

  return (
    <section
      id="testimonials"
      className="bg-cream-100 py-20 md:py-28"
      aria-labelledby="testimonials-heading"
    >
      <div className="mx-auto max-w-site px-4 md:px-6">
        <div className="max-w-2xl">
          <h2 id="testimonials-heading" className="text-display-l md:text-display-xl text-ink">
            What colleagues say and what the projects delivered
          </h2>
          <p className="mt-4 text-heading-m text-ink-subtle">Project results and feedback.</p>
        </div>
      </div>
      <div className="relative mt-12 testimonials-marquee-viewport">
        <ul
          className="testimonials-marquee-track flex"
          aria-label="Testimonials and project outcomes"
        >
          {[...outcomes, ...outcomes].map(({ quote, name, label }, index) => (
            <li
              className="shrink-0 mr-5 w-[300px] md:w-[360px]"
              key={`${name}-${index}`}
              aria-hidden={index >= outcomes.length ? true : undefined}
            >
              <motion.div
                className="cursor-default rounded-3xl bg-white p-6 md:p-7 flex flex-col h-full transition-shadow duration-200 hover:shadow-soft"
                whileHover={reduced ? undefined : { y: -4 }}
                transition={cardSpring}
              >
                <div className="flex items-center gap-1 text-brand-yellow">
                  <Image
                    unoptimized
                    src="/images/landing/proof.svg"
                    className="h-4 w-4"
                    width="16"
                    height="16"
                    alt=""
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-4 text-body-l text-ink flex-1">{quote}</p>
                <div className="mt-5 flex items-center justify-between text-body-s text-ink-subtle">
                  <span className="text-label-m text-ink">{name}</span>
                  <span>{label}</span>
                </div>
              </motion.div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Closing() {
  const reduced = useLandingReducedMotion();

  return (
    <section
      className="relative bg-white px-4 md:px-6 py-20 md:py-28"
      aria-labelledby="final-cta-heading"
      id="contact"
      tabIndex={-1}
    >
      <motion.div
        data-landing-reveal
        initial={reduced ? false : { opacity: 0, y: 64 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ type: "spring", stiffness: 90, damping: 22, mass: 0.9 }}
        className="relative mx-auto max-w-site grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-10 items-center"
      >
        <div className="max-w-2xl text-center md:text-left">
          <h2
            id="final-cta-heading"
            className="text-display-l md:text-display-xl text-ink tracking-tight"
          >
            Have a project in mind?
          </h2>
          <p className="mt-5 text-heading-m text-ink-subtle">
            Tell me what you’re building or trying to improve.
          </p>
          <div className="mt-8">
            <LandingActions />
          </div>
        </div>
        <div className="hidden md:flex justify-center" aria-hidden="true">
          <WorkflowAnimation
            scene="idle"
            cover
            className="block aspect-[4/3] w-72 lg:w-80 xl:w-[360px]"
          />
        </div>
      </motion.div>
    </section>
  );
}
