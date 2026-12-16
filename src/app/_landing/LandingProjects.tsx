"use client";

import { easeOut, motion, useMotionTemplate, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { projects } from "./project-evidence";
import { useLandingReducedMotion } from "./useLandingReducedMotion";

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
