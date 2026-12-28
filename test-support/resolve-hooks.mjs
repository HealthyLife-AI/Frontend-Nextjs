import { existsSync, readFileSync } from "node:fs";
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

/** Node drops the types but cannot read JSX: a component goes through the project's own TypeScript. */
export async function load(url, context, next) {
  if (!url.endsWith(".tsx")) return next(url, context);
  const { default: ts } = await import("typescript");
  const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext },
  });

  return { format: "module", source: outputText, shortCircuit: true };
}
