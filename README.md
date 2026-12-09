# Genius Jawi Adventure — Playable Demo

Play it here: <https://azrinfreeman.github.io/genius-celik-jawi-demo/>

A browser-based Jawi learning adventure for children aged 4–7, with Malay/English
presentation, 16 missions, local learner profiles, audio prompts, letter tracing,
puzzles, word building, and story activities.

## Privacy

This demo runs entirely in your browser. There is no account, no tracking, and no
network calls to any server — the online league is disabled in this build. Learner
progress is saved only in your browser's `localStorage` on this device. Clearing
site data removes it.

## About this repository

Everything except this README and `.nojekyll` is **generated build output** from a
private source repository (`Genius-Jawi-Adventure`), produced by
`scripts/build-web-demo.ps1`. Please don't edit the game files here directly —
report issues against the portfolio site instead:

- Portfolio: <https://azrinfreeman.github.io/>
- To update this demo: rebuild in the source repo, copy the contents of
  `dist-demo/` over this folder (keeping `README.md`, `.nojekyll`, and `.git`),
  then commit and push.

## Running locally

Any static file server works, for example from this folder:

```sh
python -m http.server 8080
```

Then open <http://localhost:8080/>. Microphone features (Pronunciation Studio)
need a secure context and your permission.
