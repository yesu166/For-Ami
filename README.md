# For Ami

A small illustrated New Year story.

## Run it

```bash
npm install
npm run dev
```

Build the production site into `dist/`:

```bash
npm run build
npm run preview
```

The story lives in `index.html`, `src/main.js`, and `src/audio.js`. Three.js is bundled locally by Vite and loaded on demand (skipped when `prefers-reduced-motion: reduce` is set). Google Fonts are still loaded from the web; the scrapbook story remains usable if WebGL is unavailable.

## Music

Add your chosen audio file at `public/music/your-song.mp3` (served as `music/your-song.mp3`). Playback is user-controlled and starts only after the visitor presses Play; the vinyl keeps its angle when paused and resumes from there. Leaving the music scene pauses playback, and the song does not loop. Progress, elapsed time, and duration are shown once the file loads.

## Paper sounds

Small recorded paper Foley clips live in `public/audio/sfx/` with attribution and licensing in `public/audio/sfx/ASSETS.md`. They play only after a visitor interaction and can be muted with the `SFX on/off` button in the header, independently of the music.

## Story

1. Envelope invitation
2. Personal note
3. New Year wishes
4. Music interlude
5. Playful yes/no question
6. Closing message

The No button keeps playfully evading pointers and touches inside its bounded area without ever becoming catchable; Yes is always available. With reduced motion enabled, No is visibly unavailable and Yes remains fully accessible.
