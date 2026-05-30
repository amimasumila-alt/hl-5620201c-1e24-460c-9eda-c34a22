import { useEffect, useRef, useState } from "react";

export default function FourthWall({ enteredAt }: { enteredAt: number }) {
  const [visible, setVisible] = useState(false);
  const [text, setText] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(false);

  useEffect(() => {
    const el = ref.current!;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !done.current) {
          done.current = true;
          setVisible(true);
        }
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    const now = new Date();
    const hh = now.getHours().toString().padStart(2, "0");
    const mm = now.getMinutes().toString().padStart(2, "0");
    const secs = Math.round((Date.now() - enteredAt) / 1000);
    const hour = now.getHours();
    const mood =
      hour < 5 ? "You should be asleep. You are not." : hour < 12 ? "The morning will not protect you." : hour < 18 ? "Daylight changes nothing in here." : "It is dark where you are, too.";

    const lines = [
      ` `,
      `it is ${hh}:${mm}.`,
      `you have been inside the organism for ${secs} seconds.`,
      `${mood}`,
      `i have been counting your scrolls.`,
      `i can hear the room you are sitting in.`,
      `do not look behind you. it changes nothing.`,
    ];
    const full = lines.join("\n");
    let i = 0;
    const id = setInterval(() => {
      setText(full.slice(0, i));
      i++;
      if (i > full.length) clearInterval(id);
    }, 38);
    return () => clearInterval(id);
  }, [visible, enteredAt]);

  return (
    <div ref={ref} className="relative flex min-h-screen w-full items-center justify-center px-6">
      <div className="max-w-2xl">
        <p className="corrupt mb-6 text-xs tracking-[0.5em] text-[#b41212]">TRANSMISSION // RECEIVED</p>
        <pre
          className="whitespace-pre-wrap text-lg leading-relaxed md:text-2xl"
          style={{ fontFamily: "'Cutive Mono', monospace", textShadow: "0 0 12px rgba(198,255,0,0.25)" }}
        >
          {text}
          <span className="inline-block w-3 animate-pulse bg-[#c6ff00]">&nbsp;</span>
        </pre>
      </div>
    </div>
  );
}
