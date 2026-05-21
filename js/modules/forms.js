import { $, setTextTemporarily } from "../utils/dom.js";
import { storage } from "../utils/storage.js";

const whatsappNumber = "34618642696";

const openWhatsappMessage = (message) => {
  window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
};

const closeCustomSelect = (select) => {
  const trigger = select.querySelector(".custom-select-trigger");

  select.classList.remove("is-open");
  trigger?.setAttribute("aria-expanded", "false");
  trigger?.blur();
};

const resetCustomSelect = (select) => {
  const label = select.querySelector("[data-custom-select-label]");
  const valueInput = select.querySelector("[data-custom-select-value]");
  const options = select.querySelectorAll("[role='option']");

  options.forEach((item) => item.classList.remove("is-selected"));
  if (valueInput) valueInput.value = "";
  if (label) label.textContent = "Service souhaite*";
  closeCustomSelect(select);
};

const initCustomSelects = () => {
  document.querySelectorAll("[data-custom-select]").forEach((select) => {
    const trigger = select.querySelector(".custom-select-trigger");
    const label = select.querySelector("[data-custom-select-label]");
    const valueInput = select.querySelector("[data-custom-select-value]");
    const options = select.querySelectorAll("[role='option']");

    trigger?.addEventListener("click", () => {
      const isOpen = select.classList.toggle("is-open");
      trigger.setAttribute("aria-expanded", String(isOpen));
    });

    const chooseOption = (option, event) => {
      event.preventDefault();
      event.stopPropagation();

      options.forEach((item) => item.classList.remove("is-selected"));
      option.classList.add("is-selected");
      if (valueInput) valueInput.value = option.dataset.value;
      if (label) label.textContent = option.dataset.value;
      closeCustomSelect(select);
    };

    options.forEach((option) => {
      option.addEventListener("pointerdown", (event) => chooseOption(option, event));
      option.addEventListener("click", (event) => chooseOption(option, event));
    });

    document.addEventListener("click", (event) => {
      if (!select.contains(event.target)) closeCustomSelect(select);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeCustomSelect(select);
    });
  });
};

const bindFeedbackForm = (selector, successText) => {
  const form = $(selector);
  if (!form) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    storage.set(`${selector}:lastSubmit`, new Date().toISOString());
    setTextTemporarily(button, successText);
    window.setTimeout(() => form.reset(), 1300);
  });
};

const bindBookingForm = () => {
  const form = $(".booking-form");
  if (!form) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const data = new FormData(form);
    const service = data.get("service");
    const serviceSelect = form.querySelector("[data-custom-select]");

    if (!service) {
      serviceSelect?.classList.add("is-open");
      const trigger = serviceSelect?.querySelector(".custom-select-trigger");
      trigger?.setAttribute("aria-expanded", "true");
      trigger?.focus();
      return;
    }

    const message = [
      "Bonjour, je souhaite prendre rendez-vous chez Gvora.",
      `Nom: ${data.get("fullName")}`,
      `Email: ${data.get("email")}`,
      `Telephone: ${data.get("phone")}`,
      `Service: ${service}`,
      `Date souhaitee: ${data.get("date")}`,
      `Message: ${data.get("message") || "Aucun message"}`,
    ].join("\n");

    const button = form.querySelector("button");
    storage.set(".booking-form:lastSubmit", new Date().toISOString());
    setTextTemporarily(button, "Ouverture WhatsApp");
    openWhatsappMessage(message);
    window.setTimeout(() => {
      form.reset();
      if (serviceSelect) resetCustomSelect(serviceSelect);
    }, 1300);
  });
};

export const initForms = () => {
  initCustomSelects();
  bindFeedbackForm(".newsletter", "Envoye");
};
