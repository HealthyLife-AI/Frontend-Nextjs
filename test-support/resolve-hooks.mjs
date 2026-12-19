import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

/**
 * Lets `node --test` load route handlers: the `@/` alias (tsconfig paths) and
 * Next's extensionless subpath exports (`next/server`). Test support only.
 */
const src = fileURLToPath(new URL("../src/", import.meta.url));

export async function resolve(specifier, context, next) {
  if (specifier.startsWith("@/")) {
    const base = src + specifier.slice(2);
    const file = [".ts", ".tsx", "/index.ts"].map((ext) => base + ext).find(existsSync);
    if (file) return next(pathToFileURL(file).href, context);
  }
  if (/^next\/[a-z-]+$/.test(specifier)) return next(`${specifier}.js`, context);

  return next(specifier, context);
}
