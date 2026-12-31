// Configurable song path; the file itself is supplied by the author later.
const SONG_URL = "music/your-song.mp3";
const SPIN_DEG_PER_SECOND = 72; // one continuous 5-second revolution
const UNAVAILABLE_MESSAGE = "This song isn't here yet — add music/your-song.mp3 to enable playback.";

/* Small, reusable paper Foley manager.
   - Only tiny, locally bundled recordings (< 15 KB each), preloaded lazily on first use.
   - Gated behind a real user gesture and independent of the music player. */
export function createSfxManager() {
  const catalog = {
    open: {src: "audio/sfx/paper-open.mp3", volume: .48},
    turn: {src: "audio/sfx/paper-turn.mp3", volume: .42},
    rustle: {src: "audio/sfx/paper-rustle.mp3", volume: .62},
    chime: {src: "audio/sfx/soft-chime.mp3", volume: .28}
  };
  const players = new Map();
  const lastPlayed = new Map();
  const unavailable = new Set();
  let enabled = true;
  let unlocked = false;

  const unlock = () => { unlocked = true; };
  document.addEventListener("pointerdown", unlock, {once: true, capture: true, passive: true});
  document.addEventListener("keydown", unlock, {once: true, capture: true});

  function playerFor(name) {
    const item = catalog[name];
    if (!item || unavailable.has(name)) return null;
    let player = players.get(name);
    if (!player) {
      player = new Audio(item.src);
      player.preload = "auto";
      player.volume = item.volume;
      player.addEventListener("error", () => unavailable.add(name), {once: true});
      players.set(name, player);
    }
    return player;
  }

  return {
    get enabled() { return enabled; },
    setEnabled(value) {
      enabled = Boolean(value);
    },
    play(name, {cooldown = 240} = {}) {
      if (!enabled || !unlocked) return;
      const now = performance.now();
      if (now - (lastPlayed.get(name) ?? -Infinity) < cooldown) return;
      const player = playerFor(name);
      if (!player) return;
      lastPlayed.set(name, now);
      try {
        player.pause();
        player.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata has arrived.
      }
      const result = player.play();
      if (result && typeof result.catch === "function") result.catch(() => {});
    }
  };
}

/* Single source of truth for the music player.
   Visual state follows the <audio> element's events, so play/pause/end/error
   can never leave the vinyl spinning or the tonearm stuck on the record. */
export function createMusicPlayer() {
  const audio = document.getElementById("song");
  const record = document.getElementById("record");
  const musicCard = document.querySelector(".music-card");
  const musicToggle = document.getElementById("musicToggle");
  const playIcon = document.getElementById("playIcon");
  const playLabel = document.getElementById("playLabel");
  const musicStatus = document.getElementById("musicStatus");
  const progressBar = document.getElementById("musicProgress");
  const progressFill = document.getElementById("musicProgressFill");
  const timeCurrent = document.getElementById("timeCurrent");
  const timeTotal = document.getElementById("timeTotal");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  audio.removeAttribute("loop");
  if (audio.getAttribute("src") !== SONG_URL) audio.setAttribute("src", SONG_URL);

  let playing = false;
  let completed = false;
  let navPausePending = false;
  let angle = 0;
  let frame = 0;
  let lastFrame = 0;

  function stopSpin() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    record.style.transform = `rotate(${angle.toFixed(2)}deg)`;
  }

  function startSpin() {
    stopSpin();
    if (reducedMotion.matches) return;
    const tick = now => {
      if (!playing) return;
      if (lastFrame) angle = (angle + (now - lastFrame) * SPIN_DEG_PER_SECOND / 1000) % 360;
      lastFrame = now;
      record.style.transform = `rotate(${angle.toFixed(2)}deg)`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  function setPlaying(next) {
    if (playing === next) return;
    playing = next;
    musicCard.classList.toggle("playing", next);
    playIcon.textContent = next ? "❚❚" : "▶";
    playLabel.textContent = next ? "Pause the song" : completed ? "Play it again" : "Play the song";
    musicToggle.setAttribute("aria-pressed", next ? "true" : "false");
    document.dispatchEvent(new CustomEvent("forami:music", {detail: next}));
    if (next) startSpin(); else stopSpin();
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const whole = Math.floor(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
  }

  function updateProgress() {
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    const current = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    const percent = duration ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0;
    progressFill.style.width = percent + "%";
    progressBar.setAttribute("aria-valuenow", String(Math.round(percent)));
    timeCurrent.textContent = formatTime(current);
    timeTotal.textContent = duration ? formatTime(duration) : "--:--";
  }

  audio.addEventListener("play", () => {
    completed = false;
    navPausePending = false;
    setPlaying(true);
    musicStatus.textContent = "Let it play while you read, if you like.";
  });

  audio.addEventListener("pause", () => {
    setPlaying(false);
    if (navPausePending) {
      navPausePending = false;
      musicStatus.textContent = "Paused while you were away.";
    } else if (!audio.ended && !audio.error) {
      musicStatus.textContent = "Paused. Press play whenever you like.";
    }
  });

  audio.addEventListener("ended", () => {
    completed = true;
    setPlaying(false);
    playLabel.textContent = "Play it again";
    musicStatus.textContent = "That's the end — press play to listen again.";
    updateProgress();
  });

  audio.addEventListener("error", () => {
    completed = false;
    setPlaying(false);
    musicStatus.textContent = UNAVAILABLE_MESSAGE;
  });

  audio.addEventListener("loadedmetadata", updateProgress);
  audio.addEventListener("timeupdate", updateProgress);

  musicToggle.addEventListener("click", () => {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    // Replay from the beginning if the song finished.
    if (completed || (Number.isFinite(audio.duration) && audio.duration > 0 && audio.currentTime >= audio.duration - .05)) {
      try { audio.currentTime = 0; } catch { /* ignore */ }
    }
    const result = audio.play();
    if (result && typeof result.catch === "function") {
      result.catch(() => {
        setPlaying(false);
        musicStatus.textContent = UNAVAILABLE_MESSAGE;
      });
    }
  });

  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) stopSpin();
    else if (playing) startSpin();
  });

  updateProgress();

  return {
    stopForNavigation() {
      if (audio.paused) return;
      navPausePending = true;
      audio.pause();
      if (!audio.paused) navPausePending = false;
    },
    get isPlaying() { return playing; }
  };
}
