import React from "react";

function Button({ variant = "primary", className = "", type = "button", ...props }) {
  return (
    <button
      className={`ui-button ui-button--${variant} ${className}`.trim()}
      type={type}
      {...props}
    />
  );
}

function Input({ as: Element = "input", className = "", ...props }) {
  return <Element className={`ui-input ${className}`.trim()} {...props} />;
}

function Card({ as: Element = "section", className = "", ...props }) {
  return <Element className={`ui-card ${className}`.trim()} {...props} />;
}

export { Button, Card, Input };
