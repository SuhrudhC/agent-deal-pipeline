// Turns Claude Code session logs into a readable transcript, without tool output or personal details.
// Usage: node scripts/export-history.mjs <session.jsonl> <out.md> [stop at this UTC time] [note about where it ends]
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";

const [source, target, until = "9999", ending = ""] = process.argv.slice(2);
const redact = (text) =>
  text
    .replaceAll(homedir(), "~")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, (found) => (found === "noreply@anthropic.com" ? found : "[email removed]"))
    .replace(/\b(?:sk|vck|npg|ghp|gho)_[\w-]{8,}/g, "[key removed]")
    .replace(/postgres(?:ql)?:\/\/\S+/g, "[database address removed]")
    .replace(/\/join\/[\w-]{20,}/g, "/join/[removed]");
const clean = (text) =>
  redact(
    text
      .replace(/<(system-reminder|ide_opened_file|ide_selection)>[\s\S]*?<\/\1>/g, "")
      .replace(/<command-message>[\s\S]*?<\/command-message>\s*<command-name>(.*?)<\/command-name>(?:\s*<command-args>(.*?)<\/command-args>)?/g, "$1 $2")
      .trim(),
  );

/** Messages typed while Claude was busy are stored as attachments. */
function messageOf(entry) {
  if (entry.type === "attachment" && entry.attachment?.type === "queued_command") {
    return { role: "user", content: entry.attachment.prompt };
  }
  return ["user", "assistant"].includes(entry.type) ? { role: entry.type, content: entry.message.content } : null;
}

const out = [];
for (const line of readFileSync(source, "utf8").split("\n")) {
  if (!line) continue;
  const entry = JSON.parse(line);
  if (entry.timestamp >= until) continue;
  const message = messageOf(entry);
  if (!message || entry.isMeta || entry.isSidechain || entry.isCompactSummary) continue;
  const { content } = message;
  const parts = typeof content === "string" ? [{ type: "text", text: content }] : content;
  const when = entry.timestamp?.slice(0, 16).replace("T", " ");
  for (const part of parts) {
    if (part.type === "text") {
      const text = clean(part.text);
      if (!text || /^<(?:task-notification|agent-message|local-command)|^\[SYSTEM NOTIFICATION|^Another Claude session|^Caveat:|^Tool loaded\.$/.test(text)) continue;
      out.push(`\n**${message.role === "user" ? "Person" : "Claude"}** (${when} UTC)\n\n${text}\n`);
    } else if (part.type === "tool_use") {
      const { description, file_path: file, prompt } = part.input;
      out.push(`- _${part.name}_ ${redact(String(description ?? file ?? "")).slice(0, 160)}`);
      if (part.name === "Agent" && prompt) out.push(`\n> ${clean(prompt).replaceAll("\n", "\n> ")}\n`);
    }
  }
}
writeFileSync(target, `# AI interaction history\n\nExported from Claude Code. Tool output is left out and personal details are removed.${ending && ` ${ending}`}\n${out.join("\n")}\n`);
