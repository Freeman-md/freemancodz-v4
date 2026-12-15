"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { SiteWordmark } from "./SiteWordmark";
import { ThemeToggle } from "./ThemeToggle";
import "./navbar.css";

const links = [
  { href: "/#how", label: "What I do" },
  { href: "/work", label: "Work" },
  { href: "/#services", label: "Services" },
  { href: "/#testimonials", label: "Results" },
  { href: "/#faq", label: "FAQ" },
];

export function Navbar() {
  const { scrollY } = useScroll();

  const navScroll = useTransform(scrollY, [0, 120], [0, 1]);

  const blur = useTransform(navScroll, (value) => `blur(${value * 14}px) saturate(140%)`);

  return (
    <header className="site-header">
      <a className="site-skip-link" href="#main-content">
        Skip to content
      </a>
      <motion.div
        className="site-nav"
        style={{
          ...{ "--nav-scroll": navScroll },
          backdropFilter: blur,
          WebkitBackdropFilter: blur,
        }}
      >
        <SiteWordmark />
        <nav aria-label="Primary" className="site-nav-links">
          {links.map(({ href, label }) => (
            <Link key={href} href={href}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="site-nav-actions">
          <a
            href="mailto:freemanmadudili@gmail.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Contact Freeman Madudili"
            className="site-nav-contact"
          >
            Let’s talk
          </a>
          <ThemeToggle />
        </div>
      </motion.div>
    </header>
  );
}
