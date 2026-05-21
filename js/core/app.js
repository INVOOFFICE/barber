import { initNavbar } from "../modules/navbar.js";
import { initRevealAnimations, initCardTilt, initVideoPreview } from "../modules/animations.js";
import { initForms } from "../modules/forms.js";
import { initModal } from "../modules/modal.js";

export const initApp = () => {
  initNavbar();
  initRevealAnimations();
  initCardTilt();
  initVideoPreview();
  initForms();
  initModal();
};
