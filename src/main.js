import "./scenes.css";
import {createSfxManager, createMusicPlayer} from "./audio.js";

const sfx = createSfxManager();
const music = createMusicPlayer();
const pages = [...document.querySelectorAll(".page")];
const dots = [...document.querySelectorAll(".progress i")];
const pageCount = document.getElementById("pageCount");
let currentPage = 0;
let finalLetterPlayed = false;
pages.forEach((page, i) => {
  page.hidden = i !== 0;
  page.setAttribute("aria-hidden", i === 0 ? "false" : "true");
});

function showPage(index) {
  // Leaving the music scene always stops playback; returning never resumes it.
  if (currentPage === 3 && index !== 3) music.stopForNavigation();
  currentPage = Math.max(0, Math.min(pages.length - 1, index));
  pages.forEach((page, i) => {
    page.hidden = i !== currentPage;
    page.setAttribute("aria-hidden", i === currentPage ? "false" : "true");
  });
  dots.forEach((dot, i) => dot.classList.toggle("active", i <= currentPage));
  pageCount.textContent = String(currentPage + 1).padStart(2, "0") + " / 06";
  document.dispatchEvent(new CustomEvent("forami:scene", {detail: currentPage}));
  window.scrollTo({top: 0, behavior: "smooth"});
}

const sfxToggle = document.getElementById("sfxToggle");
const sfxLabel = document.getElementById("sfxLabel");
sfxToggle.addEventListener("click", () => {
  const enabled = !sfx.enabled;
  sfx.setEnabled(enabled);
  sfxToggle.setAttribute("aria-pressed", String(enabled));
  sfxToggle.setAttribute("aria-label", enabled ? "Paper sound effects on" : "Paper sound effects off");
  sfxLabel.textContent = enabled ? "SFX on" : "SFX off";
});

const openButton = document.getElementById("openLetter");
openButton.addEventListener("pointerenter", event => {
  if (event.pointerType === "mouse") openButton.classList.add("priming");
});
openButton.addEventListener("pointerleave", () => openButton.classList.remove("priming"));
openButton.addEventListener("pointerdown", () => openButton.classList.add("priming"));
function waitForEnvelope() {
  return new Promise(resolve => {
    let resolved = false;
    const done = () => {
      if (resolved) return;
      resolved = true;
      window.clearTimeout(fallback);
      resolve();
    };
    // Safety net for browsers that do not report finished animations.
    const fallback = window.setTimeout(done, 1400);
    requestAnimationFrame(() => {
      const running = openButton.getAnimations({subtree:true}).filter(animation => animation.playState !== "finished");
      if (!running.length) {
        done();
        return;
      }
      Promise.allSettled(running.map(animation => animation.finished)).then(done);
    });
  });
}

openButton.addEventListener("click", async () => {
  if (openButton.classList.contains("opened")) return;
  openButton.classList.add("opened");
  sfx.play("open");
  await waitForEnvelope();
  if (currentPage === 0) {
    sfx.play("chime", {cooldown: 0});
    showPage(1);
  }
});
document.querySelectorAll("[data-next]").forEach(button => {
  button.addEventListener("click", () => {
    sfx.play("turn");
    showPage(currentPage + 1);
  });
});

const arena = document.getElementById("arena");
const noButton = document.getElementById("noButton");
const yesButton = document.getElementById("yesButton");
const questionFoot = document.getElementById("questionFoot");
const endingAck = document.getElementById("endingAck");
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const defaultFoot = "No pressure, promise.";
const reducedFoot = "A calmer version here — choose Yes when you're ready.";
let lastEscape = 0;
let escapeIndex = 0;
let lastDestination = null;

function applyNoAvailability() {
  const unavailable = reducedMotionQuery.matches;
  noButton.disabled = unavailable;
  noButton.classList.toggle("unavailable", unavailable);
  if (unavailable) {
    noButton.style.left = "";
    noButton.style.top = "";
    lastDestination = null;
  }
  questionFoot.textContent = unavailable ? reducedFoot : defaultFoot;
}
applyNoAvailability();
if (reducedMotionQuery.addEventListener) reducedMotionQuery.addEventListener("change", applyNoAvailability);
else reducedMotionQuery.addListener(applyNoAvailability);

