import React from "react";
import { Icon } from "./Icon.jsx";
import { Button } from "./ui.jsx";

const publicNavigation = [
  ["/", "Startseite"],
  ["/login", "Anmelden"],
  ["/register", "Registrieren"],
  ["/getstarted", "Loslegen"],
];

const dashboardNavigation = [
  ["overview", "Übersicht", "home"],
  ["photos", "Fotos", "photos"],
  ["albums", "Alben", "albums"],
  ["shared", "Geteilte Alben", "shared"],
];

function AppLayout({
  children,
  mode,
  pathname,
  activeNavigation,
  theme,
  onThemeChange,
  onDashboardNavigate,
  onNavigate,
}) {
  const isDashboard = mode === "dashboard";

  const handleRouteClick = (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    if (!(event.target instanceof Element)) return;
    const anchor = event.target.closest("a[href]");
    if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
    const destination = new URL(anchor.href, window.location.href);
    if (destination.origin !== window.location.origin || destination.hash) return;
    event.preventDefault();
    if (destination.pathname === window.location.pathname) return;
    window.history.pushState({}, "", destination.pathname);
    onNavigate(destination.pathname);
    window.scrollTo(0, 0);
  };

  return (
    <div className={`site-frame ${isDashboard ? "site-frame--dashboard" : "site-frame--public"}`} onClickCapture={handleRouteClick}>
      <a className="skip-link" href="#main-content">Zum Inhalt springen</a>
      <header className="site-header">
        <a aria-label="AirPx PhotoCloud Startseite" className="site-brand" href={isDashboard ? "#main-content" : "/"}>
          <span aria-hidden="true" className="brand-bubbles"><i /><i /><i /></span>
          <span>airpx<span>cloud</span></span>
        </a>
        <nav aria-label={isDashboard ? "Hauptnavigation" : "Seitennavigation"} className="site-nav">
          {isDashboard ? (
            <>
              {dashboardNavigation.map(([key, label, icon]) => (
                <Button
                  aria-current={activeNavigation === key ? "page" : undefined}
                  className={activeNavigation === key ? "is-active" : ""}
                  key={key}
                  onClick={() => onDashboardNavigate(key)}
                  variant="nav"
                >
                  <Icon name={icon} size={17} />
                  <span>{label}</span>
                </Button>
              ))}
              {activeNavigation === "admin" && (
                <Button aria-current="page" className="is-active" onClick={() => onDashboardNavigate("admin")} variant="nav">
                  <Icon name="settings" size={17} />
                  <span>Administration</span>
                </Button>
              )}
            </>
          ) : (
            publicNavigation.map(([path, label]) => (
              <a
                aria-current={pathname === path ? "page" : undefined}
                className={pathname === path ? "is-active" : ""}
                href={path}
                key={path}
              >
                {label}
              </a>
            ))
          )}
        </nav>
        <Button
          aria-label={theme === "dark" ? "Helles Design aktivieren" : "Dunkles Design aktivieren"}
          className="theme-toggle"
          onClick={onThemeChange}
          title={theme === "dark" ? "Helles Design" : "Dunkles Design"}
          variant="icon"
        >
          <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
          <span className="visually-hidden">{theme === "dark" ? "Helles Design" : "Dunkles Design"}</span>
        </Button>
      </header>
      <div className="site-content">{children}</div>
      <footer className="site-footer">
        <span>AirPx PhotoCloud</span>
        <span>Deine Fotos, übersichtlich an einem Ort.</span>
      </footer>
    </div>
  );
}

export { AppLayout };
