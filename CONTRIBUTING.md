# Contributing

Anyone is welcome to contribute. Bug reports, ideas, fixes and new 1998 nonsense all help.

## Report a bug or suggest something

[Open an issue](https://github.com/jwaynelowry/aol-blood/issues). For a bug, say what you did, what happened, and which computer, browser and Blood version you use.

## Find something to do

- [Good first issues](https://github.com/jwaynelowry/aol-blood/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) are small and say which file to change.
- [Help wanted](https://github.com/jwaynelowry/aol-blood/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22) has the bigger ones.

Comment on an issue before you start, so two people do not build the same thing.

## Get on the Buddy List

When your change is merged, your screen name goes in the **Contributors** group that everyone sees. Add yourself to [`contributors.blood`](contributors.blood) in the same pull request. Double-clicking your name shows your profile.

## Send a change

1. Fork the repo and make a branch.
2. Build it with `./build.sh`. The [README](README.md#run-it) lists what you need.
3. Make your change. Add a test when it changes behavior.
4. Run `blood check` and `blood test`. GitHub runs the same checks on your pull request.
5. Open a pull request that says what changed and why. Add a screenshot if it changes how something looks.

For anything big, open an issue first so nobody does the work twice.

## Good to know

- App behavior belongs in Blood. `web/loader.js` only passes messages between Blood and the browser.
- Do not add AOL's own logos, artwork, recordings or other material you do not have the right to share.
- Never commit API keys or anything from `data/` or `relay-data/`.

By contributing, you agree that your work is shared under the project's [MIT License](LICENSE).
