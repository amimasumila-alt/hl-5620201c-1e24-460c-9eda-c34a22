import { useEffect, useRef } from "react";

export default function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const trail = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = trail.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    type Drop = { x: number; y: number; vy: number; r: number; a: number };
    const drops: Drop[] = [];

    const move = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (Math.random() > 0.55) {
        drops.push({ x: mx + (Math.random() - 0.5) * 8, y: my, vy: Math.random() * 0.6, r: 1 + Math.random() * 3, a: 0.8 });
      }
    };
    window.addEventListener("pointermove", move);

    const down = () => {
      for (let i = 0; i < 14; i++)
        drops.push({ x: mx, y: my, vy: -1 + Math.random() * 3, r: 1 + Math.random() * 4, a: 1 });
      if (dot.current) dot.current.style.transform = "translate(-50%,-50%) scale(2.4)";
    };
    const up = () => {
      if (dot.current) dot.current.style.transform = "translate(-50%,-50%) scale(1)";
    };
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);

    const tick = () => {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      if (ring.current) ring.current.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
      if (dot.current) dot.current.style.left = mx + "px", (dot.current.style.top = my + "px");

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.vy += 0.06;
        d.y += d.vy;
        d.a -= 0.012;
        if (d.a <= 0) {
          drops.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.fillStyle = `rgba(${130 + Math.random() * 40}, ${10}, ${10}, ${d.a})`;
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
    };
  }, []);

  return (
    <>
      <canvas ref={trail} style={{ position: "fixed", inset: 0, zIndex: 70, pointerEvents: "none", mixBlendMode: "screen" }} />
      <div
        ref={ring}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: 46,
          height: 46,
          borderRadius: "50%",
          border: "1px solid #c6ff00",
          zIndex: 80,
          pointerEvents: "none",
          mixBlendMode: "exclusion",
          boxShadow: "0 0 18px rgba(198,255,0,0.5)",
        }}
      />
      <div
        ref={dot}
        style={{
          position: "fixed",
          width: 6,
          height: 6,
          background: "#c6ff00",
          borderRadius: "50%",
          zIndex: 81,
          pointerEvents: "none",
          transform: "translate(-50%,-50%)",
          transition: "transform 0.15s",
        }}
      />
    </>
  );
}
