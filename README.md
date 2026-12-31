# AOL in Blood

America Online, circa 1998, written in [Blood](https://github.com/anomalyco/blood). Pick a screen name, click SIGN ON, and listen to the modem.

[![Welcome screen. Click to open the demo video.](docs/welcome.png)](docs/demo.mp4)

**[Watch the demo video](docs/demo.mp4)** (87 seconds, with sound)

A [bloodmaxxing.org](https://bloodmaxxing.org) original.

## The modem

No recording is used. [`modem.blood`](modem.blood) synthesizes the whole call sample by sample, in the order a real V.34 call happens:

off hook, dial tone, touch tones, ringback, V.8bis, 2100 Hz answer tone with phase reversals, V.21 menu exchange, INFO exchange, line probe, equalizer training, scrambled data

It dials the number you enter, so the touch tones are the right ones. The connection speed changes the sound too, and 56K adds an extra V.90-style section. The sign-on screen follows the same timeline as the audio.

![Spectrogram of the synthesized call](docs/spectrogram.png)

## How it works

One Blood codebase builds the app from two parts, plus an optional relay for messaging real people:

- **In the browser:** the windows, menus, dialing, mail, messages and chat compile to WebAssembly. Blood holds all the state and draws every screen.
- **On your computer:** a small native server keeps the mailbox, synthesizes the sound and passes messages to AI buddies.

Browsers do not let WebAssembly touch the page directly, so `web/loader.js` passes clicks and keys in and puts the finished page on screen. It has no AOL behavior in it. The colors and bevels are plain CSS.

## What's inside

- Sign-on screen with setup, access numbers and the three-panel connection screen
- "Welcome!", "You've got mail!", "File's done!" and "Goodbye!"
- Mailbox that saves to disk. Buddies write back and strangers bounce.
- A Contributors group in the Buddy List: get a change merged and your screen name is in it
- Buddy List with door sounds, Instant Messages and profiles
- Instant Messages with real friends, through a [relay](RELAY.md) you or a friend runs
- CyberPal98, an optional AI buddy that runs on your own computer
- Town Square chat room, ten channels, and keywords (Ctrl+K)
- Weather, stock quotes, a download manager and a proper 1998 home page
- Draggable windows, a taskbar and Shut Down

## Run it

You need Blood 0.0.27, Clang 16 or newer, and `wasm-ld` (the `lld` package). To get that Blood version, run `blood toolchain install 0.0.27`. On Blood 0.0.28, run `blood pkg update` once before building.

```sh
git clone https://github.com/jwaynelowry/aol-blood
cd aol-blood
./build.sh
./aol_blood
```

Open <http://127.0.0.1:1998> and turn your speakers on.

## Chat with CyberPal98

The built-in buddy is a small local model with a cheerful 1998 chat-program personality. It needs no account and no API key.

1. Sign on.
2. Open **People → AI Buddy...**
3. Click **Get CyberPal98**.

That one step downloads a pinned llama.cpp runtime and [Qwen2.5-1.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct) (Apache 2.0, about 1.1 GB) into the data folder, checks the files against SHA-256, and puts CyberPal98 on the Buddy List. Double-click the name to chat. The same download is available from a terminal:

```sh
./setup-buddy.sh
```

If `AOL_DATA` points at a custom mailbox file, setup stores the buddy next to that file.

The model runs on the CPU through llama.cpp. The first reply after setup can take a few seconds while the model loads. Later Instant Messages are usually a second or two on a typical laptop.

To use your own OpenAI-compatible server instead, fill in the optional form on the same window: screen name, base URL, model, and an API key if the server wants one. Presets fill in OpenAI, xAI, OpenRouter, Ollama and LM Studio. Keys stay in `bots.json` beside the mailbox, readable only by your user account. They are never shown on the page, written to logs, or committed. To supply a key from the environment, set both `AOL_BOT_KEY` and `AOL_BOT_HOST` (for example `api.openai.com`). The key is sent only to that host. Changing a bot's host drops a saved key unless you type a new one.

Without a local buddy or a saved bot, the Buddy List and Instant Messages stay as they were.

| Variable | Default | Meaning |
|---|---|---|
| `AOL_PORT` | `1998` | Port on localhost |
| `AOL_DATA` | `data/state.json` | Where mail and your screen name are saved. Delete it to start over. |
| `AOL_WEB` | `web` | Folder with the page files |
| `AOL_BOT_KEY` | empty | Optional API key for a user-added bot. Used only together with `AOL_BOT_HOST`. |
| `AOL_BOT_HOST` | empty | Host that may receive `AOL_BOT_KEY`, such as `api.openai.com` |

Run the tests with `blood test` (they need Python 3 for a mock chat server). One of them decodes the touch tones back out of the generated audio.

## Code

| File | Job |
|---|---|
| `desk.blood` | Windows, menus, dialing, mail, messages, chat: all behavior |
| `pages.blood` | Draws each screen |
| `icons.blood` | Icons and the connection screen artwork |
| `client.blood` | The WebAssembly entry points |
| `contributors.blood` | The people in the Contributors group. Add yourself here. |
| `modem.blood` | Modem call and program sounds |
| `online.blood` | Mail, buddies, chat, channels, keywords |
| `bots.blood` | Bot names, chat URLs, and reply cleanup |
| `main.blood` | HTTP server, saved state, and bot proxy |
| `pals.blood` | Real People: joining a relay, requests and conversations |
| `wire.blood` | The messages the page and a relay exchange |
| `hub.blood` | The relay's rules: buddies, blocks, delivery and limits |
| `relay.blood` | The relay server and its admin commands |
| `setup-buddy.sh` | Downloads the pinned local buddy runtime and weights |
| `aol_tests.blood` | Tests |
| `bots_tests.blood` | Tests for the AI buddies |
| `contributors_tests.blood` | Checks the Contributors list |
| `ui_tests.blood` | Tests for the interface |
| `hub_tests.blood`, `pals_tests.blood` | Tests for the relay and for Real People |
| `web/` | Page shell, styles, the JavaScript loader and voice clips |

Everything runs on your computer unless you join a relay. Built-in buddies are scripted. CyberPal98 is a local 1998 chat program, and any bots you add answer through an API you choose. The password box is only for show, and the server listens on localhost only. Bot keys stay in `bots.json` beside the mailbox.

The icons were drawn for this project. The four voice lines were generated with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), not taken from AOL.

## License and contributing

The code is under the [MIT License](LICENSE). Anyone can use, change and share it, as long as the license notice stays with it. Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md) and the [good first issues](https://github.com/jwaynelowry/aol-blood/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22).

CyberPal98 downloads [llama.cpp](https://github.com/ggml-org/llama.cpp) (MIT) and [Qwen2.5 1.5B Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) (Apache 2.0). They are not part of this repo and keep their own licenses.

This is a fan-made tribute. It is not affiliated with or endorsed by AOL, whose names and marks belong to their owners.
