"use client";

import { ArrowDown, Pause, Play } from "lucide-react";
import Image from "next/image";
import { type CSSProperties, useState } from "react";
import { LegacyServicesBookmarks } from "./LegacyServicesBookmarks";
import { servicesTools } from "./services-tools";

function toolPlacement(index: number): CSSProperties {
  return {
    "--orbit-delay": `${-2 * index}s`,
    "--tool-reveal-delay": `${1000 + 100 * index}ms`,
  } as CSSProperties;
}

export function ServicesOpening() {
  const [paused, setPaused] = useState(false);

  const MotionIcon = paused ? Play : Pause;

  return (
    <section
      className="services-opening site-full-bleed"
      aria-labelledby="services-opening-title"
      data-paused={paused}
    >
      <LegacyServicesBookmarks />
      <div className="services-opening-heading">
        <h1 id="services-opening-title">
          <span>Your business</span> <span>runs on a handful of tools.</span>
        </h1>
      </div>

      <ul className="services-tool-orbit" aria-label="Tools your business runs on">
        {servicesTools.map(([id, name, job], index) => (
          <li className="services-tool" key={id} style={toolPlacement(index)}>
            <div className="services-tool-mark" data-tool={id}>
              <Image
                src={`/images/services-tools/${id}.svg`}
                alt=""
                width={44}
                height={44}
                loading="eager"
                unoptimized
              />
              <span>
                <span className="sr-only">{name}: </span>
                {job}
              </span>
            </div>
          </li>
        ))}
      </ul>

      <div className="services-opening-controls">
        <button
          className="services-opening-control services-motion-control"
          type="button"
          onClick={() => setPaused(!paused)}
        >
          <MotionIcon size={14} aria-hidden="true" />
          {paused ? "Resume motion" : "Pause motion"}
        </button>
        <a className="services-opening-control services-scroll-control" href="#workflow-handoffs">
          <ArrowDown size={14} aria-hidden="true" />
          Scroll
        </a>
      </div>
    </section>
  );
}
