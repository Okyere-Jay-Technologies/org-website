import { readFileSync } from "node:fs";

/**
 * Icon names defined in src/components/ui/Icon.jsx. That file is JSX, which the Node
 * test runner cannot import, so the keys of its PATHS object are read from the source.
 */
const source = readFileSync(new URL("../../src/components/ui/Icon.jsx", import.meta.url), "utf8");
const body = source.slice(source.indexOf("const PATHS = {"), source.indexOf("export const ICON_NAMES"));

export const ICON_NAMES = [...body.matchAll(/^ {2}([a-zA-Z]+): /gm)].map((match) => match[1]);
