import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import ModeSwitch from "../ModeSwitch";
import StudentSignIn from "../StudentSignIn";
import { sportIcons } from "../data/visuals";
import "../tools.css";

export default function EventsLayout({ children }: { children: ReactNode }) {
  return (
    <main className="category-page">
      <div className="section category-section">
        <div className="sport-backdrop" aria-hidden="true">
          {sportIcons.map((icon, index) => (
            <span key={icon} className="sport-backdrop-icon" style={{
              left: `${(index * 37 + 11) % 96}%`,
              top: `${(index * 53 + 8) % 90}%`,
              "--icon-size": `${28 + (index % 4) * 5}px`,
              "--icon-angle": `${(index * 31) % 90 - 45}deg`,
              maskImage: `url('/sport-icons/${icon}')`,
              WebkitMaskImage: `url('/sport-icons/${icon}')`,
            } as CSSProperties} />
          ))}
        </div>
        <div className="category-inner">
          <div className="category-topbar">
            {/* A document navigation resets the landing page's scroll-snap state. */}
            <a href="/user#events" className="category-back">← BACK TO EVENTS</a>
            <div className="category-topbar-end">
              <Link href="/admin" className="category-back category-admin" aria-label="Go to admin"><ModeSwitch to="admin" /></Link>
              <StudentSignIn />
            </div>
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}
