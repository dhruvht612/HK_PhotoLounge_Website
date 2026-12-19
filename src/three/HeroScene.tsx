import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildStage, type PrintSpec, type StageSpec } from "./layout";
import { coverTexture, loadPhotoTexture, placeholderTexture, sheenTexture } from "./textures";
import type { HeroLayout } from "../hooks/useMediaQuery";

/** Pointer position inside the hero, 0..1 from the top-left. */
export interface PointerState {
  x: number;
  y: number;
  active: boolean;
}

interface Props {
  layout: HeroLayout;
  pointer: MutableRefObject<PointerState>;
  reduced: boolean;
  paused: boolean;
  onReady?: () => void;
}

interface Shared {
  time: number;
  /** Smoothed pointer, in stage design pixels. */
  px: number;
  py: number;
  visW: number;
  visH: number;
}

const D2R = Math.PI / 180;
const PAPER = new THREE.Color("#f1eee6");
const SIDE = new THREE.Color("#cfc6b7");
const BACK = new THREE.Color("#d7d0c3");
const EDGE = new THREE.Color("#b69a72");
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function CameraRig({ stage, shared }: { stage: StageSpec; shared: MutableRefObject<Shared> }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    // "Contain": the whole design stage is always visible.
    const visH = Math.max(stage.sh / 100, stage.sw / 100 / aspect);
    cam.fov = stage.fov;
    cam.near = 0.1;
    cam.far = 200;
    cam.position.set(0, 0, visH / 2 / Math.tan((stage.fov * D2R) / 2));
    cam.updateProjectionMatrix();
    shared.current.visH = visH;
    shared.current.visW = visH * aspect;
  }, [camera, size, stage, shared]);
  return null;
}

function Print({
  spec,
  stage,
  shared,
  reduced,
}: {
  spec: PrintSpec;
  stage: StageSpec;
  shared: MutableRefObject<Shared>;
  reduced: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const spring = useRef({ v: 0, vel: 0 });
  const paper = useRef<THREE.MeshStandardMaterial>(null);
  const side = useRef<THREE.MeshStandardMaterial>(null);
  const back = useRef<THREE.MeshStandardMaterial>(null);
  const edge = useRef<THREE.MeshBasicMaterial>(null);
  const photoMat = useRef<THREE.MeshBasicMaterial>(null);
  const gl = useThree((s) => s.gl);
  const fadeDone = useRef(false);

  const [map, setMap] = useState<THREE.Texture>(() => placeholderTexture(spec.photo));
  const [aspect, setAspect] = useState(spec.photo.ratio);

  useEffect(() => {
    return loadPhotoTexture(spec.photo, gl.capabilities.getMaxAnisotropy(), (tex, a) => {
      const clamped = Math.min(1.8, Math.max(0.62, a));
      coverTexture(tex, a, clamped);
      setMap(tex);
      setAspect(clamped);
    });
  }, [spec.photo, gl]);

  const sheen = useMemo(() => sheenTexture(), []);
  const w = spec.w / 100;
  const h = spec.w / aspect / 100;
  const frame = spec.focal ? 0.085 : 0.068;
  const depth = spec.focal ? 0.1 : 0.082;

  useFrame((_, rawDt) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(rawDt, 1 / 30);
    const S = shared.current;
    const sp = spring.current;

    // Cursor lift: a slightly under-damped spring, so prints settle with a little overshoot.
    const dist = Math.hypot(spec.cx - S.px, spec.cy - S.py);
    const target = reduced ? 0 : Math.max(0, 1 - dist / stage.liftRadius);
    const falloff = target * target * (3 - 2 * target);
    const steps = dt > 1 / 50 ? 2 : 1;
    for (let i = 0; i < steps; i++) {
      const sdt = dt / steps;
      const a = 150 * (falloff - sp.v) - 16 * sp.vel;
      sp.vel += a * sdt;
      sp.v += sp.vel * sdt;
    }

    // Staggered entrance.
    const e = reduced ? 1 : clamp01((S.time - spec.delay) / 1.5);
    const eased = 1 - Math.pow(1 - e, 3);

    // Idle float.
    const float = reduced ? 0 : 0.085 * (0.5 - 0.5 * Math.cos((Math.PI * (S.time + spec.floatPhase)) / spec.floatDur));
    const hoverScale = 1 + sp.v * 0.018;

    g.position.set(
      (spec.cx - stage.sw / 2) / 100,
      (stage.sh / 2 - spec.cy) / 100 + (stage.liftY / 100) * sp.v + float - (1 - eased) * 0.9,
      spec.z / 100 + (stage.liftZ / 100) * sp.v,
    );
    const s = (0.001 + 0.999 * eased) * hoverScale;
    g.scale.setScalar(s);
    g.visible = e > 0;

    // Subtle local reaction to the pointer.
    const dx = (spec.cx - S.px) / Math.max(stage.sw, 1);
    const dy = (spec.cy - S.py) / Math.max(stage.sh, 1);
    g.rotation.y = (-spec.ry * D2R) + dx * 0.06 * sp.v;
    g.rotation.x = (spec.rx * D2R) - dy * 0.05 * sp.v;

    if (!fadeDone.current) {
      paper.current?.color.copy(PAPER).multiplyScalar(0.94 + eased * 0.06);
      side.current?.color.copy(SIDE).multiplyScalar(0.9 + eased * 0.1);
      back.current?.color.copy(BACK).multiplyScalar(0.9 + eased * 0.1);
      if (edge.current) edge.current.opacity = 0.16 + eased * 0.22;
      photoMat.current?.color.setScalar(0.85 + eased * 0.15);
      if (e >= 1) fadeDone.current = true;
    }
  });

  return (
    <group ref={group} visible={false} rotation={[-spec.rx * D2R, spec.ry * D2R, -spec.rz * D2R, "YXZ"]}>
      <mesh position={[0, 0, -depth / 2]} castShadow={false} receiveShadow={false}>
        <boxGeometry args={[w, h, depth]} />
        <meshStandardMaterial ref={side} attach="material-0" color="#cfc6b7" roughness={0.78} metalness={0.03} />
        <meshStandardMaterial attach="material-1" color="#c8beaf" roughness={0.8} metalness={0.03} />
        <meshStandardMaterial attach="material-2" color="#d7d0c3" roughness={0.82} metalness={0.02} />
        <meshStandardMaterial attach="material-3" color="#c8beaf" roughness={0.8} metalness={0.03} />
        <meshStandardMaterial ref={paper} attach="material-4" color="#f1eee6" roughness={0.72} metalness={0.02} />
        <meshStandardMaterial ref={back} attach="material-5" color="#d7d0c3" roughness={0.9} metalness={0.01} />
      </mesh>

      {/* Fine bronze inlay around the image window */}
      <mesh position={[0, 0, 0.0025]}>
        <planeGeometry args={[w - frame * 1.1, h - frame * 1.1]} />
        <meshBasicMaterial ref={edge} color={EDGE} transparent opacity={0.36} toneMapped={false} />
      </mesh>

      <mesh position={[0, 0, 0.005]}>
        <planeGeometry args={[w - frame * 2, h - frame * 2]} />
        <meshBasicMaterial ref={photoMat} map={map} toneMapped={false} />
      </mesh>

      <mesh position={[0, 0, 0.009]} renderOrder={2}>
        <planeGeometry args={[w - frame * 2, h - frame * 2]} />
        <meshBasicMaterial map={sheen} transparent depthWrite={false} toneMapped={false} opacity={0.85} />
      </mesh>
    </group>
  );
}

