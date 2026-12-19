import { motion, type Variants } from "framer-motion";
import { photoUrl } from "../data/photos";
import { useReducedMotion } from "../hooks/useMediaQuery";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { ThreeCanonCamera } from "./ThreeCanonCamera";

// Layout and entrance adapted from Watermelon UI hero-21, in this site's own tokens.
const HEADLINE = ["Every Frame.", "A Story Untold."];

const section: Variants = { hidden: {}, visible: { transition: { staggerChildren: 0.13, delayChildren: 0.08 } } };
const line: Variants = { hidden: {}, visible: { transition: { staggerChildren: 0.03 } } };

const backdrop: Variants = {
  hidden: { opacity: 0, scale: 1.08 },
  visible: { opacity: 1, scale: 1, transition: { duration: 1.6, ease: [0.16, 1, 0.3, 1] } },
};
const letter: Variants = {
  hidden: { opacity: 0, y: 40, rotate: -8, filter: "blur(8px)" },
  visible: { opacity: 1, y: 0, rotate: 0, filter: "blur(0px)", transition: { type: "spring", duration: 0.55, bounce: 0.25 } },
};
const rise: Variants = {
  hidden: { opacity: 0, y: 22, filter: "blur(10px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring", duration: 0.8, bounce: 0 } },
};
const card: Variants = {
  hidden: { opacity: 0, x: -40, rotate: -6 },
  visible: { opacity: 1, x: 0, rotate: 0, transition: { type: "spring", duration: 1.1, bounce: 0.22 } },
};

function Arrow() {
  return (
    <svg className="hero__arrow" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M3 11L11 3M4.5 3H11v6.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Letters animate one by one; each word stays whole so a line can only break between words. */
function Letters({ text }: { text: string }) {
  return (
    <motion.span className="hero__line" variants={line} aria-hidden="true">
      {text.split(" ").map((word, w) => (
        <span key={w}>
          {w > 0 && " "}
          <span className="hero__word">
            {word.split("").map((ch, i) => (
              <motion.span key={i} className="hero__letter" variants={letter}>
                {ch}
              </motion.span>
            ))}
          </span>
        </span>
      ))}
    </motion.span>
  );
}

export function Hero() {
  const reduced = useReducedMotion();
  return (
    <motion.section className="hero" variants={section} initial={reduced ? false : "hidden"} animate="visible">
      <motion.div className="hero__bg" variants={backdrop}>
        <img
          src={photoUrl("hero-photographer.jpg")}
          srcSet={`${photoUrl("hero-photographer-sm.jpg")} 1400w, ${photoUrl("hero-photographer.jpg")} 2400w`}
          sizes="(max-width: 1023px) max(100vw, 90svh), 120vw"
          alt="A photographer in an autumn forest with a camera suspended in the air above an open hand"
        />
      </motion.div>

      <div className="hero__main">
        <h1 className="hero__title">
          <span className="sr-only">{HEADLINE.join(" ")}</span>
          {HEADLINE.map((t) => (
            <Letters key={t} text={t} />
          ))}
        </h1>
        <motion.p className="hero__lede" variants={rise}>
          Photography that captures the extraordinary in life's most meaningful moments.
        </motion.p>
        <motion.a className="hero__cta" href="/contact" variants={rise}>
          Book a session
          <Arrow />
        </motion.a>
      </div>

      <div className="hero__foot">
        <motion.div variants={card}>
          <a className="hero__card" href="/portfolio">
            <img src={photoUrl("henna-and-bangles.jpg")} alt="" />
            <span>
              View portfolio
              <Arrow />
            </span>
          </a>
        </motion.div>
        <motion.p className="hero__note" variants={rise}>
          Wildlife, weddings and portraits
          <br />
          in Brampton and across the GTA
        </motion.p>
      </div>
    <div className="hero__camera-wrapper" style={{ position: "absolute", right: 24, top: "50%", transform: "translateY(-50%)", zIndex: 10 }}>
      <Canvas
        camera={{ position: [0, 0, 4], fov: 40 }}
        gl={{ antialias: true, alpha: true }}
        style={{
          width: 280,
          height: 200,
        }}
      >
        <ThreeCanonCamera reducedMotion={reduced} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 5, 5]} intensity={1.5} color="#b69a72" />
        <directionalLight position={[-5, -5, -5]} intensity={0.8} color="#444444" />
        <OrbitControls enableDamping={true} dampingFactor={0.05} enablePan={false} enableZoom={false} rotateSpeed={0.3} />
      </Canvas>
    </div>
    </motion.section>
  );
}
