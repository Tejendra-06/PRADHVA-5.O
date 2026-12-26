"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import FormattedText from "../../../forms/Markdown";
import Icon, { type IconName } from "../../Icon";

type Tool = { icon: IconName; label: string; key?: string; run: (area: HTMLTextAreaElement) => void };

/** Replaces part of the text as if it were typed, so Ctrl+Z still works, then selects the given range. */
function replace(area: HTMLTextAreaElement, from: number, to: number, text: string, selectFrom: number, selectTo: number) {
  area.focus();
  area.setSelectionRange(from, to);
  // Deprecated, but nothing else keeps the undo history. It fires the usual input event, which React picks up.
  document.execCommand(text ? "insertText" : "delete", false, text);
  area.setSelectionRange(selectFrom, selectTo);
}

/** Adds the marker around the selection, or removes it. Works line by line, as Markdown needs. */
function wrap(marker: string, placeholder: string) {
  return (area: HTMLTextAreaElement) => {
    const size = marker.length;
    let { selectionStart: from, selectionEnd: to } = area;
    if (area.value.slice(from - size, from) === marker && area.value.slice(to, to + size) === marker) {
      from -= size;
      to += size;
    }
    const lines = (area.value.slice(from, to) || placeholder).split("\n").map((line) => {
      // Leaves out list and heading markers, and spaces at either end.
      const [, before, core, after] = /^(\s*(?:(?:[-*+]|\d+\.|#+|>)\s+)?)(.*?)(\s*)$/.exec(line)!;
      const wrapped = core.length > 2 * size && core.startsWith(marker) && core.endsWith(marker);
      return { before, core, after, wrapped };
    });
    const remove = lines.every(({ core, wrapped }) => !core || wrapped);
    const text = lines.map(({ before, core, after, wrapped }) => {
      if (!core || (wrapped && !remove)) return before + core + after;
      return before + (remove ? core.slice(size, -size) : marker + core + marker) + after;
    }).join("\n");

    const [{ before, after }] = lines;
    const inner = lines.length === 1 && !remove;
    replace(area, from, to, text, from + (inner ? before.length + size : 0), from + text.length - (inner ? after.length + size : 0));
  };
}

const linePrefix = /^(?:[-*+]|\d+\.|#+|>)\s+/;

/** Starts each selected line with the prefix, or removes it. */
function prefix(make: (index: number) => string, own: RegExp) {
  return (area: HTMLTextAreaElement) => {
    const { value } = area;
    const from = value.lastIndexOf("\n", area.selectionStart - 1) + 1;
    const end = value.indexOf("\n", area.selectionEnd);
    const to = end === -1 ? value.length : end;
    const lines = value.slice(from, to).split("\n");
    const filled = lines.filter((line) => line.trim());
    const remove = filled.length > 0 && filled.every((line) => own.test(line));
    let count = 0;
    let text = lines.map((line) => {
      if (!line.trim() && lines.length > 1) return line;
      const plain = line.replace(linePrefix, "");
      return remove ? plain : make(count++) + plain;
    }).join("\n");
    const length = text.length;
    // Without a blank line in between, the next line would become part of the list.
    if (!remove && /^\n[^\n]/.test(value.slice(to)) && !own.test(value.slice(to + 1))) text += "\n";
    replace(area, from, to, text, lines.length > 1 ? from : from + length, from + length);
  };
}

function link(area: HTMLTextAreaElement) {
  const { selectionStart: from, selectionEnd: to } = area;
  const selected = area.value.slice(from, to).trim();
  const isUrl = /^https?:\/\/\S+$/.test(selected);
  const label = isUrl ? "link text" : selected || "link text";
  const url = isUrl ? selected : "https://";
  // Selects whichever half still has to be filled in.
  const start = isUrl ? from + 1 : from + label.length + 3;
  replace(area, from, to, `[${label}](${url})`, start, start + (isUrl ? label : url).length);
}

const tools: Tool[] = [
  { icon: "bold", label: "Bold", key: "b", run: wrap("**", "bold text") },
  { icon: "italic", label: "Italic", key: "i", run: wrap("_", "italic text") },
  { icon: "strike", label: "Strikethrough", run: wrap("~~", "crossed out text") },
  { icon: "heading", label: "Heading", run: prefix(() => "## ", /^#+\s/) },
  { icon: "bullets", label: "Bulleted list", run: prefix(() => "- ", /^[-*+]\s/) },
  { icon: "numbers", label: "Numbered list", run: prefix((index) => `${index + 1}. `, /^\d+\.\s/) },
  { icon: "quote", label: "Quote", run: prefix(() => "> ", /^>\s/) },
  { icon: "link", label: "Link", key: "k", run: link },
];

/** Enter inside a list starts the next item. On an empty item it ends the list. */
function continueList(event: KeyboardEvent<HTMLTextAreaElement>) {
  const area = event.currentTarget;
  const { selectionStart: at, selectionEnd, value } = area;
  if (event.shiftKey || event.nativeEvent.isComposing || at !== selectionEnd) return;
  const from = value.lastIndexOf("\n", at - 1) + 1;
  const item = /^(\s*)(?:([-*+])|(\d+)\.) (.*)$/.exec(value.slice(from, at));
  if (!item) return;
  event.preventDefault();
  const [, indent, bullet, number, content] = item;
  if (content.trim()) {
    const text = `\n${indent}${bullet ?? `${Number(number) + 1}.`} `;
    replace(area, at, at, text, at + text.length, at + text.length);
  } else {
    replace(area, from, at, "\n", from + 1, from + 1);
  }
}

/** A Markdown box with formatting buttons, for people who don't know Markdown. */
export default function MarkdownEditor({ label, value, placeholder, onChange }: {
  label: string;
  value: string;
  /** Also what the preview shows while the box is empty. */
  placeholder: string;
  onChange: (value: string) => void;
}) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter") return continueList(event);
    const tool = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey
      && tools.find(({ key }) => key === event.key.toLowerCase());
    if (!tool) return;
    event.preventDefault();
    tool.run(event.currentTarget);
  }

  return (
    <div className="markdown-editor">
      <div className="markdown-bar">
        <div className="markdown-tabs" role="group" aria-label={`${label} view`}>
          <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>Raw</button>
          <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>Preview</button>
        </div>
        <div className="markdown-tools" role="group" aria-label="Formatting" hidden={preview}>
          {tools.map(({ icon, label: name, key, run }) => (
            <button key={icon} type="button" aria-label={name} title={key ? `${name} (Ctrl+${key.toUpperCase()})` : name}
              onClick={() => { if (areaRef.current) run(areaRef.current); }}><Icon name={icon} /></button>
          ))}
        </div>
      </div>
      {/* Hidden rather than removed, so undo still works after a look at the preview. */}
      <textarea ref={areaRef} hidden={preview} aria-label={label} rows={5} maxLength={5000} placeholder={placeholder} autoFocus
        value={value} onChange={(event) => onChange(event.target.value)} onKeyDown={onKeyDown} />
      {preview && <div className="markdown-preview"><FormattedText text={value.trim() ? value : placeholder} /></div>}
    </div>
  );
}
