import groupGamesEmblem from "../../public/sport-images/group-games-emblem.png";
import athleticsEmblem from "../../public/sport-images/athletics-emblem.png";
import indoorGamesEmblem from "../../public/sport-images/indoor-games-emblem.png";
import powerliftingEmblem from "../../public/sport-images/powerlifting-emblem.png";
import staffEventsEmblem from "../../public/sport-images/staff-events-emblem.png";
import esportsEmblem from "../../public/sport-images/e-sports-emblem.png";

export const events = [
  { name: "Group games", slug: "group-games", emblem: groupGamesEmblem, groups: [{ title: null, items: ["Cricket", "Football", "Kabaddi", "Volleyball", "Throwball", "Basketball", "Kho-kho"] }] },
  { name: "Athletics", slug: "athletics", emblem: athleticsEmblem, groups: [{ title: "Track Events", items: ["Sprint", "Long distance running", "Relay"] }, { title: "Field Events", items: ["Long Jump", "Shot put", "Discuss throw", "Javelin throw"] }] },
  { name: "Indoor games", slug: "indoor-games", emblem: indoorGamesEmblem, groups: [{ title: null, items: ["Chess", "Carrom", "Table Tennis", "Badminton : Single", "Badminton : Double", "Powerlifting"] }] },
  { name: "Powerlifting", slug: "powerlifting", emblem: powerliftingEmblem, groups: [{ title: null, items: ["Below 66 kg", "74-83", "83+"] }] },
  { name: "Staff events", slug: "staff-events", emblem: staffEventsEmblem, groups: [{ title: null, items: ["Badminton", "Volleyball", "Cricket", "Football", "Athletics"] }] },
  { name: "E-sports", slug: "e-sports", emblem: esportsEmblem, groups: [] },
] as const;

export const boysOnlyEvents: Record<string, readonly string[]> = {
  "group-games": ["Cricket", "Football", "Kabaddi"],
};

