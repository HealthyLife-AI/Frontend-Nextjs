/** Ref for a chart that scrolls sideways on a phone: it opens on its newest end, not its oldest. */
export function scrollToEnd(el: HTMLElement | null) {
  if (el) el.scrollLeft = el.scrollWidth;
}
