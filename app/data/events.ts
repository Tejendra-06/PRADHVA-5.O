import groupGamesEmblem from "../../public/sport-images/group-games-emblem.png";
import athleticsEmblem from "../../public/sport-images/athletics-emblem.png";
import indoorGamesEmblem from "../../public/sport-images/indoor-games-emblem.png";
import powerliftingEmblem from "../../public/sport-images/powerlifting-emblem.png";
import staffEventsEmblem from "../../public/sport-images/staff-events-emblem.png";
import esportsEmblem from "../../public/sport-images/e-sports-emblem.png";

export const events = [
  { name: "Group games", emblem: groupGamesEmblem },
  { name: "Athletics", emblem: athleticsEmblem },
  { name: "Indoor games", emblem: indoorGamesEmblem },
  { name: "Powerlifting", emblem: powerliftingEmblem },
  { name: "Staff events", emblem: staffEventsEmblem },
  { name: "E-sports", emblem: esportsEmblem },
] as const;

