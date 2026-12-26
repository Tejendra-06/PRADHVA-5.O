import type { CSSProperties } from "react";
import { tabs } from "./data/navigation";
import { sportIcons } from "./data/visuals";

const backdropItems = tabs.map((_, sectionIndex) =>
  Array.from({ length: 15 }, (_, index) => {
    let seed = (sectionIndex + 1) * 104729 + (index + 1) * 15485863;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0x100000000;
    };

    return {
      icon: sportIcons[(sectionIndex * 3 + index * 7) % sportIcons.length],
      x: (index % 6 + .1 + random() * .8) * (100 / 6),
      y: (Math.floor(index / 6) + .1 + random() * .8) * 20,
      size: 24 + random() * 20,
      angle: random() * 100 - 50,
    };
  }),
);

/** Faint sport icons scattered behind a section. Each index gives its own arrangement. */
export default function SportBackdrop({ sectionIndex }: { sectionIndex: number }) {
  return (
    <div className="sport-backdrop" aria-hidden="true">
      {backdropItems[sectionIndex].map((item, index) => {
        const image = `url("/sport-icons/${item.icon}")`;

        return (
          <span
            key={index}
            className="sport-backdrop-icon"
            style={{
              left: `${item.x}%`,
              top: `${item.y}%`,
              "--icon-size": `${item.size}px`,
              "--icon-angle": `${item.angle}deg`,
              maskImage: image,
              WebkitMaskImage: image,
            } as CSSProperties}
          />
        );
      })}
    </div>
  );
}
