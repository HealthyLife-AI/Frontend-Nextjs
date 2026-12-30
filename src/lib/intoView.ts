/** Ref for a message that can appear away from the button it answers: it comes on the screen, clear of the bars at its top and foot. */
export function intoView(el: HTMLElement | null) {
  if (!el) return;
  const { top, bottom } = el.getBoundingClientRect();
  if (top < 96 || bottom > window.innerHeight - 96) el.scrollIntoView({ block: "center" });
}
