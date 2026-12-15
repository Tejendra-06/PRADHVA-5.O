"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, useInView, type Variants } from "motion/react";
import instituteLogo from "../public/IIIT Kottayam Logo.jpg";
import pradhvaLogo from "../public/pradhva-logo.png";

import { tabs } from "./data/navigation";
import { houses, houseWhatsAppLinks } from "./data/houses";
import { events } from "./data/events";
import { sampleStandings } from "./data/leaderboard";
import { contacts } from "./data/contacts";
import { sportIcons, titleBalls } from "./data/visuals";

const backdropItems = tabs.map((_, sectionIndex) =>
  Array.from({ length: 15 }, (_, index) => {
    let seed = (sectionIndex + 1) * 104729 + (index + 1) * 15485863;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0x100000000;
    };

    return {
      icon: sportIcons[(sectionIndex * 3 + index * 7) % sportIcons.length],
      x: (index % 6 + .1 + random() * .8) * (100 / 6),
      y: (Math.floor(index / 6) + .1 + random() * .8) * 20,
      size: 24 + random() * 20,
      angle: random() * 100 - 50,
    };
  }),
);

const eventStart = new Date("2027-01-29T00:00:00+05:30").getTime();
const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];
const viewport = { amount: 0.4, once: false } as const;

// The section controls its children. Leaving the viewport returns them to hidden.
const sectionVariants: Variants = {
  hidden: {},
  visible: {},
};

const floatUp: Variants = {
  hidden: {
    opacity: 0,
    x: 0,
    y: 72,
    scale: 1,
    filter: "blur(0px)",
    clipPath: "inset(0% 0% 0% 0%)",
    transition: { duration: 1.1, ease },
  },
  visible: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    clipPath: "inset(0% 0% 0% 0%)",
    transition: { duration: 1.55, ease },
  },
};

function getRemaining() {
  const seconds = Math.max(0, Math.floor((eventStart - Date.now()) / 1000));

  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor((seconds % 86400) / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
  };
}

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <span aria-hidden="true" className="arrow">
      {diagonal ? "↗" : "→"}
    </span>
  );
}

function ContactIcon({ type }: { type: "email" | "phone" }) {
  const gradientId = useId();
  return (
    <svg
      className="contact-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke={`url(#${gradientId})`}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffc05c" /><stop offset="48%" stopColor="#ff9148" /><stop offset="100%" stopColor="#e85b35" /></linearGradient></defs>
      {type === "email" ? (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </>
      ) : (
        <path d="M6.7 3.5 9.5 6.3 7.8 8.7a15 15 0 0 0 7.5 7.5l2.4-1.7 2.8 2.8-1.5 3c-.4.8-1.3 1.2-2.2 1a20 20 0 0 1-14-14c-.2-.9.2-1.8 1-2.2l2.9-1.6Z" />
      )}
    </svg>
  );
}