function Scene({
  stage,
  pointer,
  reduced,
  onReady,
}: {
  stage: StageSpec;
  pointer: MutableRefObject<PointerState>;
  reduced: boolean;
  onReady?: () => void;
}) {
  const field = useRef<THREE.Group>(null);
  const shared = useRef<Shared>({ time: 0, px: stage.rest[0], py: stage.rest[1], visW: 14.4, visH: 9.6 });
  const readyFired = useRef(false);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const S = shared.current;
    S.time += dt;

    const p = pointer.current;
    let tx: number;
    let ty: number;
    if (p.active) {
      tx = (p.x * 2 - 1) * (S.visW / 2) * 100 + stage.sw / 2;
      ty = stage.sh / 2 - (1 - p.y * 2) * (S.visH / 2) * 100;
    } else if (reduced) {
      [tx, ty] = stage.rest;
    } else {
      // With nobody pointing, a slow drift keeps the wall alive.
      tx = stage.rest[0] + Math.sin(S.time * 0.28) * stage.liftRadius * 0.55;
      ty = stage.rest[1] + Math.cos(S.time * 0.22) * stage.liftRadius * 0.32;
    }
    S.px = THREE.MathUtils.damp(S.px, tx, 6.5, dt);
    S.py = THREE.MathUtils.damp(S.py, ty, 6.5, dt);

    const f = field.current;
    if (f) {
      const fx = reduced ? 0.5 : clamp01(S.px / stage.sw);
      const fy = reduced ? 0.5 : clamp01(S.py / stage.sh);
      const ry = stage.fieldRy + (fx - 0.5) * stage.tiltX;
      const rx = stage.fieldRx - (fy - 0.5) * stage.tiltY;
      f.rotation.y = THREE.MathUtils.damp(f.rotation.y, ry * D2R, 3.6, dt);
      f.rotation.x = THREE.MathUtils.damp(f.rotation.x, -rx * D2R, 3.6, dt);
    }

    if (!readyFired.current && S.time > 0.05) {
      readyFired.current = true;
      onReady?.();
    }
  }, -1);

  return (
    <>
      <CameraRig stage={stage} shared={shared} />
      <ambientLight intensity={1.18} color="#f1eee6" />
      <directionalLight position={[-4.5, 5.5, 8]} intensity={1.55} color="#f3eee5" />
      <directionalLight position={[5, -2.5, 4.5]} intensity={0.42} color="#b69a72" />
      <group ref={field}>
        {stage.prints.map((spec) => (
          <Print key={spec.id} spec={spec} stage={stage} shared={shared} reduced={reduced} />
        ))}
      </group>
    </>
  );
}

export default function HeroCanvas({ layout, pointer, reduced, paused, onReady }: Props) {
  const stage = useMemo(() => buildStage(layout), [layout]);
  return (
    <Canvas
      key={layout}
      className="hero__canvas"
      flat
      dpr={[1, 1.75]}
      frameloop={paused ? "demand" : "always"}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: stage.fov, position: [0, 0, 19], near: 0.1, far: 200 }}
      aria-hidden="true"
    >
      <Scene stage={stage} pointer={pointer} reduced={reduced} onReady={onReady} />
    </Canvas>
  );
}