function arenaGeometry() {
  const arenaRect = arena.getBoundingClientRect();
  const noRect = noButton.getBoundingClientRect();
  const yesRect = yesButton.getBoundingClientRect();
  const padding = window.innerWidth < 420 ? 6 : 8;
  const halfW = noRect.width / 2;
  const halfH = noRect.height / 2;
  const minX = halfW + padding;
  const maxX = arenaRect.width - halfW - padding;
  const minY = halfH + padding;
  const maxY = arenaRect.height - halfH - padding;
  const clampX = x => maxX >= minX ? Math.min(maxX, Math.max(minX, x)) : arenaRect.width / 2;
  const clampY = y => maxY >= minY ? Math.min(maxY, Math.max(minY, y)) : arenaRect.height / 2;
  return {arenaRect, noRect, yesRect, halfW, halfH, minX, maxX, minY, maxY, clampX, clampY};
}

function clampNoButton() {
  if (!noButton.style.left || reducedMotionQuery.matches) return;
  const {arenaRect, halfW, halfH, noRect, clampX, clampY} = arenaGeometry();
  const x = clampX(noRect.left - arenaRect.left + halfW);
  const y = clampY(noRect.top - arenaRect.top + halfH);
  noButton.style.left = (x / arenaRect.width * 100) + "%";
  noButton.style.top = (y / arenaRect.height * 100) + "%";
  lastDestination = {x, y};
}

/* Pointer-aware escape: picks a safe destination away from the pointer,
   clear of the Yes button and inside the arena, with no catchable state. */
