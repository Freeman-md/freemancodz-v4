"use client";

import { easeOut, motion, useMotionTemplate, useScroll, useTransform } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { faqs, outcomes, projects, steps, topics } from "./content";
import { LandingActions } from "./LandingHero";
import {
  cardReveal,
  cardSpring,
  entrance,
  fadeUp,
  pillSpring,
  wordReveal,
  wordStagger,
} from "./motion";
import { useLandingReducedMotion } from "./useLandingReducedMotion";
import { WorkflowAnimation } from "./WorkflowAnimation";

const pillVariants = {
  rest: { y: 0, scale: 1 },
  hover: { y: -3, scale: 1.03 },
};

const sectionEnter = {
  hidden: {},
  show: { transition: { delayChildren: 0.1, staggerChildren: 0.08 } },
};

export function TopicRail() {
  const reduced = useLandingReducedMotion();

  const list = useRef<HTMLUListElement>(null);

  const [edges, setEdges] = useState({ previous: false, next: true });

  useEffect(() => {
    const container = list.current;

    if (!container) {
      return;
    }

    function updateEdges() {
      if (!container) {
        return;
      }

      setEdges({
        previous: container.scrollLeft > 24,
        next: container.scrollLeft < container.scrollWidth - container.clientWidth - 4,
      });
    }

    updateEdges();
    container.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges);

    return () => {
      container.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", updateEdges);
    };
  }, []);

  function scroll(direction: number) {
    const container = list.current;

    if (!container) {
      return;
    }

    const items = Array.from(container.children) as HTMLLIElement[];

    const firstVisible = items.findIndex((item) => item.offsetLeft >= container.scrollLeft + 12);

    const target = (firstVisible < 0 ? items.length - 1 : firstVisible) + direction;

    const left =
      target < 0
        ? 0
        : target >= items.length
          ? container.scrollWidth - container.clientWidth
          : items[target].offsetLeft - 16;

    container.scrollTo({ left: Math.max(0, left), behavior: reduced ? "instant" : "smooth" });
  }

  const mask =
    edges.previous || edges.next
      ? `linear-gradient(to right, ${edges.previous ? "transparent 0, black 5%" : "black 0"}, ${edges.next ? "black 95%, transparent 100%" : "black 100%"})`
      : "none";

  return (
    <section
      id="languages"
      className="relative bg-white py-6 md:py-10"
      aria-label="Explore services and selected projects"
    >
      <div className="relative mx-auto max-w-site">
        {[
          {
            label: "Previous topics",
            visible: edges.previous,
            side: "left-2 md:left-4",
            direction: -1,
            Icon: ChevronLeft,
          },
          {
            label: "Next topics",
            visible: edges.next,
            side: "right-2 md:right-4",
            direction: 1,
            Icon: ChevronRight,
          },
        ].map(({ label, visible, side, direction, Icon }) => (
          <motion.button
            key={label}
            type="button"
            aria-label={label}
            aria-hidden={!visible}
            tabIndex={visible ? 0 : -1}
            onClick={() => scroll(direction)}
            whileHover={reduced ? undefined : { scale: 1.08 }}
            whileTap={reduced ? undefined : { scale: 0.94 }}
            transition={pillSpring}
            style={{ y: "-50%" }}
            className={`absolute top-1/2 z-20 grid h-11 w-11 place-items-center rounded-full bg-white text-ink shadow-soft transition-opacity duration-200 ${side} ${visible ? "opacity-100" : "opacity-0 pointer-events-none"}`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </motion.button>
        ))}
        <ul
          ref={list}
          className="scroll-hide flex gap-3 md:gap-4 overflow-x-auto snap-x py-6 md:py-8 px-4 md:px-6"
          style={{
            overscrollBehaviorX: "contain",
            scrollPaddingLeft: "16px",
            maskImage: mask,
            WebkitMaskImage: mask,
          }}
        >
          {topics.map(({ label, href, image }) => (
            <li className="snap-start shrink-0" key={image}>
              <Link
                href={href}
                aria-label={label}
                className="block rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/60"
              >
                <motion.div
                  initial="rest"
                  animate="rest"
                  whileHover={reduced ? undefined : "hover"}
                  whileFocus={reduced ? undefined : "hover"}
                  variants={pillVariants}
                  transition={pillSpring}
                  className="inline-flex items-center gap-4 rounded-3xl bg-cream-100 px-6 py-3 transition-[background-color,box-shadow] duration-200 hover:bg-white hover:shadow-soft focus:bg-white focus:shadow-soft"
                >
                  <motion.span
                    variants={{ rest: { rotate: 0 }, hover: { rotate: 6 } }}
                    transition={pillSpring}
                    className="relative inline-block h-12 w-12 shrink-0"
                  >
                    <Image
                      unoptimized
                      src={image}
                      alt=""
                      width="48"
                      height="48"
                      className="block h-full w-full"
                      loading="lazy"
                      decoding="async"
                    />
                  </motion.span>
                  <motion.span
                    variants={{ rest: { x: 0 }, hover: { x: -2 } }}
                    transition={pillSpring}
                    className="text-label-l text-ink whitespace-nowrap"
                  >
                    {label}
                  </motion.span>
                  <motion.span
                    aria-hidden="true"
                    variants={{ rest: { opacity: 0, x: -6 }, hover: { opacity: 1, x: 0 } }}
                    transition={pillSpring}
                    className="-mr-1 inline-flex text-brand-blue"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </motion.span>
                </motion.div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function RevealHeading({ id, text, className }: { id: string; text: string; className?: string }) {
  const reduced = useLandingReducedMotion();

  return (
    <motion.div
      initial={reduced ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      className={className}
    >
      <motion.h2
        id={id}
        variants={wordStagger}
        className="text-display-l md:text-display-xl text-ink"
      >
        <span>
          {text.split(/(\s+)/).map((token, index) =>
            /^\s+$/.test(token) ? (
              token
            ) : (
              <motion.span
                data-landing-reveal
                key={index}
                variants={wordReveal}
                className="inline-block"
              >
                {token}
              </motion.span>
            ),
          )}
        </span>
      </motion.h2>
    </motion.div>
  );
}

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

export function Projects() {
  const reduced = useLandingReducedMotion();

  const region = useRef<HTMLElement>(null);

  const { scrollYProgress: progress } = useScroll({
    target: region,
    offset: ["start end", "start start"],
  });

  const edge = useTransform(progress, [0, 0.18, 0.94], [100, 96, 0], { ease: [easeOut, easeOut] });

  const wipe = useMotionTemplate`inset(0 ${edge}% 0 0)`;

  const opacity = useTransform(progress, [0.16, 0.68], [0, 1]);

  const x = useTransform(progress, [0.16, 0.68], [16, 0]);

  return (
    <section
      ref={region}
      id="moments"
      aria-labelledby="moments-heading"
      className="relative isolate overflow-hidden bg-white px-4 md:px-6 py-20 md:py-32"
    >
      <span id="work" tabIndex={-1} className="landing-anchor" />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 studio-project-stage"
        style={{ clipPath: reduced ? "none" : wipe }}
      />
      <motion.div
        className="studio-project-content relative z-10 mx-auto max-w-site"
        style={{ opacity: reduced ? 1 : opacity, x: reduced ? 0 : x }}
      >
        <div className="max-w-2xl">
          <h2
            id="moments-heading"
            className="text-display-l md:text-display-xl text-white tracking-tight"
          >
            Real problems behind the products I build
          </h2>
          <p className="mt-5 text-heading-m text-white/85">
            From finding the right product to routing the right request, here’s what clearer
            software looks like in practice.
          </p>
        </div>
        <ul
          className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          aria-label="Selected project problems and outcomes"
        >
          {projects.map(({ id, title, image, width, height, problem, result, caseStudy }) => (
            <li key={id} className="contents">
              <motion.div
                id={id}
                style={{ scrollMarginTop: 96 }}
                initial="rest"
                whileHover={reduced ? undefined : "hover"}
                className="group relative flex h-full cursor-default flex-col gap-6 rounded-3xl bg-white p-6 md:p-7 shadow-soft"
              >
                <motion.div
                  className="flex h-24 items-center justify-start"
                  variants={{
                    rest: { y: 0, rotate: 0, scale: 1 },
                    hover: { y: -2, rotate: -2, scale: 1.04 },
                  }}
                  transition={{ type: "spring", stiffness: 280, damping: 20 }}
                >
                  <Image
                    unoptimized
                    src={image}
                    alt=""
                    aria-hidden="true"
                    width={width}
                    height={height}
                    className="block h-full w-auto max-w-[112px] object-contain"
                    loading="lazy"
                    decoding="async"
                  />
                </motion.div>
                <h3 className="text-heading-l md:text-heading-xl text-ink leading-tight tracking-tight">
                  {title}
                </h3>
                <dl className="mt-auto space-y-3 border-t border-cream-200 pt-5">
                  <div className="space-y-1 text-right">
                    <dt className="sr-only">Problem</dt>
                    <dd className="m-0 space-y-1">
                      <span className="inline-block max-w-full rounded-2xl px-3.5 py-1.5 text-body-l leading-snug text-ink bg-glass-pill shadow-glass-pill backdrop-blur-xl backdrop-saturate-150">
                        <span lang="en">{problem}</span>
                      </span>
                    </dd>
                  </div>
                  <div className="grid grid-cols-[max-content_1fr] gap-x-3 gap-y-0.5">
                    <dt className="text-label-s uppercase tracking-wide text-ink/50 self-baseline mt-[3px]">
                      Result
                    </dt>
                    <dd className="m-0">
                      <p className="text-body-l text-ink">
                        {result.map(({ text, accent }) => (
                          <span
                            key={text}
                            lang="en"
                            className={accent ? "font-medium text-brand-blue" : undefined}
                          >
                            {text}
                          </span>
                        ))}
                      </p>
                    </dd>
                  </div>
                </dl>
                {caseStudy && (
                  <Link
                    href={caseStudy}
                    aria-label={`Read case study about ${title}`}
                    className="case-study-link"
                  >
                    Read case study <span aria-hidden="true">→</span>
                  </Link>
                )}
              </motion.div>
            </li>
          ))}
        </ul>
        <a href="#experience" className="case-study-link mt-6 text-ink">
          Experience <span aria-hidden="true">→</span>
        </a>
      </motion.div>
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

function FaqItem({ question, answer }: (typeof faqs)[number]) {
  const [open, setOpen] = useState(false);

  const id = useId();

  const reduced = useLandingReducedMotion();

  const textClass = "pr-12 text-body-l text-ink-subtle";

  const paragraphs = answer.map((paragraph, index) => (
    <p key={index} className={answer.length === 1 ? `pb-6 ${textClass}` : undefined}>
      {paragraph.map((part, partIndex): ReactNode =>
        "href" in part && part.href ? (
          <Link
            key={partIndex}
            href={part.href}
            className="text-brand-blue transition-opacity duration-200 hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/60 rounded-sm"
          >
            {part.text}
          </Link>
        ) : (
          part.text
        ),
      )}
    </p>
  ));

  return (
    <motion.div data-landing-reveal variants={fadeUp}>
      <div className="group transition-colors duration-200 hover:bg-cream-100/60 -mx-2 px-2 rounded-lg">
        <h3>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
            className="flex w-full cursor-pointer items-center justify-between gap-6 py-5 text-left text-heading-s md:text-heading-l text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/60 rounded-lg"
          >
            <span>{question}</span>
            <motion.span
              aria-hidden="true"
              animate={{ rotate: open ? 45 : 0 }}
              whileHover={reduced ? undefined : { scale: 1.1 }}
              transition={reduced ? { duration: 0 } : pillSpring}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream-100 text-brand-blue group-hover:bg-cream-200"
            >
              <Plus className="h-5 w-5" />
            </motion.span>
          </button>
        </h3>
        <motion.div
          id={id}
          initial={false}
          animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
          transition={{ duration: reduced ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
          inert={!open}
          className="overflow-hidden"
        >
          {paragraphs.length === 1 ? (
            paragraphs
          ) : (
            <div className={`pb-6 space-y-4 ${textClass}`}>{paragraphs}</div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}

export function Faq() {
  const reduced = useLandingReducedMotion();

  return (
    <section
      id="faq"
      className="bg-white px-4 md:px-6 py-20 md:py-28"
      aria-labelledby="faq-heading"
    >
      <div className="mx-auto max-w-3xl">
        <RevealHeading id="faq-heading" text="Frequently asked questions" />
        <motion.div
          initial={reduced ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          variants={entrance}
          className="mt-10 divide-y divide-cream-300 border-b border-cream-300"
        >
          {faqs.map((faq) => (
            <FaqItem {...faq} key={faq.question} />
          ))}
        </motion.div>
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
