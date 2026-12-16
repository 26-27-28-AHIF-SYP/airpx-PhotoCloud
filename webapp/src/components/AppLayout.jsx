import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon } from "./Icon.jsx";
import { PageTransition } from "./PageTransition.jsx";
import { motionDurations, motionEase, motionSprings } from "../motion/motionConfig.js";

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
  hasAdminAccess = false,
  theme,
  transitionKey,
  onThemeChange,
  onDashboardNavigate,
  onNavigate,
}) {
  const isDashboard = mode === "dashboard";
  const reduceMotion = useReducedMotion();
  const [themeFlash, setThemeFlash] = React.useState(null);
  const hoverProps = reduceMotion ? {} : { whileHover: { y: -1 }, whileTap: { scale: 0.97 } };
  const navMotionProps = reduceMotion ? {} : { whileHover: { opacity: 0.9 } };

  const toggleTheme = () => {
    setThemeFlash(theme === "dark" ? "light" : "dark");
    onThemeChange();
  };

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
                <motion.button
                  aria-current={activeNavigation === key ? "page" : undefined}
                  className={`ui-button ui-button--nav ${activeNavigation === key ? "is-active" : ""}`}
                  key={key}
                  onClick={() => onDashboardNavigate(key)}
                  type="button"
                  {...navMotionProps}
                  transition={motionSprings.tactile}
                >
                  {activeNavigation === key && (
                    <motion.span aria-hidden="true" className="nav-active-pill" layoutId="active-nav-pill" transition={motionSprings.pill} />
                  )}
                  <span className="nav-content"><Icon name={icon} size={17} /><span>{label}</span></span>
                </motion.button>
              ))}
              {hasAdminAccess && (
                <motion.button
                  aria-current={activeNavigation === "admin" ? "page" : undefined}
                  className={`ui-button ui-button--nav ${activeNavigation === "admin" ? "is-active" : ""}`}
                  onClick={() => onDashboardNavigate("admin")}
                  type="button"
                  {...navMotionProps}
                  transition={motionSprings.tactile}
                >
                  {activeNavigation === "admin" && <motion.span aria-hidden="true" className="nav-active-pill" layoutId="active-nav-pill" transition={motionSprings.pill} />}
                  <span className="nav-content"><Icon name="settings" size={17} /><span>Administration</span></span>
                </motion.button>
              )}
            </>
          ) : (
            publicNavigation.map(([path, label]) => (
              <motion.a
                aria-current={pathname === path ? "page" : undefined}
                className={pathname === path ? "is-active" : ""}
                href={path}
                key={path}
                {...navMotionProps}
                transition={motionSprings.tactile}
              >
                {pathname === path && (
                  <motion.span aria-hidden="true" className="nav-active-pill" layoutId="active-nav-pill" transition={motionSprings.pill} />
                )}
                <span className="nav-content">{label}</span>
              </motion.a>
            ))
          )}
        </nav>
        <motion.button
          aria-label={theme === "dark" ? "Helles Design aktivieren" : "Dunkles Design aktivieren"}
          className="ui-button ui-button--icon theme-toggle"
          onClick={toggleTheme}
          title={theme === "dark" ? "Helles Design" : "Dunkles Design"}
          type="button"
          {...hoverProps}
          transition={motionSprings.tactile}
        >
          <AnimatePresence initial={false} mode="wait">
            <motion.span
              aria-hidden="true"
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: reduceMotion ? 0 : 80, scale: reduceMotion ? 1 : 0.7 }}
              initial={{ opacity: 0, rotate: reduceMotion ? 0 : -80, scale: reduceMotion ? 1 : 0.7 }}
              key={theme}
              transition={{ duration: reduceMotion ? 0.12 : motionDurations.standard, ease: motionEase }}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
            </motion.span>
          </AnimatePresence>
          <span className="visually-hidden">{theme === "dark" ? "Helles Design" : "Dunkles Design"}</span>
        </motion.button>
      </header>
      <div className="site-content">
        {isDashboard ? children : <PageTransition transitionKey={transitionKey}>{children}</PageTransition>}
      </div>
      <footer className="site-footer">
        <span>AirPx PhotoCloud</span>
        <span>Deine Fotos, übersichtlich an einem Ort.</span>
      </footer>
      <AnimatePresence>
        {themeFlash && (
          <motion.div
            aria-hidden="true"
            className={`theme-crossfade theme-crossfade--${themeFlash}`}
            animate={{ opacity: 0 }}
            initial={{ opacity: reduceMotion ? 0.08 : 0.22 }}
            key={themeFlash}
            onAnimationComplete={() => setThemeFlash(null)}
            transition={{ duration: reduceMotion ? 0.12 : 0.32, ease: motionEase }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export { AppLayout };
