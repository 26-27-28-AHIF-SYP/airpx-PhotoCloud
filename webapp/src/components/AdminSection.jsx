import React, { useState } from "react";
import { Icon } from "./Icon.jsx";
import { Card } from "./ui.jsx";

function AdminSection({ title, description, className = "", defaultOpen = true, badge, id, children }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  return (
    <Card as="section" className={`admin-panel admin-collapsible ${className}`} id={id}>
      <button
        aria-expanded={isOpen}
        className="admin-panel-toggle"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <span className="admin-panel-heading">
          <span>
            <strong>{title}</strong>
            <small>{description}</small>
          </span>
          {badge && <span className="admin-panel-count">{badge}</span>}
        </span>
        <Icon className={isOpen ? "section-chevron expanded" : "section-chevron"} name="chevron" size={16} />
      </button>
      {isOpen && <div className="admin-collapsible-content">{children}</div>}
    </Card>
  );
}


export { AdminSection };
