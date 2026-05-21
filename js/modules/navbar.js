import { $, $$, on } from "../utils/dom.js";
import { clamp } from "../utils/helpers.js";
import { createSectionRouter } from "../core/router.js";
import { appConfig } from "../core/config.js";

export const initNavbar = () => {
  const header = $("[data-header]");
  const nav = $("[data-nav]");
  const menuToggle = $("[data-menu-toggle]");
  const progress = $("[data-scroll-progress]");
  const navLinks = $$(".nav a");
  const router = createSectionRouter({ links: navLinks, offset: appConfig.activeLinkOffset });

  if (!header || !nav || !menuToggle) return;

  const closeMenu = () => {
    nav.classList.remove("is-open");
    menuToggle.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
  };

  const syncHeader = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
    header.classList.toggle("is-scrolled", window.scrollY > 24);
    header.style.setProperty("--scroll-progress", clamp(ratio));
    progress?.setAttribute("aria-hidden", "true");
  };

  on(menuToggle, "click", () => {
    const isOpen = nav.classList.toggle("is-open");
    menuToggle.classList.toggle("is-open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.forEach((link) => on(link, "click", closeMenu));
  on(document, "keydown", (event) => event.key === "Escape" && closeMenu());
  on(window, "resize", syncHeader);
  on(window, "scroll", () => {
    syncHeader();
    router.sync();
  }, { passive: true });

  syncHeader();
  router.sync();
};
