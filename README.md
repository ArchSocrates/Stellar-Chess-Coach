# Stellar: Chess Coach

An offline Android chess coach for phones (including Poco) and tablets (including Xiaomi Pad 8). No account, no ads, no network permission. All progress is stored on the device.

## Install

1. Open the **Releases** page and download `Stellar-v1.5.apk` on your device.
2. Open the file. When Android asks, allow your browser or file manager to install apps (on HyperOS: *Allow from this source*).

Requires Android 15, 16 or 17.

## What's inside

- **Guided games**, where the coach talks you through each move, full move explanations, and tips and tricks.
- **Liquid glass design**, original sound effects and spoken instructions (uses your device's text-to-speech voice).
- **Your own rating**: type your Chess.com rating, or take the skill test.
- **Rated or unrated** choice before each game; rated games move your rating and have no hints, undo or coach help.
- **Unlimited games** against 12 bots (about 250 to 3000), with bullet, blitz, rapid, daily, custom and untimed controls, or two players on one device.
- **Live coach**: rates each move, explains mistakes, offers retry, hints and a threat highlighter.
- **Game review**: accuracy, evaluation graph, better moves, and your mistakes turned into puzzles.
- **Lessons**: openings, tactics, traps, strategy and endgames, with practice against the engine.
- **Capablanca course**: *Chess Fundamentals* (1921) in plain words with its positions played on the board, plus its 14 annotated games to replay or guess move by move.
- **1,200+ puzzles**, a daily puzzle and Puzzle Rush.

Bot ratings and your rating are local estimates, not comparable one-to-one with online ratings.

## Build

```sh
cd android
echo sdk.dir=/path/to/android-sdk > local.properties
gradle assembleRelease      # Gradle 8.13+, JDK 17+, SDK platform 37
```

Signing: create `android/keystore.properties` (not committed) with `storeFile`, `storePassword`, `keyAlias` and `keyPassword`. Updates must be signed with the same key as the installed app.

The app itself is plain HTML, CSS and JavaScript in `www/`, shown in a WebView. `npm run serve` runs it in a desktop browser. `npm install && npm run verify` checks lesson and test positions with Stockfish. `node tools/book/build.mjs` rebuilds the course from the book's moves and rejects any illegal one. `tools/genpuzzles.mjs` generates puzzles from engine games.

## Licences

GPL-3.0-or-later (see `LICENSE`). Course text and moves: J. R. Capablanca, *Chess Fundamentals* (1921), public domain, from the Project Gutenberg transcription (ebook 33870). Bundles [Stockfish 18](https://github.com/nmrugg/stockfish.js) (GPL-3.0), [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause, see `www/vendor/chess.js.LICENSE`) and the Cburnett piece set from Wikimedia Commons via [cm-chessboard](https://github.com/shaack/cm-chessboard) (CC BY-SA 3.0).

Not affiliated with or endorsed by Chess.com.

## Releasing

Commit the signed APK as `dist/Stellar-v<version>.apk` and push to `main`. The **Release APK** workflow publishes it under Releases.
