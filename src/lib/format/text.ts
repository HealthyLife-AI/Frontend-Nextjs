/** "Milk, Eggs" or "حليب، بيض": a list in the page's language. */
export function joinList(items: readonly string[], locale: string): string {
  return items.join(locale === "ar" ? "، " : ", ");
}

/** A nutritionist's name without the "د." or "Dr" it may be written with. */
export function bareName(name: string): string {
  return name.replace(/^\s*(?:د|dr)(?:\.|\s)\s*/i, "").trim();
}
