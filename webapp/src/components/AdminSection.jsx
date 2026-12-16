import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon } from "./Icon.jsx";
import { Card } from "./ui.jsx";
import { motionDurations, motionEase, motionSprings } from "../motion/motionConfig.js";

function AdminSection({ title, description, className = "", defaultOpen = true, badge, id, children }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const reduceMotion = useReducedMotion();
  return (
    <Card as="section" className={`admin-panel admin-collapsible ${className}`} id={id}>
      <motion.button
        aria-expanded={isOpen}
        className="admin-panel-toggle"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
        whileHover={reduceMotion ? undefined : { x: 2 }}
        whileTap={reduceMotion ? undefined : { scale: 0.99 }}
        transition={motionSprings.tactile}
      >
        <span className="admin-panel-heading">
          <span>
            <strong>{title}</strong>
            <small>{description}</small>
          </span>
          {badge && <span className="admin-panel-count">{badge}</span>}
        </span>
        <motion.span animate={{ rotate: isOpen ? 90 : 0 }} transition={motionSprings.pill}>
          <Icon className="section-chevron" name="chevron" size={16} />
        </motion.span>
      </motion.button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="admin-collapsible-content"
            exit={{ opacity: 0, y: reduceMotion ? 0 : -5 }}
            initial={{ opacity: 0, y: reduceMotion ? 0 : -5 }}
            transition={{ duration: reduceMotion ? 0.1 : motionDurations.standard, ease: motionEase }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}


export { AdminSection };
