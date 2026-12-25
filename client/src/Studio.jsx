import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";
import "./Studio.css";

const links = ["Home", "About", "Services", "Portfolio", "Skills", "Contact"];
const messages = [
  ["We Build", "Digital", "Experiences."],
  ["We", "Automate", "Businesses."],
  ["Transform", "Data Into", "Decisions."],
];

export function Brand({ onClick }) {
  return (
    <a href="#home" className="brand" onClick={onClick}>
      <svg width="42" height="36" viewBox="0 0 42 36" aria-hidden="true">
        <path fill="#59caff" d="M0 33 17 3h8L8 33z"/>
        <path fill="#8171ff" d="m14 33 13-23 14 23H30l-4-8-4 8z"/>
      </svg>
      ADSSolutions
    </a>
  );
}

export function Navigation() {
  const [active, setActive] = useState("home");
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const close = () => setOpen(false);

  useEffect(() => {
    const sections = links.map(label => document.getElementById(label.toLowerCase()));
    const update = () => {
      const current = sections.filter(section => section.getBoundingClientRect().top <= 115);
      setActive(current.at(-1)?.id || "home");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <header className="studio-header"
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}
      onKeyDown={event => {
        if (event.key === "Escape" && open) {
          close();
          toggle.current.focus();
        }
      }}>
      <div className="section-container studio-bar">
        <Brand onClick={close} />
        <button ref={toggle} className="round menu-toggle" aria-label="Toggle navigation"
          aria-expanded={open} aria-controls="studio-nav" onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
        <nav id="studio-nav" aria-label="Main" className={open ? "open" : ""}>
          {links.map(label => {
            const id = label.toLowerCase();
            return (
              <a className={id === "contact" ? "nav-cta" : undefined} key={id} href={"#" + id} onClick={close}
                aria-current={active === id ? "location" : undefined}>
                {id === "contact" ? <>Let's Talk <ArrowUpRight size={17} /></> : label}
              </a>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

// Draw a continuous bundle of glass filaments. Sort short spans by depth
// so the strands pass over and under one another at each crossing.
function Filaments({ variant }) {
  const canvas = useRef(null);
  useEffect(() => {
    const ctx = canvas.current.getContext("2d");
    if (!ctx) return;
    const { sin, cos, PI } = Math;
    const spans = [];
    const turns = [3, 4, 5][variant];
    const point = (t, offset) => {
      const phase = turns * t;
      const angle = 2 * t + 0.52 + variant * 0.33;
      const radius = 315 + 116 * cos(phase) + offset * cos(phase + 0.6);
      return [
        600 + radius * cos(angle) + offset * 0.36 * sin(angle),
        600 + radius * sin(angle) * 0.91 + offset * 0.59 * cos(angle),
        sin(phase)
      ];
    };
    for (let i = 0; i < 360; i++) {
      const t = i * PI / 180;
      spans.push({ t, depth: point(t, 0)[2] });
    }
    ctx.clearRect(0, 0, 1200, 1200);
    for (const { t, depth } of spans.sort((a, b) => a.depth - b.depth)) {
      const end = t + 0.0181;
      const hue = 228 + 26 * sin(t * 2 + 1) + variant * 9;
      for (let j = -56; j <= 56; j++) {
        const u = j / 56;
        const twist = t * turns + u * 2;
        const gloss = Math.pow(Math.abs(cos(twist)), 14);
        const light = 35 + depth * 12 + gloss * 32 + (j % 5 === 0 ? 14 : 0);
        const a = point(t, u * 123);
        const b = point(end, u * 123);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.lineWidth = j % 5 === 0 ? 1.65 : 1.1;
        ctx.strokeStyle = `hsla(${hue},100%,${light}%,${0.68 + depth * 0.24})`;
        ctx.stroke();
      }
    }
  }, [variant]);
  return <canvas ref={canvas} width="1200" height="1200" aria-hidden="true" />;
}

export function Hero() {
  const [slide, setSlide] = useState(0);
  const [first, second, last] = messages[slide];
  const step = direction => setSlide(i => (i + direction + messages.length) % messages.length);
  return (
    <section id="home" className="studio-hero" aria-label="Studio capabilities">
      <div className="section-container hero-layout">
        <div className="hero-copy">
          <p className="eyebrow">Digital solutions &amp; automation studio</p>
          <h1 aria-live="polite" aria-atomic="true">
            <span key={slide} className="enter">{first} <br/>{second} <br/><em>{last}</em></span>
          </h1>
          <p className="intro">Web development, intelligent automation, business analytics and digital transformation.</p>
          <div className="actions">
            <a href="#contact" className="button-primary">Start a Project <ArrowUpRight size={19}/></a>
            <a href="#portfolio" className="button-secondary">View Work <ArrowRight size={18}/></a>
          </div>
        </div>
        <div className="sculpture"><Filaments variant={slide}/></div>
        <div className="hero-rail">
          <a href="#about"><ArrowDown size={16}/> Scroll to explore</a>
          <div className="controls">
            <span>0{slide + 1}</span><i style={{ "--progress": (slide + 1) / messages.length }}/>03
            <button className="round" aria-label="Previous message" onClick={() => step(-1)}><ArrowLeft size={18}/></button>
            <button className="round" aria-label="Next message" onClick={() => step(1)}><ArrowRight size={18}/></button>
          </div>
        </div>
      </div>
    </section>
  );
}
