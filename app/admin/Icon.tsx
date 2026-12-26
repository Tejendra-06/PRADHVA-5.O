const paths = {
  back: "M19 12H5M11 18l-6-6 6-6",
  bold: "M7 4h6a4 4 0 0 1 0 8H7zM7 12h7a4 4 0 0 1 0 8H7z",
  bullets: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  chevron: "M6 9l6 6 6-6",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  down: "M12 5v14M6 13l6 6 6-6",
  download: "M12 4v11M7 10l5 5 5-5M4 20h16",
  edit: "M4 20h4L19.5 8.5l-4-4L4 16zM13 7l4 4",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  form: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4",
  grip: "M5 9h14M5 15h14",
  heading: "M6 4v16M18 4v16M6 12h12",
  italic: "M10 4h8M6 20h8M14 4l-4 16",
  link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  more: "M12 5h.01M12 12h.01M12 19h.01",
  numbers: "M10 6h10M10 12h10M10 18h10M4 4.500L5.500 4v5M4 15h2.500L4 19.500h2.500",
  plus: "M12 5v14M5 12h14",
  quote: "M5 5v14M10 8h10M10 12h10M10 16h6",
  strike: "M4 12h16M17 7c-.8-2-2.600-3-5-3-3 0-5 1.500-5 4 0 1 .4 1.800 1 2.500M7 17c.8 2 2.600 3 5 3 3 0 5-1.500 5-4 0-.7-.1-1.200-.4-1.700",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
  unlink: "M9.5 14.5l5-5M10.5 6.5l1.5-1.500a4 4 0 0 1 6 6L16.500 12.500M13.500 17.500L12 19a4 4 0 0 1-6-6l1.500-1.500M4 4l16 16",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 3.5-6 8-6s8 2 8 6",
  up: "M12 19V5M6 11l6-6 6 6",
} as const;

export type IconName = keyof typeof paths;

/** Decorative: the button around it carries the label. */
export default function Icon({ name }: { name: IconName }) {
  return (
    <svg className="tool-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === "more" ? 3 : 1.8}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
