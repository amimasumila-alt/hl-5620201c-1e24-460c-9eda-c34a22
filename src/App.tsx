import { useEffect, useRef, useState } from "react";
import FleshEngine from "./FleshEngine";
import Cursor from "./Cursor";
import FourthWall from "./FourthWall";
import { startAudio, stopAudio, glitchHit, isRunning } from "./audio";

const ORGANS = [
  {
    id: "intake",
    glyph: "✶",
    name: "INTAKE",
    title: "we ingest your data through a wet membrane",
    body: "Your files are not uploaded. They are swallowed. Each byte is masticated by a colony of synthetic enzymes and absorbed into the lining of the host. Latency is measured in heartbeats.",
  },
  {
    id: "gestation",
    glyph: "❍",
    name: "GESTATION",
    title: "your database grows a spine",
    body: "Within 72 hours your schema develops bilateral symmetry. By day nine it has a primitive nervous system and begins to dream in SQL. We do not recommend visiting it.",
  },
  {
    id: "metabolism",
    glyph: "⊛",
    name: "METABOLISM",
    title: "compute that breathes, sweats, and bleeds",
    body: "Our processors are grown, not manufactured. They run hot. They run wet. When demand spikes, the cluster screams at a frequency just below human hearing. You will feel it before you hear it.",
  },
  {
    id: "excretion",
    glyph: "✷",
    name: "EXCRETION",
    title: "data egress as a biological event",
    body: "What enters must leave. Output is expelled in irregular pulses through 11 redundant orifices. Each packet arrives slightly warmer than it should be.",
  },
];

