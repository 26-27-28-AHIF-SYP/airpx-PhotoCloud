export const motionDurations = {
  fast: 0.16,
  standard: 0.24,
  page: 0.28,
};

export const motionEase = [0.22, 1, 0.36, 1];

export const motionSprings = {
  tactile: { type: "spring", stiffness: 360, damping: 26, mass: 0.7 },
  pill: { type: "spring", stiffness: 420, damping: 34, mass: 0.8 },
};

export const pageTransition = {
  initial: { opacity: 0, y: 10, scale: 0.99 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -7, scale: 0.995 },
  transition: { duration: motionDurations.page, ease: motionEase },
};

export const staggerList = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.035,
    },
  },
};

export const staggerItem = {
  hidden: { opacity: 0, y: 12, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: motionDurations.standard, ease: motionEase },
  },
};
