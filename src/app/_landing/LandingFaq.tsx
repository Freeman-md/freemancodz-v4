"use client";

import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { faqs } from "./content";
import { entrance, fadeUp, pillSpring } from "./motion";
import { useLandingReducedMotion } from "./useLandingReducedMotion";
import { RevealHeading } from "./RevealHeading";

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
