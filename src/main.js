import "./scenes.css";

const pages = [...document.querySelectorAll(".page")];
const dots = [...document.querySelectorAll(".progress i")];
const pageCount = document.getElementById("pageCount");
let currentPage = 0;
pages.forEach((page, i) => {
  page.hidden = i !== 0;
  page.setAttribute("aria-hidden", i === 0 ? "false" : "true");
});

function showPage(index) {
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

const openButton = document.getElementById("openLetter");
openButton.addEventListener("pointerenter", event => {
  if (event.pointerType === "mouse") openButton.classList.add("priming");
});
openButton.addEventListener("pointerleave", () => openButton.classList.remove("priming"));
openButton.addEventListener("pointerdown", () => openButton.classList.add("priming"));
function waitForEnvelope() {
  return new Promise(resolve => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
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
  await waitForEnvelope();
  if (currentPage === 0) showPage(1);
});
document.querySelectorAll("[data-next]").forEach(button => {
  button.addEventListener("click", () => showPage(currentPage + 1));
});

const audio = document.getElementById("song");
const record = document.getElementById("record");
const musicCard = document.querySelector(".music-card");
const musicToggle = document.getElementById("musicToggle");
const playIcon = document.getElementById("playIcon");
const playLabel = document.getElementById("playLabel");
const musicStatus = document.getElementById("musicStatus");

function setMusicState(playing) {
  record.classList.toggle("spinning", playing);
  musicCard.classList.toggle("playing", playing);
  playIcon.textContent = playing ? "❚❚" : "▶";
  playLabel.textContent = playing ? "Pause the song" : "Play the song";
  musicToggle.setAttribute("aria-pressed", playing ? "true" : "false");
  document.dispatchEvent(new CustomEvent("forami:music", {detail: playing}));
}

musicToggle.addEventListener("click", async () => {
  if (audio.paused) {
    try {
      await audio.play();
      setMusicState(true);
      musicStatus.textContent = "Let it play while you read, if you like.";
    } catch {
      setMusicState(false);
      musicStatus.textContent = "Add music/your-song.mp3 to the project to enable playback.";
    }
  } else {
    audio.pause();
    setMusicState(false);
  }
});

audio.addEventListener("ended", () => {
  setMusicState(false);
});
audio.addEventListener("error", () => {
  setMusicState(false);
});

const arena = document.getElementById("arena");
const noButton = document.getElementById("noButton");
const yesButton = document.getElementById("yesButton");
const questionFoot = document.getElementById("questionFoot");
const endingAck = document.getElementById("endingAck");
const maxEscapes = 8;
let escapeCount = 0;
let touchCount = 0;
let lastEscape = 0;
let noIsSettled = false;

function clampNoButton() {
  if (!noButton.style.left) return;
  const arenaRect = arena.getBoundingClientRect();
  const noRect = noButton.getBoundingClientRect();
  const halfW = noRect.width / 2;
  const halfH = noRect.height / 2;
  const minX = halfW + 8;
  const maxX = arenaRect.width - halfW - 8;
  const minY = halfH + 8;
  const maxY = arenaRect.height - halfH - 8;
  const currentX = noRect.left - arenaRect.left + halfW;
  const currentY = noRect.top - arenaRect.top + halfH;
  noButton.style.left = (Math.min(maxX, Math.max(minX, currentX)) / arenaRect.width * 100) + "%";
  noButton.style.top = (Math.min(maxY, Math.max(minY, currentY)) / arenaRect.height * 100) + "%";
}

function escapeNo(pointerX, pointerY, force = false) {
  if (noIsSettled) return;
  const now = performance.now();
  if (!force && now - lastEscape < 100) return;

  const arenaRect = arena.getBoundingClientRect();
  const noRect = noButton.getBoundingClientRect();
  const yesRect = yesButton.getBoundingClientRect();

  const pointer = {
    x: pointerX - arenaRect.left,
    y: pointerY - arenaRect.top
  };
  const current = {
    x: noRect.left - arenaRect.left + noRect.width / 2,
    y: noRect.top - arenaRect.top + noRect.height / 2
  };

  const triggerDistance = window.innerWidth < 700 ? 120 : 160;
  if (!force && Math.hypot(pointer.x - current.x, pointer.y - current.y) > triggerDistance) return;

  const halfW = noRect.width / 2;
  const halfH = noRect.height / 2;
  const padding = window.innerWidth < 420 ? 6 : 8;
  const bounds = {
    minX: halfW + padding,
    maxX: arenaRect.width - halfW - padding,
    minY: halfH + padding,
    maxY: arenaRect.height - halfH - padding
  };
  const yes = {
    x: yesRect.left - arenaRect.left + yesRect.width / 2,
    y: yesRect.top - arenaRect.top + yesRect.height / 2,
    halfW: yesRect.width / 2,
    halfH: yesRect.height / 2
  };

  const candidates = [];
  for (let i = 0; i < 90; i++) {
    candidates.push({
      x: bounds.minX + Math.random() * Math.max(1, bounds.maxX - bounds.minX),
      y: bounds.minY + Math.random() * Math.max(1, bounds.maxY - bounds.minY)
    });
  }

  const minTravel = window.innerWidth < 420 ? 72 : 100;
  const overlapWithYes = point => {
    const x = Math.max(0, halfW + yes.halfW + 6 - Math.abs(point.x - yes.x));
    const y = Math.max(0, halfH + yes.halfH + 6 - Math.abs(point.y - yes.y));
    return x * y;
  };
  const safe = candidates.filter(point =>
    overlapWithYes(point) === 0 && Math.hypot(point.x - current.x, point.y - current.y) > minTravel
  );
  const pool = safe.length ? safe : candidates;

  let destination = pool[0];
  let bestScore = -Infinity;
  pool.forEach(point => {
    const distanceFromPointer = Math.hypot(point.x - pointer.x, point.y - pointer.y);
    const distanceFromCurrent = Math.hypot(point.x - current.x, point.y - current.y);
    const score = distanceFromPointer * 1.6 + distanceFromCurrent * .55 - overlapWithYes(point) * 10 + Math.random() * 28;
    if (score > bestScore) {
      bestScore = score;
      destination = point;
    }
  });

  lastEscape = now;
  escapeCount++;
  noButton.style.left = (destination.x / arenaRect.width * 100) + "%";
  noButton.style.top = (destination.y / arenaRect.height * 100) + "%";
  noButton.classList.remove("dodge");
  void noButton.offsetWidth;
  noButton.classList.add("dodge");
  const questionCard = document.querySelector(".question-card");
  questionCard.classList.remove("react");
  void questionCard.offsetWidth;
  questionCard.classList.add("react");

  if (escapeCount >= maxEscapes) {
    noIsSettled = true;
    noButton.classList.add("settled");
    questionFoot.textContent = "Okay, you caught me. You can choose either one. ♡";
  }
}

arena.addEventListener("pointermove", event => {
  if (event.pointerType === "mouse") escapeNo(event.clientX, event.clientY);
});

noButton.addEventListener("pointerenter", event => {
  if (event.pointerType === "mouse") escapeNo(event.clientX, event.clientY, true);
});

noButton.addEventListener("pointerdown", event => {
  if (event.pointerType === "touch" || event.pointerType === "pen") {
    if (touchCount < 2 && !noIsSettled) {
      event.preventDefault();
      touchCount++;
      escapeNo(event.clientX, event.clientY, true);
      if (touchCount >= 2) {
        noIsSettled = true;
        noButton.classList.add("settled");
        questionFoot.textContent = "You caught it. You can choose either one. ♡";
      }
    }
  }
});

// Both answers lead to the same letter; only the tiny seal acknowledges the interaction.
function finishQuestion() {
  document.querySelector('[data-page="4"]').classList.add("chosen");
  endingAck.textContent = "♡";
  window.setTimeout(() => showPage(5), 180);
}

noButton.addEventListener("click", event => {
  if (event.detail !== 0 && performance.now() - lastEscape < 500 && !noIsSettled) {
    event.preventDefault();
    return;
  }
  finishQuestion();
});

yesButton.addEventListener("click", () => {
  finishQuestion();
});

window.addEventListener("resize", clampNoButton, {passive:true});
window.addEventListener("orientationchange", () => setTimeout(clampNoButton, 120), {passive:true});

document.getElementById("restart").addEventListener("click", () => {
  escapeCount = 0;
  touchCount = 0;
  lastEscape = 0;
  noIsSettled = false;
  noButton.style.left = "";
  noButton.style.top = "";
  noButton.classList.remove("settled", "dodge");
  document.querySelector('[data-page="4"]').classList.remove("chosen", "react");
  openButton.classList.remove("priming", "opened");
  endingAck.textContent = "";
  questionFoot.textContent = "No pressure, promise.";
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
