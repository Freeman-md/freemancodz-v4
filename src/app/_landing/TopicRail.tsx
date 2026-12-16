"use client";

import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { topics } from "./content";
import { pillSpring } from "./motion";
import { useLandingReducedMotion } from "./useLandingReducedMotion";

const pillVariants = {
  rest: { y: 0, scale: 1 },
  hover: { y: -3, scale: 1.03 },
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
