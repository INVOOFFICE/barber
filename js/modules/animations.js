import { $$ } from "../utils/dom.js";
import { easeOutCubic, prefersReducedMotion } from "../utils/helpers.js";
import { appConfig } from "../core/config.js";

const animateCounter = (element) => {
  if (element.dataset.done === "true") return;

  element.dataset.done = "true";
  const target = Number(element.dataset.count || "0");
  const suffix = element.dataset.suffix || "";
  const start = performance.now();
  const duration = 1000;

  const tick = (now) => {
    const ratio = Math.min((now - start) / duration, 1);
    element.textContent = `${Math.round(target * easeOutCubic(ratio))}${suffix}`;
    if (ratio < 1) requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
};

export const initRevealAnimations = () => {
  const targets = $$(appConfig.revealSelector);
  const counters = $$("[data-count]");

  targets.forEach((element, index) => {
    element.classList.add("reveal");
    element.style.setProperty("--delay", `${Math.min(index % 6, 5) * 70}ms`);
  });

  if (prefersReducedMotion()) {
    targets.forEach((element) => element.classList.add("is-visible"));
    counters.forEach(animateCounter);
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      entry.target.querySelectorAll("[data-count]").forEach(animateCounter);
      if (entry.target.matches("[data-count]")) animateCounter(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });

  targets.forEach((element) => observer.observe(element));
  counters.forEach((element) => observer.observe(element));
};

export const initCardTilt = () => {
  if (prefersReducedMotion()) return;

  $$(appConfig.interactiveCardSelector).forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width - 0.5) * 10;
      const y = ((event.clientY - rect.top) / rect.height - 0.5) * -10;
      card.style.transform = `perspective(900px) rotateX(${y}deg) rotateY(${x}deg) translateY(-8px)`;
    });

    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
};

export const initVideoPreview = () => {
  const playButton = document.querySelector(".play-btn");
  playButton?.addEventListener("click", () => {
    const card = playButton.closest(".video-card");
    card?.classList.add("is-playing");
    window.setTimeout(() => card?.classList.remove("is-playing"), 650);
  });
};
