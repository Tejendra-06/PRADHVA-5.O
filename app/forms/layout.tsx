import type { Metadata } from "next";
import type { ReactNode } from "react";
import Brand from "../Brand";
import StudentSignIn from "../StudentSignIn";
import "../tools.css";

export const metadata: Metadata = { title: "Registration | PRADHVA 5.0", robots: { index: false } };

export default function FormsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="tool-page">
      <header className="tool-header">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- A document navigation resets the landing page's scroll-snap state. */}
        <a href="/#events" className="brand"><Brand /></a>
        <StudentSignIn />
      </header>
      <main className="tool-main">{children}</main>
    </div>
  );
}
