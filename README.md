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

One Blood codebase builds two programs:

- **In the browser:** the windows, menus, dialing, mail, messages and chat compile to WebAssembly. Blood holds all the state and draws every screen.
- **On your computer:** a small native server keeps the mailbox and synthesizes the sound.

Browsers do not let WebAssembly touch the page directly, so `web/loader.js` passes clicks and keys in and puts the finished page on screen. It has no AOL behavior in it. The colors and bevels are plain CSS.

## What's inside

- Sign-on screen with setup, access numbers and the three-panel connection screen
- "Welcome!", "You've got mail!", "File's done!" and "Goodbye!"
- Mailbox that saves to disk. Buddies write back and strangers bounce.
- Buddy List with door sounds, Instant Messages and profiles
- Town Square chat room, ten channels, and keywords (Ctrl+K)
- Weather, stock quotes, a download manager and a proper 1998 home page
- Draggable windows, a taskbar and Shut Down

## Run it

You need Blood 0.0.27, Clang 16 or newer, and `wasm-ld` (the `lld` package).

```sh
git clone https://github.com/jwaynelowry/aol-blood
cd aol-blood
./build.sh
./aol_blood
```

Open <http://127.0.0.1:1998> and turn your speakers on.

| Variable | Default | Meaning |
|---|---|---|
| `AOL_PORT` | `1998` | Port on localhost |
| `AOL_DATA` | `data/state.json` | Where mail and your screen name are saved. Delete it to start over. |
| `AOL_WEB` | `web` | Folder with the page files |

Run the tests with `blood test`. One of them decodes the touch tones back out of the generated audio.

## Code

| File | Job |
|---|---|
| `desk.blood` | Windows, menus, dialing, mail, messages, chat: all behavior |
| `pages.blood` | Draws each screen |
| `icons.blood` | Icons and the connection screen artwork |
| `client.blood` | The WebAssembly entry points |
| `modem.blood` | Modem call and program sounds |
| `online.blood` | Mail, buddies, chat, channels, keywords |
| `main.blood` | HTTP server and saved state |
| `aol_tests.blood` | Tests |
| `ui_tests.blood` | Tests for the interface |
| `web/` | Page shell, styles, the JavaScript loader and voice clips |

Everything runs on your computer. The people and replies are scripted, the password box is only for show, and the server listens on localhost only.

The icons were drawn for this project. The four voice lines were generated with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), not taken from AOL.

This is a fan-made tribute. It is not affiliated with or endorsed by AOL, whose names and marks belong to their owners.
