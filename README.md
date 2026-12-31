# For Ami

A standalone, single-file New Year story for Amirdha.

## Run it

The entire experience is in `index.html`. No React, Vite, npm install, or build step is required.

For local testing, serve the folder over HTTP:

```bash
py -m http.server 5500
```

Then open http://localhost:5500.

Three.js is imported directly from jsDelivr in the HTML module. An internet connection is needed for the 3D background and web fonts. The scrapbook story remains usable if WebGL is unavailable.

## Music

Add your chosen audio file at `music/your-song.mp3`. Playback is user-controlled and starts only after the visitor presses Play.

## Story

1. Envelope invitation
2. Personal note
3. New Year wishes
4. Music interlude
5. Playful yes/no question
6. Closing message

The No button evades the mouse inside its bounded area, then settles after several escapes. On touch screens it dodges twice, then becomes clickable.
