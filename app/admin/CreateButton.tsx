"use client";

import { useFormStatus } from "react-dom";
import Icon from "./Icon";

/** The submit button of a form whose action creates a registration form. */
export default function CreateButton() {
  const { pending } = useFormStatus();
  return <button className="tool-button is-accent" type="submit" disabled={pending}><Icon name="plus" />{pending ? "Creating…" : "Create form"}</button>;
}
