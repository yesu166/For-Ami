// Standalone IST launch gate. Existing story navigation and scene logic remain unchanged.
const RELEASE_AT_UTC = Date.UTC(2026, 11, 31, 18, 30, 0); // 1 Jan 2027, 00:00:00 IST
const root = document.documentElement;
const screen = document.getElementById("unlockScreen");
const card = screen?.querySelector(".unlock-card");
const fields = {
  days: document.getElementById("unlockDays"),
  hours: document.getElementById("unlockHours"),
  minutes: document.getElementById("unlockMinutes"),
  seconds: document.getElementById("unlockSeconds")
};
const soundButton = document.getElementById("unlockSound");
let ticker = 0;
let audioContext = null;
let ambience = [];
let soundOn = false;

function pad(value) { return String(value).padStart(2, "0"); }

function stopAmbience() {
  if (!audioContext) return;
  const now = audioContext.currentTime;
  ambience.forEach(osc => {
    try { osc.stop(now + .08); } catch {}
  });
  ambience = [];
  soundOn = false;
  soundButton.textContent = "♪ Turn on soft ambience";
  soundButton.setAttribute("aria-pressed", "false");
}

async function toggleAmbience() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    soundButton.textContent = "Sound is not available in this browser";
    return;
  }
  if (soundOn) { stopAmbience(); return; }
  try {
    audioContext ||= new AudioContextClass();
    await audioContext.resume();
    const master = audioContext.createGain();
    master.gain.value = 0.0001;
    master.connect(audioContext.destination);
    master.gain.setTargetAtTime(.018, audioContext.currentTime, 1.8);
    // A quiet, original two-note ambient pad. No external track or dependency.
    [174.61, 261.63, 349.23].forEach((frequency, index) => {
      const osc = audioContext.createOscillator();
      const voice = audioContext.createGain();
      osc.type = index === 1 ? "sine" : "triangle";
      osc.frequency.value = frequency;
      voice.gain.value = index === 2 ? .12 : .2;
      osc.connect(voice).connect(master);
      osc.start();
      ambience.push(osc);
    });
    ambience.push({stop: () => master.gain.setTargetAtTime(.0001, audioContext.currentTime, .35)});
    soundOn = true;
    soundButton.textContent = "♪ Soft ambience on · turn off";
    soundButton.setAttribute("aria-pressed", "true");
  } catch {
    soundButton.textContent = "Sound could not start";
  }
}

function unlock() {
  if (!root.classList.contains("unlock-locked")) return;
  window.clearTimeout(ticker);
  stopAmbience();
  card?.classList.add("is-opening");
  window.setTimeout(() => {
    root.classList.remove("unlock-locked");
    screen.hidden = true;
    screen.setAttribute("aria-hidden", "true");
  }, 520);
}

function updateCountdown() {
  const remaining = RELEASE_AT_UTC - Date.now();
  if (remaining <= 0) {
    Object.values(fields).forEach(field => { if (field) field.textContent = "00"; });
    unlock();
    return;
  }
  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  fields.days.textContent = pad(days);
  fields.hours.textContent = pad(hours);
  fields.minutes.textContent = pad(minutes);
  fields.seconds.textContent = pad(seconds);
  ticker = window.setTimeout(updateCountdown, Math.min(250, remaining % 1000 || 250));
}

soundButton?.addEventListener("click", toggleAmbience);
if (Date.now() >= RELEASE_AT_UTC) {
  unlock();
} else {
  updateCountdown();
}
