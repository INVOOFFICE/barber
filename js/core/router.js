import { $$ } from "../utils/dom.js";

export const createSectionRouter = ({ links, offset }) => {
  const sections = $$("main section[id], footer[id]");

  const sync = () => {
    const current = sections
      .filter((section) => section.getBoundingClientRect().top <= offset)
      .at(-1);

    if (!current) return;

    links.forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === `#${current.id}`);
    });
  };

  return { sync };
};
