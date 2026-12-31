# For Ami

A small, mobile-first New Year story for Amirdha. Built with React + Vite.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Add the music

Place a legally usable audio file at:

`public/music/your-song.mp3`

The music is user-controlled and starts only after the visitor presses Play. The current prototype intentionally contains no bundled copyrighted song.

## Story flow

1. Invitation and envelope
2. Personal note
3. New Year wishes
4. Music interlude
5. Yes / No question
6. Closing note

The No button playfully dodges a few times, then settles and remains clickable. On touch devices it dodges on tap, then settles. Both choices lead to a respectful ending.