function CopyableContact({ value, type }: { value: string; type: "email" | "phone" }) {
  const [status, setStatus] = useState("");
  const href = type === "email" ? `mailto:${value}` : `tel:${value.replace(/\s/g, "")}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Copied");
    } catch {
      setStatus("Copy failed. Select the text to copy.");
    }
  };

  return (
    <span className="copyable-contact">
      <a className="copyable-value" href={href}>{value}</a>
      <button className="copy-contact-button" type="button" onClick={copy} aria-label={`Copy ${type === "email" ? "email address" : "phone number"}: ${value}`} title={status || "Copy"}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{status === "Copied" ? <path d="m5 12 5 5 9-10" /> : <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>}</svg>
      </button>
      <span className="sr-only" role="status">{status}</span>
    </span>
  );
}

function HouseShirt() {
  return (
    <svg className="house-shirt" viewBox="0 0 240 200" fill="none" aria-hidden="true">
      <path d="M83 18 62 24 12 75l27 34 22-16v91h118V93l22 16 27-34-50-51-21-6c-4 20-18 30-37 30S87 38 83 18Z" fill="currentColor" />
      <path d="M86 18c9 7 20 10 34 10s25-3 34-10c-4 15-16 23-34 23S90 33 86 18Z" fill="currentColor" />
      <path d="M20 69 47 103M220 69l-27 34M61 177h118" stroke="var(--shirt-detail, var(--color-surface-raised))" strokeWidth="3" />
    </svg>
  );
}

function AnimatedBallDot() {
  return (
    <>
      <span className="sr-only">.</span>
      <span className="animated-ball-dot" aria-hidden="true">
        {titleBalls.map((ball) => (
          <Image
            key={ball}
            src={`/sport-images/${ball}`}
            alt=""
            width={32}
            height={32}
            className="animated-ball"
          />
        ))}
      </span>
    </>
  );
}

function SportBackdrop({ sectionIndex }: { sectionIndex: number }) {
  return (
    <div className="sport-backdrop" aria-hidden="true">
      {backdropItems[sectionIndex].map((item, index) => {
        const image = `url("/sport-icons/${item.icon}")`;

        return (
          <span
            key={index}
            className="sport-backdrop-icon"
            style={{
              left: `${item.x}%`,
              top: `${item.y}%`,
              "--icon-size": `${item.size}px`,
              "--icon-angle": `${item.angle}deg`,
              maskImage: image,
              WebkitMaskImage: image,
            } as CSSProperties}
          />
        );
      })}
    </div>
  );
}

function RollingNumber({ value }: { value: string }) {
  return (
    <span className="rolling-window" aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.span
          key={value}
          className="rolling-value"
          initial={{ y: "105%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-105%", opacity: 0 }}
          transition={{ duration: 0.55, ease }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function OrbitTitle({ children }: { children: ReactNode }) {
  return (
    <span className="orbit-title">
      <span className="orbit-title-text">{children}</span>
      {[0, 1, 2, 3].map((index) => (
        <span className={`orbit-track orbit-track-${index}`} key={index} aria-hidden="true"><span className="orbit-ball" /></span>
      ))}
    </span>
  );
}

function SectionHeading({
  number,
  title,
}: {
  number: string;
  title: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <span className="eyebrow">{number}</span>
        <h2><OrbitTitle>{title}</OrbitTitle></h2>
      </div>
    </div>
  );
}

export default function Home() {
  const houseDialogRef = useRef<HTMLDialogElement>(null);
  const [houseClosing, setHouseClosing] = useState(false);
  const [suppressHouseFocus, setSuppressHouseFocus] = useState(false);
  const [selectedHouse, setSelectedHouse] = useState<(typeof houses)[number] | null>(null);
  const closeHouseDialog = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      houseDialogRef.current?.close();
    } else {
      setHouseClosing(true);
    }
  };
  const heroRef = useRef<HTMLElement>(null);
  const heroVisible = useInView(heroRef, { amount: 0.4, initial: true });
  const [active, setActive] = useState<(typeof tabs)[number]>("Home");
  const [remaining, setRemaining] = useState<ReturnType<typeof getRemaining> | null>(null);

  useEffect(() => {
    const update = () => setRemaining(getRemaining());
    update();

    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("main > section"));
    let frame = 0;

    const syncActiveTab = () => {
      frame = 0;
      const viewportCenter = window.innerHeight / 2;
      let closestSection: HTMLElement | null = null;
      let closestDistance = Number.POSITIVE_INFINITY;

      for (const section of sections) {
        const bounds = section.getBoundingClientRect();
        const distance = Math.abs(bounds.top + bounds.height / 2 - viewportCenter);

        if (distance < closestDistance) {
          closestDistance = distance;
          closestSection = section;
        }
      }

      const nextTab = tabs.find((tab) => tab.toLowerCase() === closestSection?.id);
      if (nextTab) setActive((current) => current === nextTab ? current : nextTab);
    };

    const scheduleSync = () => {
      if (!frame) frame = window.requestAnimationFrame(syncActiveTab);
    };

    scheduleSync();
    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync);

    return () => {
      window.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("resize", scheduleSync);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <header className="site-header">
        <a href="#home" className="brand" aria-label="Pradhva 5.0 home">
          <span className="brand-mark">
            <Image src={pradhvaLogo} alt="" width={52} height={52} />
          </span>
          <span className="brand-name">
            PRADHVA <b><span className="brand-edition-digit">5</span><AnimatedBallDot /><span className="brand-edition-digit">O</span></b>
          </span>
        </a>

        <nav className="main-nav" aria-label="Main navigation">
          {tabs.map((tab) => (
            <a
              key={tab}
              href={`#${tab.toLowerCase()}`}
              className={active === tab ? "active" : ""}
              aria-current={active === tab ? "location" : undefined}
            >
              {tab}
              <AnimatePresence initial={false}>
                {active === tab && (
                  <motion.span className="nav-active-piece" aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                    <Image src="/sport-images/chess-piece.jpg" alt="" width={12} height={12} />
                  </motion.span>
                )}
              </AnimatePresence>
            </a>
          ))}
        </nav>
        <div className="institute-mark">
          <Image
            src={instituteLogo}
            alt="IIIT Kottayam"
            width={110}
            height={62}
          />
        </div>
      </header>

      <main>
        <motion.section
          ref={heroRef}
          className="section hero"
          id="home"
          variants={sectionVariants}
          initial="visible"
          animate={heroVisible ? "visible" : "hidden"}
        >
          <SportBackdrop sectionIndex={0} />

          <motion.div key="float-up" className="section-inner hero-inner" variants={floatUp}>
            <div className="hero-topline">
              <span className="hero-coordinate">29—31 JANUARY 2027 · IST</span>
            </div>

            <div className="hero-copy">
              <h1>
                PRADHVA
                <span className="version">5.O</span>
              </h1>

              <div className="countdown-wrap">
                <span className="countdown-label">THE GAMES BEGIN IN</span>
                <div
                  className="countdown"
                  aria-label={
                    remaining
                      ? `Countdown: ${remaining.days} days, ${remaining.hours} hours, ${remaining.minutes} minutes, ${remaining.seconds} seconds`
                      : "Countdown loading"
                  }
                >
                  {(["days", "hours", "minutes", "seconds"] as const).map((unit) => (
                    <div className="time-unit" key={unit}>
                      <strong>
                        <RollingNumber
                          value={remaining ? String(remaining[unit]).padStart(2, "0") : "--"}
                        />
                      </strong>
                      <span>{unit.toUpperCase()}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="hero-actions">
                <a className="button-primary" href="#events">
                  EXPLORE EVENTS <Arrow diagonal />
                </a>
                <a className="text-link" href="#houses">
                  MEET THE HOUSES <Arrow />
                </a>
              </div>
            </div>
          </motion.div>
        </motion.section>

        <motion.section
          className="section houses-section"
          id="houses"
          variants={sectionVariants}
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
        >
          <SportBackdrop sectionIndex={1} />
          <motion.div key="float-up" className="section-inner" variants={floatUp}>
            <SectionHeading
              number="01 / 06"
              title="HOUSES"
            />

            <div className="house-grid">
              {houses.map((house) => (
                <article
                  className="house-card"
                  style={{ "--house-color": house.color } as CSSProperties}
                  key={house.name}
                >
                  <div className="house-emblem" aria-hidden="true">
                    <HouseShirt />
                  </div>
                  <h3>{house.name}</h3>
                  <button className={`house-view${suppressHouseFocus && selectedHouse?.name === house.name ? " focus-returned" : ""}`} type="button" onBlur={() => setSuppressHouseFocus(false)} onClick={() => { setSuppressHouseFocus(false); setSelectedHouse(house); houseDialogRef.current?.showModal(); }} aria-label={`View ${house.name} house captains`}>
                    VIEW <span aria-hidden="true">↗</span>
                  </button>
                </article>
              ))}
            </div>
          </motion.div>
        </motion.section>

        <motion.section
          className="section events-section"
          id="events"
          variants={sectionVariants}
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
        >
          <SportBackdrop sectionIndex={2} />
          <motion.div key="float-up" className="section-inner" variants={floatUp}>
            <SectionHeading
              number="02 / 06"
              title="EVENTS"
            />

            <div className="event-grid">
              {events.map((event) => (
                <Link
                  className="event-card"
                  key={event.name}
                  href={`/events/${event.slug}`}
                >
                  <Image className="event-emblem" src={event.emblem} alt="" width={160} height={160} />
                  <div className="event-card-content">
                    <h3>{event.name}</h3>
                    <span className="event-view">VIEW <span aria-hidden="true">↗</span></span>
                  </div>
                </Link>
              ))}
            </div>
          </motion.div>
        </motion.section>

        <motion.section
          className="section placeholder-section schedule-section"
          id="schedule"
          variants={sectionVariants}
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
        >
          <SportBackdrop sectionIndex={3} />
          <motion.div key="float-up" className="section-inner placeholder-layout" variants={floatUp}>
            <div>
              <span className="eyebrow">03 / 06</span>
              <h2><OrbitTitle>SCHEDULE</OrbitTitle></h2>
              <div className="date-strip">
                <span>29</span>
                <span>30</span>
                <span>31</span>
                <small>JANUARY<br />2027</small>
              </div>
            </div>

            <div className="placeholder-panel">
              <span className="panel-icon">◷</span>
              <span className="panel-index">SCHEDULE / 2027</span>
              <h3>Full timetable</h3>
              <p>The full event schedule will be announced here.</p>
              <span className="status-pill"><i /> COMING SOON</span>
            </div>
          </motion.div>
        </motion.section>

        <motion.section
          className="section placeholder-section leaderboard-section"
          id="leaderboard"
          variants={sectionVariants}
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
        >
          <SportBackdrop sectionIndex={4} />
          <motion.div key="float-up" className="section-inner placeholder-layout" variants={floatUp}>
            <div>
              <span className="eyebrow">04 / 06</span>
              <h2><OrbitTitle>LEADERBOARD</OrbitTitle></h2>
            </div>

            <div className="placeholder-panel podium-panel">
              <div className="standings-top"><span className="panel-index">SAMPLE STANDINGS</span><span className="status-pill"><i /> COMING SOON</span></div>
              <div className="standings-podium" aria-label="Top three sample houses">
                {[sampleStandings[1], sampleStandings[0], sampleStandings[2]].map((house) => (
                  <div className={`standings-place standings-place-${house.rank}`} key={house.rank}>
                    <span className="standings-name">{house.name}<small>{house.points} PTS</small></span>
                    <div className="standings-step"><strong>{house.rank}</strong></div>
                  </div>
                ))}
              </div>
              <div className="standings-list">
                {sampleStandings.slice(3).map((house) => (
                  <div className="standings-row" key={house.rank}><span>{String(house.rank).padStart(2, "0")}</span><strong>{house.name}</strong><small>{house.points} PTS</small></div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.section>

        <motion.section
          className="section placeholder-section rules-section"
          id="rules"
          variants={sectionVariants}
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
        >
          <SportBackdrop sectionIndex={5} />
          <motion.div key="float-up" className="section-inner placeholder-layout" variants={floatUp}>
            <div>
              <span className="eyebrow">05 / 06</span>
              <h2><OrbitTitle>RULES</OrbitTitle></h2>
            </div>

            <div className="placeholder-panel rules-panel">
              <span className="rules-glyph" aria-hidden="true">✳</span>
              <span className="panel-index">OFFICIAL RULES / 2027</span>
              <h3>Event guidelines</h3>
              <p>Event rules and guidelines will be available here soon.</p>
              <span className="status-pill"><i /> COMING SOON</span>
            </div>
          </motion.div>
        </motion.section>

        <motion.section
          className="section contact-section"
          id="contact"
          variants={sectionVariants}
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
        >
          <SportBackdrop sectionIndex={6} />
          <motion.div key="float-up" className="section-inner" variants={floatUp}>
            <SectionHeading
              number="06 / 06"
              title="CONTACT"
            />

            <div className="contact-grid">
              {contacts.map((contact, index) => (
                <article className="contact-card" key={contact.id}>
                  <div
                    className={`contact-photo${contact.photo ? " has-photo" : ""}`}
                    role={contact.photo ? undefined : "img"}
                    aria-label={contact.photo ? undefined : "Photo placeholder"}
                  >
                    {contact.photo ? (
                      <Image
                        src={contact.photo}
                        alt={`Portrait of ${contact.name}`}
                        fill
                        sizes="(max-width: 560px) 45vw, (max-width: 800px) 30vw, 18vw"
                        className="contact-portrait"
                      />
                    ) : (
                      <>
                        <span>PHOTO</span>
                        <span className="portrait-outline" aria-hidden="true" />
                      </>
                    )}
                  </div>
                  <div className="contact-info">
                    <span className="contact-number">
                      {String(index + 1).padStart(2, "0")} / {contact.role}
                    </span>
                    <h3>{contact.name}</h3>
                    <div className="contact-fields">
                      <span className="contact-field">
                        <ContactIcon type="email" />
                        <span className="sr-only">Email: </span>
                        {contact.email ? (
                          <CopyableContact value={contact.email} type="email" />
                        ) : (
                          <b>To be announced</b>
                        )}
                      </span>
                      {contact.mentor && (
                        <span className="contact-field">
                          <ContactIcon type="phone" />
                          <span className="sr-only">Phone: </span>
                          {contact.phone ? (
                            <CopyableContact value={contact.phone} type="phone" />
                          ) : (
                            <b>To be announced</b>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <footer>
              <span>PRADHVA <b>5.O</b></span>
              <span>Created by <b>Hp2006dec10</b></span>
              <a href="#home">BACK TO TOP ↑</a>
            </footer>
          </motion.div>
        </motion.section>
      </main>
      <dialog ref={houseDialogRef} className={`house-dialog${houseClosing ? " is-closing" : ""}`} aria-labelledby="house-dialog-title" onCancel={(event) => { event.preventDefault(); setSuppressHouseFocus(true); closeHouseDialog(); }} onClose={() => setHouseClosing(false)} onAnimationEnd={(event) => { if (event.target === event.currentTarget && event.animationName === "house-panel-exit") event.currentTarget.close(); }} onClick={(event) => { if (event.target === event.currentTarget) closeHouseDialog(); }}>
        {selectedHouse && (
          <div className="house-dialog-content" style={{ "--house-color": selectedHouse.color } as CSSProperties}>
            <div className="house-dialog-top">
              <button type="button" onClick={closeHouseDialog} aria-label="Close house captains">×</button>
            </div>
            <div className="house-dialog-hero">
              <div>
                <h2 id="house-dialog-title">{selectedHouse.name} House
                </h2>
              </div>
              <div className="house-dialog-shirt" aria-hidden="true"><HouseShirt /></div>
            </div>
            <div className="house-summary">
              <div>
                <span>POINTS</span>
                <strong>0</strong>
              </div>
              <a className="house-whatsapp-link" href={houseWhatsAppLinks[selectedHouse.name]} target="_blank" rel="noopener noreferrer">
                <span>WHATSAPP</span>
                <strong>Join group ↗</strong>
              </a>
            </div>
            <div className="house-captains-heading">
              <span>MEET THE CAPTAINS</span>
            </div>
            <div className="house-captains">
              {selectedHouse.captains.map(([role, name, phone]) => (
                <div className="house-captain" key={role}>
                  <span>{role}</span>
                  <strong>{name}</strong>
                  <CopyableContact value={phone} type="phone" />
                </div>
              ))}
            </div>
          </div>
        )}
      </dialog>
    </MotionConfig>
  );
}
