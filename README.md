# dst-translator

Real-time translator for [Don't Starve Together](https://store.steampowered.com/app/322330/Dont_Starve_Together/) in-game chat.

Watches the DST `client_chat_log.txt` and translates each new chat line (Mandarin → English) using an LLM, emitting translated output to stdout.

## Requirements

- [Bun](https://bun.sh/) v1.3+
- An LLM API key (xAI or GitHub Copilot)

## Install

```sh
bun install
```

## Usage

```sh
bun run watch-chat.mjs
```

### Options

- `-B N` — Translate and print the last N lines from the log before watching for new ones.

```sh
bun run watch-chat.mjs -B 10
```

## License

[MIT](LICENSE)
