"use client";

import { useActionState, useState } from "react";
import { signIn } from "./actions";

export default function LoginForm() {
  const [error, action, pending] = useActionState(signIn, null);
  const [visible, setVisible] = useState(false);

  return (
    // React resets the form after each attempt, which unticks the box, so hide the password to match.
    <form action={action} onReset={() => setVisible(false)} className="tool-card tool-login">
      <h1>Admin mode</h1>
      <p className="tool-muted">Enter the organiser password.</p>
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" required
        aria-invalid={error ? true : undefined} aria-describedby={error ? "login-error" : undefined} />
      <label className="tool-check">
        <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} />
        Show password
      </label>
      {error && <p className="tool-error" id="login-error" role="alert">{error}</p>}
      <button className="tool-button is-primary" type="submit" disabled={pending}>{pending ? "Unlocking…" : "Unlock admin"}</button>
    </form>
  );
}