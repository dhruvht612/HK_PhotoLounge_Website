import { lazy, Suspense, useCallback, useMemo, useRef, useState, type PointerEvent } from "react";
import { useHeroLayout, useReducedMotion } from "../hooks/useMediaQuery";
import { useInView } from "../hooks/useInView";
import { Photo } from "./Photo";
import { buildStage } from "../three/layout";
import type { PointerState } from "../three/HeroScene";
import { SITE } from "../data/site";

const HeroCanvas = lazy(() => import("../three/HeroScene"));

const CATEGORIES = ["Wildlife & Birds", "Macro", "Weddings", "Events", "Newborn", "Landscape"];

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
  const pointer = useRef<PointerState>({ x: 0.72, y: 0.38, active: false });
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
      <div className="hero__ambient" aria-hidden="true" />
      <p className="hero__by" aria-hidden="true">
        <span className="hero__by-line" />
        Photography by {SITE.photographer}
      </p>

      <h1 className="hero__wordmark" aria-label="HK Photo Lounge">
        <span className="hero__w1">HK</span>
        <span className="hero__w2">PHOTO</span>
        <span className="hero__w3">LOUNGE</span>
      </h1>

      <div
        className={`hero__stage ${ready || !webgl ? "is-ready" : ""}`}
        role="img"
        aria-label="A cinematic arrangement of photographic prints by Harikishan Thakar, floating in an exhibition space"
      >
        {webgl ? (
          <Suspense fallback={null}>
            <HeroCanvas layout={layout} pointer={pointer} reduced={reduced} paused={!inView} onReady={onReady} />
          </Suspense>
        ) : (
          <StaticWall layout={layout} />
        )}
      </div>

      <div className="hero__bottom">
        <div className="hero__copy hero__copy--left">
          <p className="eyebrow hero__eyebrow">The Portfolio</p>
          <p className="hero__headline">
            Every Frame.
            <br />A Story Untold.
          </p>
        </div>

        <div className="hero__copy hero__copy--right">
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

      <nav className="hero__cats" aria-label="Photography categories">
        {CATEGORIES.map((c, i) => (
          <a key={c} href="#services">
            <span className="hero__cat-index">0{i + 1}</span>
            {c}
          </a>
        ))}
      </nav>
    </section>
  );
}
