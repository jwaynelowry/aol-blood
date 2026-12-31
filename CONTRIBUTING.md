# Contributing

Anyone is welcome to contribute. Bug reports, ideas, fixes and new 1998 nonsense all help.

## Report a bug or suggest something

[Open an issue](https://github.com/jwaynelowry/aol-blood/issues). For a bug, say what you did, what happened, and which computer, browser and Blood version you use.

## Send a change

1. Fork the repo and make a branch.
2. Build it with `./build.sh`. The [README](README.md#run-it) lists what you need.
3. Make your change. Add a test when it changes behavior.
4. Run `blood check` and `blood test`.
5. Open a pull request that says what changed and why. Add a screenshot if it changes how something looks.

For anything big, open an issue first so nobody does the work twice.

## Good to know

- App behavior belongs in Blood. `web/loader.js` only passes messages between Blood and the browser.
- Do not add AOL's own logos, artwork, recordings or other material you do not have the right to share.
- Never commit API keys or anything from `data/`.

By contributing, you agree that your work is shared under the project's [MIT License](LICENSE).