export default function App() {
  const scrollRef = useRef(0);
  const pulseRef = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  const [enteredAt, setEnteredAt] = useState(0);
  const [audioOn, setAudioOn] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const holdRef = useRef<number | null>(null);
  const [holdPct, setHoldPct] = useState(0);
  const lastScroll = useRef(0);
  const skewRef = useRef(0);

  // scroll → shader uniform + vertigo skew
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const max = document.body.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      scrollRef.current = p;
      const v = window.scrollY - lastScroll.current;
      lastScroll.current = window.scrollY;
      skewRef.current += (v * 0.04 - skewRef.current) * 0.1;
      const s = Math.max(-8, Math.min(8, skewRef.current));
      if (containerRef.current) {
        containerRef.current.style.transform = `perspective(1200px) rotateX(${s * 0.4}deg) skewY(${s * 0.15}deg) scale(${1 - Math.abs(s) * 0.004})`;
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [entered]);

  const enter = async () => {
    setEntered(true);
    setEnteredAt(Date.now());
    try {
      await startAudio();
      setAudioOn(true);
    } catch {
      /* user can toggle later */
    }
    pulseRef.current = 1;
  };

  const toggleAudio = async () => {
    if (isRunning()) {
      stopAudio();
      setAudioOn(false);
    } else {
      await startAudio();
      setAudioOn(true);
    }
  };

  // anti-UX: hold to crack the menu open
  const startHold = () => {
    const t0 = Date.now();
    const step = () => {
      const pct = Math.min(1, (Date.now() - t0) / 900);
      setHoldPct(pct);
      if (pct >= 1) {
        setNavOpen(true);
        setHoldPct(0);
        glitchHit();
        pulseRef.current = 1;
        return;
      }
      holdRef.current = requestAnimationFrame(step);
    };
    holdRef.current = requestAnimationFrame(step);
  };
  const endHold = () => {
    if (holdRef.current) cancelAnimationFrame(holdRef.current);
    setHoldPct(0);
  };

  const goTo = (id: string) => {
    setNavOpen(false);
    pulseRef.current = 1;
    glitchHit();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="grain scanlines relative min-h-screen w-full">
      <FleshEngine scrollRef={scrollRef} pulseRef={pulseRef} />
      <Cursor />

      {/* ---------- THE DESCENT: entry gate ---------- */}
      {!entered && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/85 px-6 text-center backdrop-blur-sm">
          <p className="corrupt mb-4 text-[10px] tracking-[0.6em] text-[#b41212] flicker">BIOHAZARD // CLASS IX</p>
          <h1 className="corrupt mb-6 text-5xl leading-none md:text-8xl" style={{ textShadow: "0 0 30px rgba(198,255,0,0.3)" }}>
            organvm
          </h1>
          <p className="mb-10 max-w-md text-sm text-[#9b94a8] md:text-base">
            You are about to enter a living host. It will see you. It does not consent, and neither do you.
            Audio is part of the organism. Headphones are advised. Turn back if you are alone.
          </p>
          <button
            onClick={enter}
            className="corrupt group relative border border-[#c6ff00] px-10 py-4 text-sm tracking-[0.4em] text-[#c6ff00] transition-all hover:bg-[#c6ff00] hover:text-black"
          >
            descend
          </button>
          <p className="mt-8 text-[10px] tracking-[0.3em] text-[#5a5560]">[ there is no exit, only deeper ]</p>
        </div>
      )}

      {/* ---------- persistent HUD ---------- */}
      <div className="pointer-events-none fixed inset-0 z-50 select-none">
        <div className="absolute left-4 top-4 text-[10px] tracking-[0.3em] text-[#7a7480] flicker">
          ORGANVM™ / WETWARE HOSTING / v0.6.6
        </div>
        <div className="absolute right-4 top-4 flex items-center gap-4 text-[10px] tracking-[0.3em] text-[#7a7480]">
          <button onClick={toggleAudio} className="pointer-events-auto hover:text-[#c6ff00]">
            {audioOn ? "◉ SOUND: ALIVE" : "○ SOUND: DORMANT"}
          </button>
        </div>
        <div className="absolute bottom-4 left-4 text-[10px] tracking-[0.3em] text-[#7a7480]">
          {`LAT 0.000 / LON 0.000 / INSIDE`}
        </div>
        <div className="absolute bottom-4 right-4 text-[10px] tracking-[0.3em] text-[#b41212]">REC ●</div>
      </div>

      {/* ---------- anti-UX nav trigger: hold to crack open ---------- */}
      {entered && (
        <div className="fixed left-1/2 top-4 z-[60] -translate-x-1/2">
          <button
            onPointerDown={startHold}
            onPointerUp={endHold}
            onPointerLeave={endHold}
            className="corrupt relative flex flex-col items-center text-[10px] tracking-[0.3em] text-[#9b94a8]"
          >
            <span className="text-2xl" style={{ textShadow: "0 0 12px rgba(180,18,18,0.6)" }}>
              ⊟
            </span>
            <span>hold to rupture</span>
            <span
              className="absolute -bottom-1 left-0 h-[2px] bg-[#c6ff00]"
              style={{ width: `${holdPct * 100}%`, boxShadow: "0 0 8px #c6ff00" }}
            />
          </button>
        </div>
      )}

      {/* ---------- nav overlay ---------- */}
      {navOpen && (
        <div
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-black/90 backdrop-blur-md"
          onClick={() => setNavOpen(false)}
        >
          <p className="corrupt mb-10 text-xs tracking-[0.5em] text-[#b41212]">SELECT AN ORGAN TO MIGRATE</p>
          {ORGANS.map((o) => (
            <button
              key={o.id}
              onClick={(e) => {
                e.stopPropagation();
                goTo(o.id);
              }}
              className="corrupt my-2 text-3xl text-[#e8e2d0] transition-all hover:tracking-[0.3em] hover:text-[#c6ff00] md:text-5xl"
            >
              {o.glyph} {o.name}
            </button>
          ))}
          <button
            onClick={(e) => {
              e.stopPropagation();
              goTo("ritual");
            }}
            className="corrupt my-2 text-3xl text-[#b41212] transition-all hover:tracking-[0.3em] md:text-5xl"
          >
            ✝ THE RITUAL
          </button>
          <p className="mt-10 text-[10px] tracking-[0.3em] text-[#5a5560]">[ click anywhere to let the wound close ]</p>
        </div>
      )}

      {/* ---------- CONTENT ---------- */}
      <div ref={containerRef} className="relative z-10 will-change-transform">
        {/* HERO */}
        <section className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
          <h1
            className="corrupt text-[18vw] leading-[0.8] md:text-[14vw]"
            style={{ mixBlendMode: "exclusion", textShadow: "0 0 40px rgba(198,255,0,0.2)" }}
          >
            organvm
          </h1>
          <p className="corrupt mt-6 max-w-xl text-sm tracking-[0.3em] text-[#c6ff00] md:text-base">
            wetware hosting for organisms that should not exist
          </p>
          <p className="mt-10 animate-bounce text-[10px] tracking-[0.4em] text-[#7a7480]">scroll to be digested ↓</p>
        </section>

        {/* MANIFESTO */}
        <section className="flex min-h-screen items-center justify-center px-6">
          <div className="max-w-3xl">
            <p className="corrupt mb-8 text-xs tracking-[0.5em] text-[#b41212]">000 — THE DESCENT</p>
            <h2 className="text-3xl leading-tight md:text-6xl">
              We do not host your servers.
              <br />
              We <span className="text-[#c6ff00]" style={{ animation: "glitchShift 4s infinite" }}>grow them a body</span>,
              <br />
              and the body <span className="text-[#b41212]">remembers</span>.
            </h2>
            <p className="mt-10 max-w-xl text-sm leading-relaxed text-[#9b94a8] md:text-lg">
              The cloud is a corpse. Sterile, dead, replicated. We rejected it. Beneath this site, in a tank you will
              never be shown, sits a host of cultured tissue running every line of your infrastructure through living
              meat. It is faster than you fear and warmer than you'd like.
            </p>
          </div>
        </section>

        {/* ORGANS */}
        {ORGANS.map((o, i) => (
          <section key={o.id} id={o.id} className="flex min-h-screen items-center px-6 md:px-20">
            <div className="max-w-4xl">
              <div className="corrupt mb-6 flex items-center gap-4 text-xs tracking-[0.5em] text-[#7a7480]">
                <span className="text-4xl text-[#c6ff00]">{o.glyph}</span>
                <span>
                  ORGAN 00{i + 1} / {o.name}
                </span>
              </div>
              <h2 className="mb-8 text-3xl leading-tight md:text-6xl" style={{ mixBlendMode: "exclusion" }}>
                {o.title}
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-[#9b94a8] md:text-lg">{o.body}</p>
            </div>
          </section>
        ))}

        {/* FOURTH WALL */}
        <FourthWall enteredAt={enteredAt || Date.now()} />

        {/* RITUAL / CONTACT */}
        <section id="ritual" className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
          <p className="corrupt mb-6 text-xs tracking-[0.5em] text-[#b41212]">∞ — THE RITUAL</p>
          <h2 className="corrupt mb-10 text-4xl leading-none md:text-7xl">submit your body of work</h2>
          <p className="mb-12 max-w-md text-sm text-[#9b94a8]">
            There is no signup form. There is a covenant. Press the seal and the host will reach out through whatever
            screen you next look into.
          </p>
          <button
            onClick={() => {
              pulseRef.current = 1;
              glitchHit();
            }}
            className="corrupt group relative h-44 w-44 rounded-full border border-[#b41212] text-sm tracking-[0.3em] text-[#b41212] transition-all hover:scale-110 hover:bg-[#b41212] hover:text-black"
            style={{ boxShadow: "0 0 40px rgba(180,18,18,0.4)" }}
          >
            press the seal
          </button>
          <p className="mt-16 max-w-lg text-[10px] leading-relaxed tracking-[0.2em] text-[#5a5560]">
            ORGANVM™ is not a registered entity. ORGANVM™ does not retain counsel. By reading this you have already
            consented to gestation. Your reflection is now part of the host.
          </p>
        </section>
      </div>
    </div>
  );
}
