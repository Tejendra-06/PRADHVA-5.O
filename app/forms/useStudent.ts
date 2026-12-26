"use client";

import { useEffect, useRef, useState } from "react";
import type { Auth, User } from "firebase/auth";
import { COLLEGE_DOMAIN, isCollegeEmail } from "../lib/college";

type Firebase = { auth: Auth; sdk: typeof import("firebase/auth") };

let loading: Promise<Firebase> | undefined;

const RETRY_DELAYS_MS = [1000, 2000, 4000];

/** Downloads the Firebase code, trying again after a dropped connection, which is common on phones. */
async function importFirebase() {
  for (let attempt = 0; ; attempt++) {
    try {
      return await Promise.all([import("firebase/app"), import("firebase/auth")]);
    } catch (reason) {
      if (attempt >= RETRY_DELAYS_MS.length) throw reason;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
    }
  }
}

/** Loads Firebase once, after the page itself, however many places on it ask. */
function loadFirebase() {
  loading ??= (async () => {
    const [{ getApps, initializeApp }, sdk] = await importFirebase();
    const app = getApps()[0] ?? initializeApp({
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    });
    return { auth: sdk.getAuth(app), sdk };
  })();
  loading.catch(() => { loading = undefined; });
  return loading;
}

const CANCELLED = ["auth/popup-closed-by-user", "auth/cancelled-popup-request"];

/** The signed-in college student. The server checks the token again on every submission. */
export function useStudent(enabled: boolean) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const firebase = useRef<Firebase>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    loadFirebase().then((loaded) => {
      if (!active) return;
      firebase.current = loaded;
      unsubscribe = loaded.sdk.onAuthStateChanged(loaded.auth, (next) => {
        setUser(next?.email && isCollegeEmail(next.email) ? next : null);
        setReady(true);
      });
    }).catch((reason) => {
      console.error("Could not load sign-in:", reason);
      if (active) setError("Sign-in couldn’t be loaded. Refresh the page to try again.");
    });
    return () => { active = false; unsubscribe?.(); };
  }, [enabled]);

  async function signIn() {
    // Already loaded here: browsers block a popup that doesn't open straight from the click.
    if (!firebase.current) return;
    const { auth, sdk } = firebase.current;
    setError("");
    const provider = new sdk.GoogleAuthProvider();
    // Only narrows Google's account list. The real check is below and on the server.
    provider.setCustomParameters({ hd: COLLEGE_DOMAIN, prompt: "select_account" });
    try {
      const { user: next } = await sdk.signInWithPopup(auth, provider);
      if (next.email && isCollegeEmail(next.email)) return;
      await sdk.signOut(auth);
      setError(`Use your @${COLLEGE_DOMAIN} account.`);
    } catch (reason) {
      const code = (reason as { code?: string }).code ?? "";
      if (CANCELLED.includes(code)) return;
      console.error(reason);
      setError(code === "auth/popup-blocked" ? "Your browser blocked the sign-in window. Allow pop-ups and try again." : "Sign-in didn’t work. Try again.");
    }
  }

  async function signOut() {
    if (firebase.current) await firebase.current.sdk.signOut(firebase.current.auth);
  }

  return { user, ready, error, signIn, signOut };
}
