import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import instituteLogo from "../../public/IIIT Kottayam Logo.jpg";
import Brand from "../Brand";
import ModeSwitch from "../ModeSwitch";
import SportBackdrop from "../SportBackdrop";
import StudentSignIn from "../StudentSignIn";
import NavLinks from "./NavLinks";
import "../tools.css";

export const metadata: Metadata = { title: "Admin | PRADHVA 5.0", robots: { index: false } };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="tool-page is-admin">
      <SportBackdrop sectionIndex={1} />
      <SportBackdrop sectionIndex={4} />
      <header className="site-header">
        <Link href="/admin" className="brand"><Brand admin /></Link>
        <nav className="main-nav" aria-label="Admin">
          <Suspense><NavLinks /></Suspense>
        </nav>
        <StudentSignIn />
        {/* A document navigation gives the visitor page a clean scroll-snap state. */}
        <a className="header-admin" href="/user" aria-label="Go to site"><ModeSwitch to="site" /></a>
        <div className="institute-mark">
          <Image src={instituteLogo} alt="IIIT Kottayam" width={110} height={62} />
        </div>
      </header>
      <main className="tool-main">{children}</main>
    </div>
  );
}