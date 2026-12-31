# For Ami

A standalone, single-file New Year story for Amirdha.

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

The story lives in `index.html` and `src/main.js`. Three.js is bundled locally by Vite and loaded on demand (skipped when `prefers-reduced-motion: reduce` is set). Google Fonts are still loaded from the web; the scrapbook story remains usable if WebGL is unavailable.

## Music

Add your chosen audio file at `public/music/your-song.mp3` (served as `music/your-song.mp3`). Playback is user-controlled and starts only after the visitor presses Play.

## Story

1. Envelope invitation
2. Personal note
3. New Year wishes
4. Music interlude
5. Playful yes/no question
6. Closing message

The No button evades the mouse inside its bounded area, then settles after several escapes. On touch screens it dodges twice, then becomes clickable.
