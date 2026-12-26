"use client";

import MoreMenu from "./admin/MoreMenu";
import { useStudent } from "./forms/useStudent";
import "./tools.css";

/** The top bar's sign-in button. Once signed in, a user icon that opens a menu with the student's email and Sign out. */
export default function StudentSignIn() {
  const { user, ready, error, signIn, signOut } = useStudent(true);

  return (
    // Hidden, but keeping its space, until it is known whether somebody is signed in.
    <div className={`student-sign-in${ready || error ? "" : " is-loading"}`}>
      {user ? (
        <MoreMenu label="Your account" icon="user">
          <p>{user.email}</p>
          <button className="tool-button" type="button" onClick={signOut}>Sign out</button>
        </MoreMenu>
      ) : <button className="header-admin" type="button" onClick={signIn} disabled={!ready}>Sign in</button>}
      {error && <p className="student-sign-in-error" role="alert">{error}</p>}
    </div>
  );
}
