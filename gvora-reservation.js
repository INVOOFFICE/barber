// ============================================================
//  GVORA - Code cote client
//  Gere la soumission du formulaire de reservation
// ============================================================

const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzl5Kwy5x-mJbDpQhPPzO3yZret6O6UsT3C1wi-ftKmlSQN9J89SY8ahJQ55KF1pU5SSA/exec";
// Remplace par ton URL apres deploiement du Apps Script si besoin.
const WHATSAPP_NUMBER = "212630230803";

const initReservationForm = () => {
  const form = document.getElementById("reservation-form");
  const btn = document.getElementById("btn-envoyer");

  if (!form) return;
  if (form.dataset.reservationBound === "true") return;
  form.dataset.reservationBound = "true";
  console.info("Formulaire de reservation initialise");
  setDefaultReservationDate(form);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const data = {
      nom: form.querySelector('[name="nom"]').value.trim(),
      email: form.querySelector('[name="email"]').value.trim(),
      tel: form.querySelector('[name="tel"]').value.trim(),
      service: form.querySelector('[name="service"]').value,
      date: form.querySelector('[name="date"]').value,
      heure: form.querySelector('[name="heure"]').value,
      message: form.querySelector('[name="message"]').value.trim(),
    };

    if (!data.nom || !data.email || !data.tel || !data.service || !data.date || !data.heure) {
      showToast("Veuillez remplir tous les champs obligatoires.", "error");
      if (!data.service) openServiceSelect(form);
      return;
    }

    setLoading(btn, true);

    try {
      console.info("Envoi reservation vers Apps Script", APPS_SCRIPT_URL, data);

      const res = await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        body: JSON.stringify(data),
      });

      const responseText = await res.text();
      const result = parseAppsScriptResponse(responseText);
      console.info("Reponse Apps Script", responseText || "(reponse vide)");

      if (isSuccessfulResponse(res, result)) {
        showToast("Reservation confirmee ! Ouverture de WhatsApp.", "success");
        openWhatsappReservation(data);
        form.reset();
        resetServiceSelect(form);
      } else {
        showToast("Une erreur est survenue. Reessayez.", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Connexion impossible. Verifiez votre connexion.", "error");
    } finally {
      setLoading(btn, false);
    }
  });
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initReservationForm, { once: true });
} else {
  initReservationForm();
}

function setLoading(btn, state) {
  if (!btn) return;
  btn.disabled = state;
  btn.textContent = state ? "Envoi en cours..." : "Envoyer le message";
}

function setDefaultReservationDate(form) {
  const dateInput = form.querySelector('[name="date"]');
  if (!dateInput) return;

  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  const todayValue = `${year}-${month}-${day}`;

  dateInput.min = todayValue;
  if (!dateInput.value) dateInput.value = todayValue;
}

function parseAppsScriptResponse(responseText) {
  if (!responseText) return {};

  try {
    return JSON.parse(responseText);
  } catch (err) {
    return { message: responseText };
  }
}

function isSuccessfulResponse(res, result) {
  return res.ok;
}

function openWhatsappReservation(data) {
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildWhatsappMessage(data))}`;
  const popup = window.open(url, "_blank");

  if (popup) {
    popup.opener = null;
  } else {
    window.location.href = url;
  }
}

function buildWhatsappMessage(data) {
  return [
    "Bonjour, je souhaite confirmer une reservation chez Gvora.",
    "",
    `Nom complet: ${data.nom}`,
    `Email: ${data.email}`,
    `Telephone: ${data.tel}`,
    `Service souhaite: ${data.service}`,
    `Date souhaitee: ${formatReservationDate(data.date)}`,
    `Heure souhaitee: ${data.heure}`,
    `Message: ${data.message || "Aucun message"}`,
  ].join("\n");
}

function formatReservationDate(value) {
  if (!value) return "";

  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;

  return `${day}/${month}/${year}`;
}

function openServiceSelect(form) {
  const select = form.querySelector("[data-custom-select]");
  const trigger = select?.querySelector(".custom-select-trigger");

  select?.classList.add("is-open");
  trigger?.setAttribute("aria-expanded", "true");
  trigger?.focus();
}

function resetServiceSelect(form) {
  const select = form.querySelector("[data-custom-select]");
  const label = select?.querySelector("[data-custom-select-label]");
  const valueInput = select?.querySelector("[data-custom-select-value]");
  const options = select?.querySelectorAll("[role='option']");

  options?.forEach((item) => item.classList.remove("is-selected"));
  if (valueInput) valueInput.value = "";
  if (label) label.textContent = "Service souhaite*";
  select?.classList.remove("is-open");
  select?.querySelector(".custom-select-trigger")?.setAttribute("aria-expanded", "false");
}

function showToast(msg, type) {
  const toast = document.createElement("div");
  toast.textContent = msg;
  toast.style.cssText = `
    position: fixed; bottom: 24px; right: 24px; z-index: 9999;
    background: ${type === "success" ? "#c8a951" : "#e74c3c"};
    color: #fff; padding: 14px 22px; border-radius: 10px;
    font-size: 15px; font-weight: 600; box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    animation: slideIn 0.3s ease;
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
}