function escapeNo(pointerX, pointerY, force = false) {
  if (reducedMotionQuery.matches || noButton.disabled) return;
  const now = performance.now();
  if (!force && now - lastEscape < 100) return;

  const {arenaRect, noRect, yesRect, halfW, halfH, minX, maxX, minY, maxY, clampX, clampY} = arenaGeometry();
  const rendered = {
    x: noRect.left - arenaRect.left + halfW,
    y: noRect.top - arenaRect.top + halfH
  };
  const current = lastDestination
    ? {x: clampX(lastDestination.x), y: clampY(lastDestination.y)}
    : rendered;
  const pointer = Number.isFinite(pointerX) && Number.isFinite(pointerY)
    ? {x: pointerX - arenaRect.left, y: pointerY - arenaRect.top}
    : rendered;

  const triggerRadius = window.innerWidth < 700 ? 120 : 155;
  if (!force && Math.hypot(pointer.x - rendered.x, pointer.y - rendered.y) > triggerRadius) return;

  // Primary direction: directly away from the pointer.
  let dirX = current.x - pointer.x;
  let dirY = current.y - pointer.y;
  const dirLen = Math.hypot(dirX, dirY);
  if (dirLen < 1) {
    const yesX = yesRect.left - arenaRect.left + yesRect.width / 2;
    dirX = current.x >= yesX ? 1 : -1;
    dirY = .3;
  } else {
    dirX /= dirLen;
    dirY /= dirLen;
  }
  const travel = Math.max(90, Math.min(220, Math.hypot(arenaRect.width, arenaRect.height) * .45));
  const preferred = {x: clampX(current.x + dirX * travel), y: clampY(current.y + dirY * travel)};

  const yes = {
    x: yesRect.left - arenaRect.left + yesRect.width / 2,
    y: yesRect.top - arenaRect.top + yesRect.height / 2,
    halfW: yesRect.width / 2,
    halfH: yesRect.height / 2
  };
  const overlapWithYes = point => {
    const ox = Math.max(0, halfW + yes.halfW + 8 - Math.abs(point.x - yes.x));
    const oy = Math.max(0, halfH + yes.halfH + 8 - Math.abs(point.y - yes.y));
    return ox * oy;
  };
  const minTravel = window.innerWidth < 420 ? 62 : 88;
  const candidates = [preferred];
  const cols = 6;
  const rows = 4;
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      candidates.push({
        x: minX + (maxX - minX) * (c / cols),
        y: minY + (maxY - minY) * (r / rows)
      });
    }
  }
  for (const scale of [1.35, 1.9]) {
    candidates.push({x: clampX(current.x + dirX * travel * scale), y: clampY(current.y + dirY * travel * scale)});
  }
  candidates.push({x: minX, y: minY}, {x: maxX, y: minY}, {x: minX, y: maxY}, {x: maxX, y: maxY});

  const jitterSeed = ++escapeIndex * .61803398875;
  let destination = preferred;
  let bestScore = -Infinity;

  candidates.forEach((raw, i) => {
    const point = {x: clampX(raw.x), y: clampY(raw.y)};
    const distPointer = Math.hypot(point.x - pointer.x, point.y - pointer.y);
    const distCurrent = Math.hypot(point.x - current.x, point.y - current.y);
    const againstPointer = (point.x - current.x) * dirX + (point.y - current.y) * dirY;
    const distPrevious = lastDestination ? Math.hypot(point.x - lastDestination.x, point.y - lastDestination.y) : 100;
    const jitter = Math.sin((i + 1) * 12.9898 + jitterSeed * 78.233) * 8;
    const score = distPointer * 1.8 + distCurrent * .7 + againstPointer * .9
      + Math.min(distPrevious, 90) * .45 + jitter;
    if (overlapWithYes(point) > 0 || distCurrent < minTravel) return;
    if (score > bestScore) {
      bestScore = score;
      destination = point;
    }
  });

  // Tight-arena fallback: stay clear of Yes, then maximize distance from the pointer.
  if (bestScore === -Infinity) {
    candidates.forEach(raw => {
      const point = {x: clampX(raw.x), y: clampY(raw.y)};
      const score = -overlapWithYes(point) * 100
        + Math.hypot(point.x - pointer.x, point.y - pointer.y) * 1.5
        + Math.hypot(point.x - current.x, point.y - current.y) * .5;
      if (score > bestScore) {
        bestScore = score;
        destination = point;
      }
    });
  }

  lastEscape = now;
  lastDestination = destination;
  noButton.style.left = (destination.x / arenaRect.width * 100) + "%";
  noButton.style.top = (destination.y / arenaRect.height * 100) + "%";
  noButton.classList.remove("dodge");
  void noButton.offsetWidth;
  noButton.classList.add("dodge");
  const questionCard = document.querySelector(".question-card");
  questionCard.classList.remove("react");
  void questionCard.offsetWidth;
  questionCard.classList.add("react");
}

arena.addEventListener("pointermove", event => {
  if (event.pointerType === "mouse" || event.pointerType === "pen") escapeNo(event.clientX, event.clientY);
});

noButton.addEventListener("pointerenter", event => {
  if (event.pointerType !== "touch") escapeNo(event.clientX, event.clientY, true);
});

noButton.addEventListener("pointerdown", event => {
  event.preventDefault();
  escapeNo(event.clientX, event.clientY, true);
});

noButton.addEventListener("keydown", event => {
  if (event.key === "Enter" || event.key === " ") event.preventDefault();
});

// Both answers lead to the same letter; only the tiny seal acknowledges the interaction.
function finishQuestion() {
  document.querySelector('[data-page="4"]').classList.add("chosen");
  endingAck.textContent = "♡";
  sfx.play("turn");
  window.setTimeout(() => {
    if (currentPage !== 4) return;
    if (!finalLetterPlayed) {
      finalLetterPlayed = true;
      sfx.play("rustle", {cooldown: 0});
    }
    showPage(5);
  }, 180);
}

noButton.addEventListener("click", event => {
  event.preventDefault();
  if (event.detail !== 0) escapeNo(event.clientX, event.clientY, true);
});

yesButton.addEventListener("click", () => {
  finishQuestion();
});

