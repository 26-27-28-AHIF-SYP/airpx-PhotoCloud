---
name: framer-motion
description: Use when adding animations, transitions, gestures, or scroll effects to React/Next.js UIs.
---

# Framer Motion rules

- Install: `npm i motion` (the successor to `framer-motion`), import from `"motion/react"`. If the project already uses `framer-motion`, keep that import.
- In Next.js App Router, files using motion need `"use client"`.
- Animate only `transform` and `opacity` (x, y, scale, rotate) for performance.
- Use `variants` with `staggerChildren` for lists and sections.
- Use `AnimatePresence` for mount/unmount animations (modals, route changes).
- Use `layout` / `layoutId` for shared-element and reorder transitions.
- Scroll effects: `whileInView` with `viewport={{ once: true }}`, or `useScroll` + `useTransform`.
- Durations 150-400 ms for UI feedback, springs for natural motion.
- Always respect `prefers-reduced-motion` (`useReducedMotion()`) and disable or simplify animations.
- Never animate on every render; keep animation props stable or defined outside the component.
