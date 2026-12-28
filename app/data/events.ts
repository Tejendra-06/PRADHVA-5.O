import groupGamesEmblem from "../../public/sport-images/group-games-emblem-3d.webp";
import athleticsEmblem from "../../public/sport-images/athletics-emblem-3d.webp";
import indoorGamesEmblem from "../../public/sport-images/indoor-games-emblem-3d.webp";
import powerliftingEmblem from "../../public/sport-images/powerlifting-emblem-3d.webp";
import staffEventsEmblem from "../../public/sport-images/staff-events-emblem-3d.webp";
import esportsEmblem from "../../public/sport-images/e-sports-emblem-3d.webp";

export const events = [
  { name: "Group games", slug: "group-games", emblem: groupGamesEmblem, groups: [{ title: null, items: ["Cricket", "Football", "Kabaddi", "Volleyball", "Throwball", "Basketball", "Kho-kho"] }] },
  { name: "Athletics", slug: "athletics", emblem: athleticsEmblem, groups: [{ title: "Track Events", items: ["Sprint & Long distance", "Relay"] }, { title: "Field Events", items: ["Long Jump", "Shot put", "Discuss throw", "Javelin throw"] }] },
  { name: "Indoor games", slug: "indoor-games", emblem: indoorGamesEmblem, groups: [{ title: null, items: ["Chess", "Carrom", "Table Tennis", "Badminton : Single", "Badminton : Double", "Badminton : Mixed", "Speed cubing"] }] },
  { name: "Powerlifting", slug: "powerlifting", emblem: powerliftingEmblem, groups: [{ title: null, items: ["Below 66 kg", "66-74", "74-83", "83+", "Powerlifting (Girls)"] }] },
  { name: "Staff events", slug: "staff-events", emblem: staffEventsEmblem, groups: [{ title: null, items: ["Badminton", "Volleyball", "Cricket", "Football", "Athletics"] }] },
  { name: "E-sports", slug: "e-sports", emblem: esportsEmblem, groups: [] },
] as const;

/**
 * Events with a girls' division, by category slug. Listing one here gives it separate Boys and Girls registrations.
 * Moving an event in or out of this list changes its key, so reassign its form in the admin Events page afterwards.
 */
export const girlsEvents: Record<string, readonly string[]> = {
  "group-games": ["Volleyball", "Basketball", "Kho-kho" ],
  "indoor-games" : ["Table Tennis", "Carrom", "Badminton : Single", "Badminton : Double"]
};

/** Events held only for girls, by category slug. They have just a Girls registration. */
const girlsOnlyEvents: Record<string, readonly string[]> = {
  "group-games": ["Throwball"],
};

/** Events entered as a team or pair, by category slug. The rest are solo. Decides which questions the form editor suggests. */
const teamEvents: Record<string, readonly string[]> = {
  "group-games": ["Cricket", "Football", "Kabaddi", "Volleyball", "Throwball", "Basketball", "Kho-kho"],
  "athletics": ["Relay"],
  "indoor-games": ["Badminton : Double", "Badminton : Mixed"],
  "staff-events": ["Volleyball", "Cricket", "Football"],
};

export function isTeamEvent(key: string) {
  const [slug, item] = key.split("/");
  return teamEvents[slug]?.includes(item) ?? false;
}

const divisions = ["Boys", "Girls"] as const;

/** Identifies one event (and division) in the database. Renaming an event unlinks its form. */
export function eventKey(slug: string, item: string, division: string | null) {
  return [slug, item, division].filter(Boolean).join("/");
}

/** The separately registerable versions of an event: Boys and Girls, or just one. */
export function eventVariants(slug: string, item: string) {
  if (girlsOnlyEvents[slug]?.includes(item)) return [{ item, division: "Girls", key: eventKey(slug, item, "Girls") }];
  const split = girlsEvents[slug]?.includes(item);
  return (split ? divisions : [null]).map((division) => ({ item, division, key: eventKey(slug, item, division) }));
}

/** Every valid event key with a readable name. */
export const eventLabels = new Map<string, string>(
  events.flatMap((category) =>
    category.groups.flatMap((group) =>
      group.items.flatMap((item) =>
        eventVariants(category.slug, item).map(({ division, key }) => [
          key,
          `${category.name}: ${item}${division ? ` (${division})` : ""}`,
        ] as const),
      ),
    ),
  ),
);

const isBadminton = (item: string) => item.startsWith("Badminton");

/**
 * The most events one person may enter from a set, counted across their forms: by sign-in email and by roll number.
 * `items` narrows a set to some of its events. An event belongs to the first set that has it.
 */
const eventLimits: { name: string; max: number; slug: string; group: string | null; items?: (item: string) => boolean }[] = [
  { name: "group games", max: 3, slug: "group-games", group: null },
  { name: "field events", max: 2, slug: "athletics", group: "Field Events" },
  { name: "Badminton events", max: 2, slug: "indoor-games", group: null, items: isBadminton },
  { name: "indoor games other than Badminton", max: 2, slug: "indoor-games", group: null, items: (item) => !isBadminton(item) },
];

/** The limit an event falls under, with every event key it covers, or null. */
export function eventLimitFor(key: string) {
  for (const limit of eventLimits) {
    const category = events.find(({ slug }) => slug === limit.slug);
    const keys = (category?.groups ?? [])
      .filter((group) => limit.group === null || group.title === limit.group)
      .flatMap((group) => group.items.filter((item) => limit.items?.(item) ?? true)
        .flatMap((item) => eventVariants(limit.slug, item).map((variant) => variant.key)));
    if (keys.includes(key)) return { name: limit.name, max: limit.max, keys };
  }
  return null;
}
