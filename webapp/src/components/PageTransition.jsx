import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionDurations, pageTransition } from "../motion/motionConfig.js";

function PageTransition({ children, transitionKey, className = "" }) {
  const reduceMotion = useReducedMotion();
  const values = reduceMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: Math.min(motionDurations.fast, 0.12) },
      }
    : pageTransition;

  return (
    <div className={`page-transition-host ${className}`.trim()}>
      <AnimatePresence initial={false} mode="sync">
        <motion.div
          animate={values.animate}
          className="page-transition"
          exit={values.exit}
          initial={values.initial}
          key={transitionKey}
          transition={values.transition}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export { PageTransition };
