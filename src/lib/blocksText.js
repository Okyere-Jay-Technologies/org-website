/**
 * Converts between the body blocks the site renders (src/components/ui/Blocks.jsx) and plain text
 * an editor can type in the admin. Blocks are separated by a blank line:
 *
 *   ## Heading          -> { type: "h2", text }
 *   - item / - item     -> { type: "list", items }   (every line starts with "- ")
 *   1. step / 2. step   -> { type: "steps", items }  (every line starts with "<n>. ")
 *   > quoted text       -> { type: "quote", text }
 *   anything else       -> { type: "p", text }       (lines joined with a space)
 *
 * Pure (no path aliases): used by the admin form and unit-tested directly.
 */
const LIST = /^[-*]\s+/;
const STEP = /^\d+[.)]\s+/;

export function textToBlocks(text) {
  return String(text ?? "")
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((chunk) => chunk.split("\n").map((line) => line.trim()).filter(Boolean))
    .filter((lines) => lines.length > 0)
    .map((lines) => {
      if (lines.length === 1 && lines[0].startsWith("## ")) return { type: "h2", text: lines[0].slice(3).trim() };
      if (lines.every((l) => LIST.test(l))) return { type: "list", items: lines.map((l) => l.replace(LIST, "")) };
      if (lines.every((l) => STEP.test(l))) return { type: "steps", items: lines.map((l) => l.replace(STEP, "")) };
      if (lines.every((l) => l.startsWith(">"))) return { type: "quote", text: lines.map((l) => l.replace(/^>\s?/, "")).join(" ") };
      return { type: "p", text: lines.join(" ") };
    });
}

export function blocksToText(blocks) {
  if (!Array.isArray(blocks)) return "";
  return blocks
    .map((block) => {
      switch (block?.type) {
        case "h2":
          return `## ${block.text ?? ""}`;
        case "list":
          return (block.items ?? []).map((item) => `- ${item}`).join("\n");
        case "steps":
          return (block.items ?? []).map((item, i) => `${i + 1}. ${item}`).join("\n");
        case "quote":
          return `> ${block.text ?? ""}`;
        case "p":
          return block.text ?? "";
        default:
          return null;
      }
    })
    .filter((part) => part !== null && part !== "")
    .join("\n\n");
}
