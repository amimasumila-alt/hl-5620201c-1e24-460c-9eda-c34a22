import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ScreenQuad } from "@react-three/drei";
import { useRef, useMemo } from "react";
import * as THREE from "three";

const frag = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec2  uMouse;
uniform float uScroll;
uniform float uPulse;
uniform vec2  uRes;

// ---------- value noise / fbm ----------
float hash(vec3 p){
  p = fract(p*0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
}
float noise(vec3 x){
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x),
                 mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),
                 mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){
  float a=0.5,s=0.0;
  for(int i=0;i<5;i++){ s+=a*noise(p); p*=2.02; a*=0.5; }
  return s;
}

mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }

// ---------- distance field: a breathing biomechanical organ ----------
float map(vec3 p){
  // slow writhing
  p.xz *= rot(uTime*0.15 + uMouse.x*0.6);
  p.xy *= rot(uMouse.y*0.4);
  float beat = 1.0 + 0.06*sin(uTime*2.2) + uPulse*0.25;
  float core = length(p) - (1.05*beat);
  // fleshy displacement
  float n = fbm(p*1.6 + vec3(0.0, uTime*0.25, 0.0));
  float veins = fbm(p*4.5 - uTime*0.4);
  core += n*0.55;
  core -= smoothstep(0.4,0.9,veins)*0.12;
  // claustrophobic shell that closes in on scroll
  float shell = (2.6 - uScroll*1.4) - length(p) - fbm(p*2.2+uTime*0.1)*0.4;
  return min(core, max(core, -shell));
}

vec3 calcNormal(vec3 p){
  vec2 e = vec2(0.0015,0.0);
  return normalize(vec3(
    map(p+e.xyy)-map(p-e.xyy),
    map(p+e.yxy)-map(p-e.yxy),
    map(p+e.yyx)-map(p-e.yyx)));
}

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5*uRes)/uRes.y;

  vec3 ro = vec3(0.0,0.0,3.4);
  vec3 rd = normalize(vec3(uv, -1.4));

  float t = 0.0;
  float glow = 0.0;
  bool hit=false;
  for(int i=0;i<70;i++){
    vec3 p = ro + rd*t;
    float d = map(p);
    glow += 0.012/(abs(d)+0.06);
    if(d<0.002){ hit=true; break; }
    t += d*0.55;
    if(t>9.0) break;
  }

  vec3 col = vec3(0.0);
  vec3 void_ = vec3(0.02,0.015,0.025);

  if(hit){
    vec3 p = ro+rd*t;
    vec3 n = calcNormal(p);
    vec3 ld = normalize(vec3(sin(uTime*0.5),0.5,0.8));
    float diff = max(dot(n,ld),0.0);
    float fres = pow(1.0-max(dot(n,-rd),0.0), 3.0);
    float grime = fbm(p*5.0+uTime*0.2);

    vec3 bruise = vec3(0.16,0.05,0.22);
    vec3 flesh  = vec3(0.42,0.12,0.30);
    vec3 acid   = vec3(0.78,1.0,0.0);
    vec3 blood  = vec3(0.55,0.04,0.04);

    col = mix(bruise, flesh, diff);
    col = mix(col, blood, smoothstep(0.5,0.9,grime)*0.6);
    col += acid * fres * (0.6+0.4*sin(uTime*3.0));
    col += acid * smoothstep(0.85,1.0,grime) * 0.15;
    col *= 0.5 + 0.5*diff;
  }

  // atmospheric glow even when no hit
  col += vec3(0.45,0.55,0.0)*glow*0.06;
  col += vec3(0.2,0.02,0.05)*glow*0.04;
  col = mix(void_, col, clamp(col.r+col.g+col.b,0.0,1.0)*0.9+0.1);

  // vignette
  float v = 1.0 - dot(uv,uv)*0.55;
  col *= v;

  // subtle scroll-driven chroma sickness
  col.r += uScroll*0.04*sin(uv.y*40.0+uTime);

  gl_FragColor = vec4(col,1.0);
}
`;

const vert = /* glsl */ `
void main(){ gl_Position = vec4(position.xy,0.0,1.0); }
`;

function Scene({ scrollRef, pulseRef }: { scrollRef: React.MutableRefObject<number>; pulseRef: React.MutableRefObject<number> }) {
  const mat = useRef<THREE.ShaderMaterial>(null!);
  const { size, viewport } = useThree();
  const mouse = useRef(new THREE.Vector2(0, 0));
  const target = useRef(new THREE.Vector2(0, 0));

  useMemo(() => {
    const h = (e: PointerEvent) => {
      target.current.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
    };
    window.addEventListener("pointermove", h);
    return () => window.removeEventListener("pointermove", h);
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uScroll: { value: 0 },
      uPulse: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
    }),
    []
  );

  useFrame((_, dt) => {
    mouse.current.lerp(target.current, 0.04);
    uniforms.uTime.value += dt;
    uniforms.uMouse.value.copy(mouse.current);
    uniforms.uScroll.value += (scrollRef.current - uniforms.uScroll.value) * 0.06;
    uniforms.uPulse.value += (pulseRef.current - uniforms.uPulse.value) * 0.15;
    pulseRef.current *= 0.9;
    uniforms.uRes.value.set(size.width * viewport.dpr, size.height * viewport.dpr);
  });

  return (
    <ScreenQuad>
      <shaderMaterial ref={mat} fragmentShader={frag} vertexShader={vert} uniforms={uniforms} />
    </ScreenQuad>
  );
}

export default function FleshEngine({
  scrollRef,
  pulseRef,
}: {
  scrollRef: React.MutableRefObject<number>;
  pulseRef: React.MutableRefObject<number>;
}) {
  return (
    <Canvas
      gl={{ antialias: false, powerPreference: "high-performance" }}
      dpr={[1, 1.5]}
      style={{ position: "fixed", inset: 0, zIndex: 0 }}
    >
      <Scene scrollRef={scrollRef} pulseRef={pulseRef} />
    </Canvas>
  );
}
