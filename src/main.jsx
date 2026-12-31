import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowDown, ArrowLeft, ArrowRight, Disc3, Headphones, Heart, Music2, Pause, Play, Sparkles, Stars, Volume2, VolumeX } from "lucide-react";
import "./styles.css";
import ThreeBackdrop from "./ThreeBackdrop.jsx";

const scenes = ["intro", "letter", "wishes", "music", "question", "ending"];

function App() {
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [choice, setChoice] = useState("");
  const [noMoves, setNoMoves] = useState(0);
  const [noPosition, setNoPosition] = useState(null);
  const [musicReady, setMusicReady] = useState(false);
  const audioRef = useRef(null);
  const noRef = useRef(null);
  const yesRef = useRef(null);
  const buttonStageRef = useRef(null);
  const lastDodgeAtRef = useRef(0);
  const touchDodgesRef = useRef(0);

  useEffect(() => {
    document.title = "A Little Something for Amirdha";
  }, []);

  const go = (next) => {
    setScene(Math.max(0, Math.min(scenes.length - 1, next)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleMusic = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      if (playing) {
        audio.pause();
        setPlaying(false);
      } else {
        await audio.play();
        setPlaying(true);
        setMusicReady(true);
      }
    } catch {
      setMusicReady(false);
    }
  };

  const dodgeNo = (clientX, clientY, force = false) => {
    const stage = buttonStageRef.current;
    const button = noRef.current;
    if (!stage || !button) return false;

    const now = performance.now();
    if (!force && now - lastDodgeAtRef.current < 90) return false;

    const stageRect = stage.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    const pointerX = clientX - stageRect.left;
    const pointerY = clientY - stageRect.top;
    const currentX = buttonRect.left - stageRect.left + buttonRect.width / 2;
    const currentY = buttonRect.top - stageRect.top + buttonRect.height / 2;
    const distanceToPointer = Math.hypot(pointerX - currentX, pointerY - currentY);

    if (!force && distanceToPointer > 172) return false;

    const halfW = buttonRect.width / 2;
    const halfH = buttonRect.height / 2;
    const pad = 10;
    const minX = halfW + pad;
    const maxX = stageRect.width - halfW - pad;
    const minY = halfH + pad;
    const maxY = stageRect.height - halfH - pad;
    if (maxX <= minX || maxY <= minY) return false;

    const yesRect = yesRef.current?.getBoundingClientRect();
    const yes = yesRect ? {
      x: yesRect.left - stageRect.left + yesRect.width / 2,
      y: yesRect.top - stageRect.top + yesRect.height / 2,
      halfW: yesRect.width / 2,
      halfH: yesRect.height / 2
    } : null;

    const candidates = [];
    const xSteps = [0.08, 0.26, 0.5, 0.74, 0.92];
    const ySteps = [0.18, 0.82];

    for (const xStep of xSteps) {
      for (const yStep of ySteps) {
        candidates.push({
          x: minX + (maxX - minX) * xStep,
          y: minY + (maxY - minY) * yStep
        });
      }
    }

    for (let index = 0; index < 36; index += 1) {
      candidates.push({
        x: minX + Math.random() * (maxX - minX),
        y: minY + Math.random() * (maxY - minY)
      });
    }

    const available = candidates.filter((candidate) => {
      const overlapsYes = yes &&
        Math.abs(candidate.x - yes.x) < halfW + yes.halfW + 18 &&
        Math.abs(candidate.y - yes.y) < halfH + yes.halfH + 14;
      const movedEnough = Math.hypot(candidate.x - currentX, candidate.y - currentY) > 92;
      return !overlapsYes && movedEnough;
    });

    const pool = available.length ? available : candidates;
    let destination = pool[0];
    let bestScore = -Infinity;

    for (const candidate of pool) {
      const fromPointer = Math.hypot(candidate.x - pointerX, candidate.y - pointerY);
      const fromCurrent = Math.hypot(candidate.x - currentX, candidate.y - currentY);
      const score = fromPointer * 1.25 + fromCurrent * 0.45 + Math.random() * 24;
      if (score > bestScore) {
        bestScore = score;
        destination = candidate;
      }
    }

    lastDodgeAtRef.current = now;
    setNoPosition({
      x: (destination.x / stageRect.width) * 100,
      y: (destination.y / stageRect.height) * 100
    });
    setNoMoves((count) => count + 1);
    return true;
  };

  const handleQuestionPointerMove = (event) => {
    if (event.pointerType !== "mouse") return;
    dodgeNo(event.clientX, event.clientY);
  };

  const handleNoPointerEnter = (event) => {
    if (event.pointerType === "mouse") {
      dodgeNo(event.clientX, event.clientY, true);
    }
  };

  const handleNoPointerDown = (event) => {
    if (event.pointerType !== "touch" && event.pointerType !== "pen") return;

    if (touchDodgesRef.current < 3) {
      event.preventDefault();
      touchDodgesRef.current += 1;
      dodgeNo(event.clientX, event.clientY, true);
    }
  };

  const handleNoClick = (event) => {
    // Ignore the synthetic mouse click that can follow a pointer-triggered escape.
    // Keyboard activation (detail === 0) remains available.
    if (event.detail !== 0 && performance.now() - lastDodgeAtRef.current < 650) {
      event.preventDefault();
      return;
    }
    chooseNo();
  };

  const chooseYes = () => {
    setChoice("yes");
    go(5);
  };

  const chooseNo = () => {
    setChoice("no");
    go(5);
  };

  const nextButton = (label = "Continue") => (
    <button className="primary-btn" onClick={() => go(scene + 1)}>{label}<ArrowRight size={16} /></button>
  );

  return (
    <main className="site-shell">
      <ThreeBackdrop scene={scene} />
      <audio ref={audioRef} src="/music/your-song.mp3" loop preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <div className="paper-grain" />
      <header className="topbar">
        <span className="brand-mark">a small note <span>✳</span></span>
        <span className="date-mark">31 · 12 · 26</span>
      </header>

      <div className="progress" aria-label={`Scene ${scene + 1} of 6`}>
        {scenes.map((s, i) => <span key={s} className={i <= scene ? "progress-dot active" : "progress-dot"} />)}
      </div>

      {scene === 0 && <section className="scene intro-scene">
        <div className="intro-copy">
          <p className="eyebrow">A LITTLE NEW YEAR SURPRISE</p>
          <h1>For <em>Amirdha.</em></h1>
          <p className="lede">A tiny pause before the calendar turns.<br />Something I wanted you to have.</p>
          <button className="open-envelope" onClick={() => go(1)} aria-label="Open the letter">
            <span className="envelope-shadow" />
            <span className="envelope"><span className="envelope-flap" /><span className="seal">a</span></span>
            <span className="open-label">Open the little note <ArrowRight size={15} /></span>
          </button>
        </div>
        <div className="intro-art" aria-hidden="true">
          <div className="tape tape-one" /><div className="tape tape-two" />
          <div className="scribble-heart">♡</div>
          <div className="sticker-cat">૮ ˶ᵔ ᵕ ᵔ˶ ა</div>
          <div className="tiny-caption">a page for the new year</div>
          <div className="star-doodle">✳</div>
        </div>
      </section>}

      {scene === 1 && <section className="scene letter-scene">
        <div className="scene-kicker">01 / A NOTE TO YOU</div>
        <article className="letter-card">
          <div className="letter-top"><span>31 December, 2026</span><span>✳</span></div>
          <h2>Dear Amirdha,</h2>
          <p>Well, the year is almost at its last page. Before it slips away, I wanted to leave you a little note rather than another copy-paste New Year greeting.</p>
          <p>I'm glad our paths crossed this year. Some conversations have a way of making an ordinary day feel a bit less ordinary, and I have enjoyed the little moments we've shared.</p>
          <p className="signature">— Yesu <span>♡</span></p>
        </article>
        <div className="scene-footer">{nextButton("There's more")}</div>
      </section>}

      {scene === 2 && <section className="scene wishes-scene">
        <div className="scene-kicker">02 / WISHING YOU WELL</div>
        <div className="wish-layout">
          <div className="wish-art">
            <div className="sun-shape" />
            <div className="flower flower-one">✿</div><div className="flower flower-two">✽</div>
            <div className="little-note">keep<br />your<br />sparkle</div>
            <div className="wish-stamp">2027<br /><small>new beginnings</small></div>
          </div>
          <div className="wish-copy">
            <p className="eyebrow">A FEW THINGS FOR YOUR YEAR</p>
            <h2>May the next chapter be <em>kind.</em></h2>
            <p>I hope 2027 brings you the kind of happiness that shows up in unexpected places, the courage to handle the difficult days, and opportunities that make you proud of yourself.</p>
            <p>May you get closer to the things you've been quietly working towards, meet people who bring out the best in you, and collect small moments worth keeping.</p>
            <p>And most importantly, I hope you keep being your wonderfully individual self.</p>
          </div>
        </div>
        <div className="scene-footer">{nextButton("One little interlude")}</div>
      </section>}

      {scene === 3 && <section className="scene music-scene">
        <div className="scene-kicker">03 / A SONG FOR THE MOMENT</div>
        <div className="music-card">
          <div className="record-wrap">
            <div className={playing ? "record spinning" : "record"}><div className="record-label"><span>for ami</span><Music2 size={20} /></div></div>
            <div className="record-spark">✳</div>
          </div>
          <div className="music-copy">
            <p className="eyebrow">A SMALL SOUNDTRACK</p>
            <h2>Some moments need a <em>soundtrack.</em></h2>
            <p>I thought I'd leave a song here too. No big explanation. Just press play, take a tiny pause, and enjoy the moment.</p>
            <button className="play-button" onClick={toggleMusic}>{playing ? <Pause size={17} /> : <Play size={17} fill="currentColor" />} {playing ? "Pause the song" : "Play the song"} <span className="play-hint">♫</span></button>
            <p className="music-footnote">{musicReady ? "Let it play while you read, if you like." : "Add your chosen audio file at public/music/your-song.mp3."}</p>
          </div>
        </div>
        <div className="scene-footer">{nextButton("Back to the story")}</div>
      </section>}

      {scene === 4 && <section className="scene question-scene">
        <div className="scene-kicker">04 / BEFORE YOU GO</div>
        <div className="question-card" ref={questionRef}>
          <div className="question-decoration">♡</div>
          <p className="eyebrow">ONE LITTLE QUESTION</p>
          <h2>Shall we make a few more memories in 2027?</h2>
          <p className="question-sub">More random conversations, small laughs, and stories to swap?</p>
          <div
            className="button-stage"
            ref={buttonStageRef}
            onPointerMove={handleQuestionPointerMove}
          >
            <button ref={yesRef} className="yes-btn" onClick={chooseYes}>Yes, let's ✳</button>
            <button
              ref={noRef}
              className="no-btn"
              onPointerEnter={handleNoPointerEnter}
              onPointerDown={handleNoPointerDown}
              onClick={handleNoClick}
              style={noPosition ? { left: `${noPosition.x}%`, top: `${noPosition.y}%` } : undefined}
            >Not sure</button>
          </div>
          <span className="question-foot">No pressure, promise.</span>
        </div>
      </section>}

      {scene === 5 && <section className="scene ending-scene">
        <div className="scene-kicker">05 / THE LAST PAGE</div>
        <div className="ending-sparkles"><span>✳</span><span>✧</span><span>✳</span></div>
        <article className="ending-card">
          <p className="eyebrow">{choice === "yes" ? "THAT MAKES ME SMILE" : "A LITTLE WISH, EITHER WAY"}</p>
          <h2>{choice === "yes" ? "Here's to a few more chapters." : "Here's to a lovely new chapter."}</h2>
          <p>{choice === "yes" ? "I'd like that. Here's to more random conversations, unexpected laughs, and getting to know each other a little better along the way." : "Whatever 2027 brings, I hope it gives you plenty of reasons to smile, explore, and feel proud of how far you've come."}</p>
          <p>Have a beautiful year ahead, Amirdha. Keep your spark.</p>
          <div className="ending-sign">With a little warmth, <br /><em>Yesu</em> <span>♡</span></div>
        </article>
        <button className="restart-btn" onClick={() => { setChoice(""); setNoMoves(0); setNoPosition(null); touchDodgesRef.current = 0; lastDodgeAtRef.current = 0; go(0); }}><ArrowLeft size={15} /> Read it again</button>
      </section>}

      <footer className="site-footer">
        <span>made with a little thought <Heart size={11} fill="currentColor" /></span>
        <span>{String(scene + 1).padStart(2, "0")} / 06</span>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
