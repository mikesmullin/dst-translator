import { watch } from "node:fs";
import Agent from "agl-ai";

const CHAT_LOG = new URL("./client_chat_log.txt", import.meta.url).pathname;

const translator = await Agent.factory({
  model: "xai:grok-4-1-fast-non-reasoning",
  system_prompt: `
    You are a translator. Translate the chat message from Mandarin to English, in this format:

    {{timestamp}} [{{mode}}] ({{user_id}}) {{username}}:
    {{original_msg}}
    {{pinyin_translation}}
    {{english_translation}}
    ---
    
    If the message is already in english, you dont need to provide the pinyin and english translation--can just print original as-is.
    Don't print blank lines.
    `,
  output_tool: { name: "final_result", type: "string" },
});

async function translate(line) {
  try {
    const result = await translator.run({ prompt: line });
    if (typeof result === "string") return result;
    // If the model responded with text instead of a tool call, extract it
    const text = Agent.lastAssistantResponse(result);
    return text || line;
  } catch {
    return line;
  }
}

async function processNewLines(offset) {
  const f = Bun.file(CHAT_LOG);
  const size = f.size;
  if (size < offset) return size; // file was truncated
  if (size === offset) return offset; // no new data

  const chunk = await f.slice(offset, size).text();
  const lines = chunk.split("\n").filter((l) => l.length > 0);

  for (const line of lines) {
    const translated = await translate(line);
    console.log(translated);
  }

  return size;
}

// Parse -B N flag for backlog lines
const bFlag = process.argv.indexOf("-B");
const backlog = bFlag !== -1 ? parseInt(process.argv[bFlag + 1], 10) || 0 : 0;

// Start at end-of-file so we only process NEW lines
let offset = Bun.file(CHAT_LOG).size;

// If -B was given, rewind offset to include the last N lines
if (backlog > 0) {
  const full = await Bun.file(CHAT_LOG).text();
  const allLines = full.split("\n").filter((l) => l.length > 0);
  const tail = allLines.slice(-backlog);
  // Find byte offset where the tail begins
  const tailText = tail.join("\n") + "\n";
  const tailBytes = new TextEncoder().encode(tailText).byteLength;
  offset = Bun.file(CHAT_LOG).size - tailBytes;
  if (offset < 0) offset = 0;
}

console.error(`Watching ${CHAT_LOG} (starting at byte ${offset})…`);

// Process any backlog lines immediately
offset = await processNewLines(offset);

const watcher = watch(CHAT_LOG, async () => {
  offset = await processNewLines(offset);
});

process.on("SIGINT", () => {
  watcher.close();
  process.exit(0);
});