window.addEventListener("resize", clampNoButton, {passive:true});
window.addEventListener("orientationchange", () => setTimeout(clampNoButton, 120), {passive:true});

document.getElementById("restart").addEventListener("click", () => {
  escapeIndex = 0;
  lastEscape = 0;
  lastDestination = null;
  noButton.style.left = "";
  noButton.style.top = "";
  noButton.classList.remove("dodge");
  document.querySelector('[data-page="4"]').classList.remove("chosen", "react");
  openButton.classList.remove("priming", "opened");
  endingAck.textContent = "";
  finalLetterPlayed = false;
  applyNoAvailability();
  showPage(0);
});

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!reducedMotion) {
  import("three").then(({Scene,PerspectiveCamera,WebGLRenderer,Mesh,MeshBasicMaterial,Shape,ShapeGeometry,PlaneGeometry,SphereGeometry,TorusGeometry,DoubleSide}) => {
    const canvas = document.getElementById("world");
    let renderer;
    try {
      renderer = new WebGLRenderer({canvas, alpha:true, antialias:window.innerWidth > 700, powerPreference:"low-power"});
    } catch {
      return;
    }

    const scene = new Scene();
    const camera = new PerspectiveCamera(48, window.innerWidth / window.innerHeight, .1, 80);
    camera.position.z = 19;

    const makeStar = () => {
      const shape = new Shape();
      for (let i = 0; i < 10; i++) {
        const angle = Math.PI / 2 + i * Math.PI / 5;
        const radius = i % 2 === 0 ? .55 : .23;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) shape.moveTo(x,y); else shape.lineTo(x,y);
      }
      shape.closePath();
      return new ShapeGeometry(shape);
    };

    const starGeo = makeStar();
    const paperGeo = new PlaneGeometry(.42,.26);
    const beadGeo = new SphereGeometry(.055,8,8);
    const heartShape = new Shape();
    heartShape.moveTo(0,.28);
    heartShape.bezierCurveTo(-.52,.72,-.78,.02,0,-.48);
    heartShape.bezierCurveTo(.78,.02,.52,.72,0,.28);
    const heartGeo = new ShapeGeometry(heartShape);
    const palette = [0x7fa5c4,0xe2a5b3,0xe4c58e,0xf5eee0];
    const objects = [];
    const total = window.innerWidth < 700 ? 20 : 34;

    for (let i = 0; i < total; i++) {
      const type = i % 8 === 0 ? "heart" : i % 5 === 0 ? "star" : i % 4 === 0 ? "bead" : "paper";
      const geometry = type === "heart" ? heartGeo : type === "star" ? starGeo : type === "bead" ? beadGeo : paperGeo;
      const material = new MeshBasicMaterial({color:palette[i % palette.length],transparent:true,opacity:.28,side:DoubleSide,depthWrite:false});
      const mesh = new Mesh(geometry,material);
      const scale = type === "bead" ? .8 + Math.random() : .28 + Math.random() * .35;
      mesh.scale.setScalar(scale);
      mesh.position.set((Math.random()-.5)*18,(Math.random()-.5)*13,(Math.random()-.5)*4);
      mesh.rotation.z = Math.random()*Math.PI;
      scene.add(mesh);
      objects.push({mesh,speed:.22+Math.random()*.28,sway:.12+Math.random()*.22,phase:Math.random()*6.28,spin:(Math.random()-.5)*.3,baseX:mesh.position.x});
    }

    const halos = [];
    for (let i=0;i<3;i++) {
      const material = new MeshBasicMaterial({color:palette[i],transparent:true,opacity:.10,side:DoubleSide,depthWrite:false});
      const ring = new Mesh(new TorusGeometry(.5,.012,6,64),material);
      ring.position.set(i===1?7:-7,i===2?-4:4,-2);
      ring.scale.setScalar(i===1?1.25:.9);
      scene.add(ring);
      halos.push(ring);
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    const pointer = {x:0,y:0};
    const target = {x:0,y:0};
    const onPointer = event => {
      target.x = (event.clientX / width - .5) * 1.2;
      target.y = -(event.clientY / height - .5) * .7;
    };
    window.addEventListener("pointermove",onPointer,{passive:true});

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,width<700?1.15:1.5));
      renderer.setSize(width,height,false);
    };
    const onOrientation = () => setTimeout(resize, 120);
    resize();
    window.addEventListener("resize",resize,{passive:true});
    window.addEventListener("orientationchange",onOrientation,{passive:true});

    const moods = [
      {drift:1,halo:.10,parallax:1},
      {drift:.5,halo:.06,parallax:.5},
      {drift:1.3,halo:.13,parallax:.9},
      {drift:.75,halo:.11,parallax:.7},
      {drift:1.1,halo:.12,parallax:1.2},
      {drift:.45,halo:.09,parallax:.5}
    ];
    let sceneIndex = currentPage;
    let musicPlaying = false;
    let targetMood = moods[sceneIndex];
    let drift = 1;
    let haloAlpha = .10;
    let parallax = 1;
    const onScene = event => {
      sceneIndex = event.detail;
      targetMood = moods[sceneIndex] || moods[0];
    };
    const onMusic = event => { musicPlaying = event.detail; };
    document.addEventListener("forami:scene",onScene);
    document.addEventListener("forami:music",onMusic);
    document.dispatchEvent(new CustomEvent("forami:scene",{detail:sceneIndex}));

    let frame = 0;
    let previous = 0;
    let elapsed = 0;
    let visible = !document.hidden;

    const draw = time => {
      if (!visible) return;
      const delta = Math.min((time-previous)/1000||0,.04);
      previous = time;
      elapsed += delta;
      const ease = Math.min(1,delta*2);
      drift += (targetMood.drift * (musicPlaying && sceneIndex === 3 ? 1.45 : 1) - drift) * ease;
      haloAlpha += (targetMood.halo - haloAlpha) * ease;
      parallax += (targetMood.parallax - parallax) * ease;
      objects.forEach((item,index) => {
        item.mesh.position.y += item.speed * delta * drift;
        if (item.mesh.position.y > 7.5) {
          item.mesh.position.y = -7.5;
          item.mesh.position.x = (Math.random()-.5)*18;
          item.baseX = item.mesh.position.x;
        }
        item.mesh.position.x = item.baseX + Math.sin(elapsed*.5*drift+item.phase)*item.sway;
        item.mesh.rotation.z += item.spin*delta*drift;
        item.mesh.rotation.x = Math.sin(elapsed*.25+index)*.08;
      });
      halos.forEach((ring,index) => {
        ring.rotation.z += delta*(index%2?-.08:.06)*drift;
        ring.material.opacity = haloAlpha;
      });
      pointer.x += (target.x-pointer.x)*.025;
      pointer.y += (target.y-pointer.y)*.025;
      camera.position.x = pointer.x*parallax;
      camera.position.y = pointer.y*parallax;
      camera.lookAt(0,0,0);
      renderer.render(scene,camera);
      frame = requestAnimationFrame(draw);
    };

    const visibility = () => {
      visible = !document.hidden;
      cancelAnimationFrame(frame);
      if (visible) { previous = performance.now(); frame = requestAnimationFrame(draw); }
    };
    document.addEventListener("visibilitychange",visibility);
    frame = requestAnimationFrame(draw);

    window.addEventListener("pagehide",() => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove",onPointer);
      window.removeEventListener("resize",resize);
      window.removeEventListener("orientationchange",onOrientation);
      document.removeEventListener("visibilitychange",visibility);
      document.removeEventListener("forami:scene",onScene);
      document.removeEventListener("forami:music",onMusic);
      const geometries = new Set();
      const materials = new Set();
      scene.traverse(obj => {
        if (obj.isMesh) {
          geometries.add(obj.geometry);
          materials.add(obj.material);
        }
      });
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      renderer.dispose();
    },{once:true});
  }).catch(() => {});
}
