"use client";

import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ThemeToggle } from "../_components/layout/ThemeToggle";
import { buttonSpring, entrance, fadeUp } from "./motion";
import { useLandingReducedMotion } from "./useLandingReducedMotion";
import { WorkflowAnimation } from "./WorkflowAnimation";

const contact = "mailto:freemanmadudili@gmail.com";

const navigation = [
  { href: "#how", label: "What I do" },
  { href: "/work", label: "Work" },
  { href: "#services", label: "Services" },
  { href: "#testimonials", label: "Results" },
  { href: "#faq", label: "FAQ" },
];

const callsToAction = [
  {
    href: "/work",
    label: "Browse case studies",
    overline: "Explore my",
    title: "Case studies",
    icon: "work",
    width: 186.5,
  },
  {
    href: contact,
    label: "Email Freeman Madudili",
    overline: "Get in touch",
    title: "Email Me",
    icon: "mail",
    width: 181,
  },
];

const topicsInHero = [
  "Products",
  "Mobile apps",
  "E-commerce",
  "Automation",
  "Practical AI",
  "Intake",
  "Payments",
  "Interfaces",
  "Integrations",
  "JPScents",
  "Debby Art",
  "WithRadius",
  "Email PA",
  "AI guidance",
  "Study abroad",
];

const topicVariants = {
  hidden: { opacity: 0, x: 12 },
  show: { opacity: 1, x: 0, transition: { duration: 0.24, ease: [0.23, 1, 0.32, 1] as const } },
  exit: { opacity: 0, x: -12, transition: { duration: 0.18, ease: [0.23, 1, 0.32, 1] as const } },
};

export function LandingHeader() {
  const { scrollY } = useScroll();

  const navScroll = useTransform(scrollY, [0, 120], [0, 1]);

  const blur = useTransform(navScroll, (value) => `blur(${value * 14}px) saturate(140%)`);

  return (
    <header className="fixed inset-x-0 top-0 z-50 pt-4 px-4 md:px-6">
      <motion.div
        className="mx-auto flex max-w-site items-center justify-between gap-4 studio-nav rounded-full border border-white/0 px-3 py-2 md:pl-6 md:pr-3"
        style={{
          ...{ "--nav-scroll": navScroll },
          backdropFilter: blur,
          WebkitBackdropFilter: blur,
        }}
      >
        <Link
          href="/"
          aria-label="Freeman Madudili home"
          className="studio-wordmark shrink-0 rounded-full text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/60"
        >
          {/* This is the supplied brand vector, served directly with its intrinsic dimensions. */}
          <Image
            unoptimized
            src="/images/landing/wordmark.svg"
            alt=""
            aria-hidden="true"
            className="block h-7 w-auto"
            width="114"
            height="28"
          />
        </Link>
        <nav className="hidden md:flex items-center gap-2" aria-label="Primary">
          {navigation.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex h-10 items-center px-3 rounded-full text-body-m text-ink/70 transition-colors duration-200 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/60"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="studio-actions">
          <a
            href={contact}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Contact Freeman Madudili"
            className="studio-contact inline-flex cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-full bg-brand-blue transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand-blue/60"
            style={{ minWidth: 121 }}
          >
            Let’s talk
          </a>
          <ThemeToggle />
        </div>
      </motion.div>
    </header>
  );
}

export function LandingActions() {
  return (
    <div className="flex flex-col items-center gap-3 md:flex-row md:items-center">
      {callsToAction.map(({ href, label, overline, title, icon, width }) => (
        <motion.a
          key={href}
          href={href}
          target={href === contact ? "_blank" : undefined}
          rel={href === contact ? "noopener noreferrer" : undefined}
          aria-label={label}
          className="group inline-flex items-center justify-center gap-3 h-14 px-6 rounded-full cursor-pointer hover:shadow-soft transition-[background-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-blue/60 bg-black text-white hover:bg-grey-600"
          style={{ width }}
          initial="rest"
          animate="rest"
          whileHover="hover"
          whileTap="tap"
          variants={{
            rest: { y: 0, scale: 1 },
            hover: { y: -2, scale: 1.02 },
            tap: { scale: 0.98 },
          }}
          transition={buttonSpring}
        >
          <Image
            unoptimized
            src={"/images/landing/" + icon + ".svg"}
            alt=""
            aria-hidden="true"
            width="28"
            height="28"
            className="h-7 w-7 shrink-0"
          />
          <span className="text-left">
            <motion.span
              className="block text-body-s leading-none opacity-80"
              variants={{ rest: { y: 0 }, hover: { y: -1 } }}
            >
              {overline}
            </motion.span>
            <motion.span
              className="block text-label-l leading-none mt-1"
              variants={{ rest: { y: 0 }, hover: { y: -2 } }}
            >
              {title}
            </motion.span>
          </span>
        </motion.a>
      ))}
    </div>
  );
}

function RotatingTopic() {
  const reduced = useLandingReducedMotion();

  const [index, setIndex] = useState(0);

  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduced || paused) {
      return;
    }

    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % topicsInHero.length),
      2350,
    );

    return () => window.clearInterval(timer);
  }, [reduced, paused]);

  return (
    <div
      className="tracking-tight max-w-full overflow-hidden text-ink text-[clamp(18px,2.6vw,28px)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <span aria-hidden="true" className="flex items-baseline justify-center min-h-[1em]">
        <AnimatePresence mode="wait">
          <motion.span
            data-landing-reveal
            dir="ltr"
            key={index}
            initial={reduced ? false : "hidden"}
            animate="show"
            exit="exit"
            variants={topicVariants}
            className="inline-block bg-gradient-brand-blue bg-clip-text text-transparent whitespace-nowrap"
            style={{ paddingBottom: "0.08em" }}
          >
            {topicsInHero[index]}
          </motion.span>
        </AnimatePresence>
      </span>
    </div>
  );
}

