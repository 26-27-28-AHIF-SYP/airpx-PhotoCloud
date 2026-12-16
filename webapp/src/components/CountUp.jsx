import React, { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { motionDurations, motionEase } from "../motion/motionConfig.js";

function CountUp({ value, label }) {
  const count = useMotionValue(0);
  const formattedCount = useTransform(count, (current) => Math.round(current).toLocaleString("de-AT"));
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) {
      count.set(value);
      return undefined;
    }
    count.set(0);
    const controls = animate(count, value, {
      duration: motionDurations.page + 0.2,
      ease: motionEase,
    });
    return () => controls.stop();
  }, [count, reduceMotion, value]);

  return <motion.span aria-label={`${label}: ${value.toLocaleString("de-AT")}`}>{formattedCount}</motion.span>;
}

export { CountUp };
