import Link from "next/link";
import type { ReactNode } from "react";
import CopyLink from "../../CopyLink";
import Icon from "../../Icon";
import MoreMenu from "../../MoreMenu";

export default function FormTabs({ id, editKey, current, preview }: { id: string; editKey: string; current: "questions" | "responses" | "settings"; preview: ReactNode }) {
  return (
    <div className="tool-tabs">
      <Link className="tool-back" href="/admin?tab=forms"><Icon name="back" />All forms</Link>
      <nav aria-label="Form">
        <Link href={`/admin/forms/${editKey}`} aria-current={current === "questions" ? "page" : undefined}>Questions</Link>
        <Link href={`/admin/forms/${editKey}/responses`} aria-current={current === "responses" ? "page" : undefined}>Responses</Link>
        <Link href={`/admin/forms/${editKey}/settings`} aria-current={current === "settings" ? "page" : undefined}>Settings</Link>
      </nav>
      <div className="tool-actions">
        {preview}
        <MoreMenu label="Copy a link" icon="link">
          <CopyLink forVisitors path={`/forms/${id}`} label="Copy responder link" />
          <CopyLink path={`/admin/forms/${editKey}`} label="Copy editor link" />
        </MoreMenu>
      </div>
    </div>
  );
}
