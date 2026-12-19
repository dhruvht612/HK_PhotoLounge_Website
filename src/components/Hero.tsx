import { lazy, Suspense, useCallback, useMemo, useRef, useState, type PointerEvent } from "react";
import { useHeroLayout, useReducedMotion } from "../hooks/useMediaQuery";
import { useInView } from "../hooks/useInView";
import { Photo } from "./Photo";
import { buildStage } from "../three/layout";
import type { PointerState } from "../three/HeroScene";
import { SITE } from "../data/site";

const HeroCanvas = lazy(() => import("../three/HeroScene"));

const CATEGORIES = ["Wildlife & birds", "Macro", "Weddings", "Events", "Newborn", "Landscape"];

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Flat version of the wall for browsers without WebGL. */
function StaticWall({ layout }: { layout: ReturnType<typeof useHeroLayout> }) {
  const stage = useMemo(() => buildStage(layout), [layout]);
  return (
    <div className="hero__static">
      {stage.prints.map((p) => (
        <div
          key={p.id}
          className="hero__print"
          style={{
            left: `${(p.cx / stage.sw) * 100}%`,
            top: `${(p.cy / stage.sh) * 100}%`,
            width: `${(p.w / stage.sw) * 100}%`,
            transform: `translate(-50%, -50%) rotate(${p.rz}deg)`,
            zIndex: Math.round(p.z + 200),
          }}
        >
          <Photo photo={p.photo} loading="eager" />
        </div>
      ))}
    </div>
  );
}

export function Hero() {
  const layout = useHeroLayout();
  const reduced = useReducedMotion();
  const [ref, inView] = useInView<HTMLElement>("200px");
  const pointer = useRef<PointerState>({ x: 0.7, y: 0.35, active: false });
  const [ready, setReady] = useState(false);
  const webgl = useMemo(() => hasWebGL(), []);

  const onMove = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    pointer.current.x = (e.clientX - r.left) / r.width;
    pointer.current.y = (e.clientY - r.top) / r.height;
    pointer.current.active = true;
  };
  const onLeave = () => {
    pointer.current.active = false;
  };
  const onReady = useCallback(() => setReady(true), []);

  return (
    <section id="home" ref={ref} className="hero" onPointerMove={onMove} onPointerLeave={onLeave} onPointerCancel={onLeave}>
      <h1 className="hero__wordmark">
        <span>HK</span> <span>PHOTO</span>
        <span className="hero__l2">LOUNGE</span>
      </h1>

      <div
        className={`hero__stage ${ready || !webgl ? "is-ready" : ""}`}
        role="img"
        aria-label="Photographic prints by Harikishan Thakar floating in a diagonal exhibition"
      >
        {webgl ? (
          <Suspense fallback={null}>
            <HeroCanvas layout={layout} pointer={pointer} reduced={reduced} paused={!inView} onReady={onReady} />
          </Suspense>
        ) : (
          <StaticWall layout={layout} />
        )}
      </div>

      <p className="hero__by">Photography by {SITE.photographer}</p>

      <div className="hero__bottom">
        <nav className="hero__cats" aria-label="Photography categories">
          {CATEGORIES.map((c) => (
            <a key={c} href="#services">
              {c}
            </a>
          ))}
        </nav>
        <div className="hero__copy">
          <p className="hero__headline">
            Every Frame.
            <br />A Story Untold.
          </p>
          <p className="hero__lede">Photography that captures the extraordinary in life's most meaningful moments.</p>
          <div className="hero__actions">
            <a className="btn btn--solid" href="#contact">
              Book a session
            </a>
            <a className="link-line" href="#portfolio">
              View portfolio
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