export function LandingHero() {
  const reduced = useLandingReducedMotion();

  const [intro, setIntro] = useState(true);

  const finishIntro = useCallback(() => setIntro(false), []);

  const { scrollY } = useScroll();

  const y = useTransform(scrollY, [0, 600], [0, -40]);

  return (
    <section
      id="top"
      tabIndex={-1}
      className="relative overflow-hidden bg-white min-h-[100svh] flex flex-col items-center justify-center pt-20 md:pt-24 pb-6 md:pb-10"
      aria-labelledby="hero-heading"
    >
      <motion.div
        initial={reduced ? false : "hidden"}
        animate="show"
        variants={entrance}
        className="mx-auto w-full max-w-4xl px-4 md:px-6 flex flex-col items-center text-center"
      >
        <motion.div data-landing-reveal variants={fadeUp}>
          <motion.div style={reduced ? undefined : { y }}>
            <WorkflowAnimation
              scene={intro ? "catch-attention" : "idle"}
              onComplete={intro ? finishIntro : undefined}
              immediate
              cover
              label="Animated illustration of building software"
              className="block aspect-[4/3] w-[34svh] min-w-[240px] max-w-[420px] lg:w-[38svh] lg:max-w-[480px]"
            />
          </motion.div>
        </motion.div>
        <motion.div data-landing-reveal variants={fadeUp} className="mt-4 md:mt-5">
          <RotatingTopic />
        </motion.div>
        <motion.h1
          data-landing-reveal
          id="hero-heading"
          variants={fadeUp}
          className="mt-2 md:mt-3 w-full text-[clamp(24px,4.2vw,46px)] leading-[1.05] tracking-tight text-ink"
        >
          <span className="sr-only">From first click. To a job well done.</span>
          <span aria-hidden="true" className="block">
            From first click.
          </span>
          <span aria-hidden="true" className="block whitespace-nowrap">
            To a job well done.
          </span>
        </motion.h1>
        <motion.p
          data-landing-reveal
          variants={fadeUp}
          className="mt-4 md:mt-5 max-w-xl text-body-l md:text-heading-m text-ink-subtle"
        >
          Clear interfaces. Reliable workflows.
        </motion.p>
        <motion.div data-landing-reveal variants={fadeUp} className="mt-6 md:mt-8">
          <LandingActions />
        </motion.div>
        <Link className="landing-services-mobile" href="#services">
          Explore services <span aria-hidden="true">↓</span>
        </Link>
        <motion.div
          data-landing-reveal
          variants={fadeUp}
          className="mt-4 inline-flex items-center gap-2 text-body-s text-ink-subtle"
          aria-label="Freeman Madudili, software engineer"
        >
          <svg
            aria-hidden="true"
            className="h-4 w-4 text-brand-yellow"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M11.9998 1.5c0.3417 0.00004 0.6602 0.17459 0.8437 0.46289l3.2607 5.12402 5.5596 0.92676c0.3601 0.06003 0.6588 0.31164 0.7793 0.65625 0.1205 0.34464 0.044 0.72761 -0.2002 0.99903l-4.1836 4.64745 0.9287 6.0313c0.056 0.3635 -0.0922 0.7285 -0.3857 0.9502 -0.2935 0.2214 -0.6853 0.2645 -1.0195 0.1113l-5.583 -2.5596 -5.58305 2.5596c-0.3343 0.1531 -0.7261 0.1103 -1.01953 -0.1113 -0.29334 -0.2217 -0.44164 -0.5868 -0.38575 -0.9502l0.92774 -6.0313 -4.18262 -4.64745c-0.24414 -0.27136 -0.32159 -0.65445 -0.20117 -0.99903 0.12051 -0.3446 0.4202 -0.59614 0.78027 -0.65625l5.5586 -0.92676L11.156 1.96289l0.0752 -0.10254c0.1885 -0.2265 0.4696 -0.36027 0.7686 -0.36035" />
          </svg>
          <span aria-hidden="true" className="text-label-m text-ink">
            Freeman Madudili
          </span>
          <span aria-hidden="true" className="text-cream-400">
            ·
          </span>
          <span aria-hidden="true">Software engineer</span>
        </motion.div>
      </motion.div>
    </section>
  );
}
