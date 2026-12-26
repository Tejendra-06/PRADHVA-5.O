/** The words on a link between the visitor site and admin. "Go to" is dropped where the bar has no room for it. */
export default function ModeSwitch({ to }: { to: string }) {
  return <><span className="mode-switch-verb">Go to </span>{to} <span aria-hidden="true">→</span></>;
}
