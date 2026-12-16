---
name: Freeman Madudili — Working Objects
description: Real project evidence, navy and frost themes, and clear mint actions.
colors:
  dark-canvas: "#020c1b"
  dark-panel: "#0b1a2c"
  dark-ink: "#e6f1ff"
  dark-muted: "#a8b7ca"
  dark-line: "#20364a"
  dark-stage: "#0a192f"
  light-canvas: "#f7f8fa"
  light-panel: "#ffffff"
  light-ink: "#020c1b"
  light-muted: "#596271"
  light-line: "#dce1e9"
  light-stage: "#e5f3ee"
  light-accent: "#087d69"
  mint: "#64ffda"
  mint-hover: "#93ffe5"
typography:
  landing-display:
    fontFamily: "Lexend, system-ui, sans-serif"
    fontSize: "64px"
    fontWeight: 400
    lineHeight: 1.05
  landing-body:
    fontFamily: "Lexend, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  panel: "24px"
  pill: "999px"
spacing:
  compact-gutter: "16px"
  wide-gutter: "24px"
components:
  home-primary-action:
    backgroundColor: "{colors.mint}"
    textColor: "{colors.dark-canvas}"
    rounded: "{rounded.pill}"
  home-primary-action-hover:
    backgroundColor: "{colors.mint-hover}"
    textColor: "{colors.dark-canvas}"
---

# Design System

## Overview

Working Objects is the visual direction. Real interfaces and small working interactions make the engineering tangible. Use quiet space, clear headings, and project visuals that help a visitor see what the work does.

This guide records shared conventions in the current portfolio. The former assistant, audit invitation, and their surface-specific treatments belong to the project’s history. The [product context](PRODUCT.md) describes the current offers, and the [retirement record](assistant-retirement.md) records the assistant removal.

## Colors

The current site starts in dark mode and remembers the visitor's choice of light or dark. Dark mode uses a navy canvas, pale text, and blue-grey rules. Light mode uses a frost canvas, navy text, and cool-grey rules. Mint fills carry navy text in both modes. Light-mode text accents and focus use dark green.

Keep each section's text, rules, and focus colours readable together. The [global theme tokens](../src/app/globals.css) supply the shared palette. Route styles own intentional local treatments.

## Typography

Use Lexend for public headings, reading text, and controls. Keep hierarchy through size, spacing, and weight. Balance display lines and keep long copy readable with a restrained measure. Use the [landing type scale](../src/app/_landing/landing-utilities.css) and existing route styles when extending a surface.

## Layout

Use the shared site frame and align reading content to its gutters. The shared content width is 1200px. Side gutters start at 16px and rise to 24px at 768px, with safe-area room where needed. Preserve the space beneath fixed navigation and the offset for anchored content. Let project images and copy stack on narrow screens with their reading order intact. [Shared layout styles](../src/app/_components/layout/site-layout.css)

Service routes inherit the shared service frame and use the common intro where applicable. [Service-page conventions](engineering/CODING_STANDARDS.md#service-pages-std-013-and-std-014)

## Elevation & Depth

Use depth for project visuals and the interactions they demonstrate. Soft shadows and dimensional screenshots give those objects space on a flat reading canvas. Keep translucency focused on the floating navigation and keep long text easy to scan.

## Shapes

Use pills for primary actions and floating navigation. Use the shared panel radius for framed media where appropriate. Keep long reading content open, with thin rules and native disclosures where visitors need more detail.

## Components

- Use links for destinations and buttons for actions. Keep focus visible and labels clear. Reuse shared booking controls and preserve accessible feedback for loading, errors, and confirmation.
- Keep the shared wordmark, skip link, navigation destinations, and theme switch usable on compact screens. Use the shared footer for guest pages that already use it.
- Use real repository or published project imagery as evidence. Preserve the crop and legibility of the interface, and give missing imagery a readable fallback.
- Use motion to clarify a transition or make the work easier to follow. Keep reading content available before animation and preserve a reduced-motion path.

## Do's and Don'ts

- Lead each section with a clear message or action.
- Keep project evidence factual and use the approved brand assets and copy.
- Reserve decorative effects for places where they help a visitor read, navigate, or understand an interaction.
