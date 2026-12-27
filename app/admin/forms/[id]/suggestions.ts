import { isTeamEvent } from "../../../data/events";
import { houses } from "../../../data/houses";
import { newColumn, type Question } from "../../../lib/questions";

export type SuggestionGroup = { group: string; questions: (Partial<Question> & { title: string })[] };

/** Common questions to add with one click: only those the form's events need, or all while it has no event. */
export function suggestionsFor(eventKeys: string[]): SuggestionGroup[] {
  const any = eventKeys.length === 0;
  const solo = any || eventKeys.some((key) => !isTeamEvent(key));
  const team = any || eventKeys.some(isTeamEvent);
  // Staff have no roll number or house.
  const students = any || eventKeys.some((key) => !key.startsWith("staff-events/"));

  const groups: SuggestionGroup[] = [];
  if (students) {
    groups.push({ group: "Common", questions: [{ title: "House", type: "choice", options: houses.map((house) => house.name) }] });
  }
  if (solo) {
    groups.push({ group: "Solo", questions: [
      { title: "Name", type: "short" },
      ...(students ? [{ title: "Roll no", type: "short", format: "roll", unique: true } as const] : []),
      { title: "Mobile Number", type: "short", format: "phone", unique: true },
    ] });
  }
  if (team) {
    groups.push({ group: "Team", questions: [
      { title: "Captain Name", type: "short" },
      ...(students ? [{ title: "Captain Roll No", type: "short", format: "roll", unique: true } as const] : []),
      { title: "Captain Mobile Number", type: "short", format: "phone", unique: true },
      { title: "Team players", type: "table", columns: [newColumn("Name"), ...(students ? [{ ...newColumn("Roll no"), format: "roll", unique: true } as const] : [])] },
    ] });
  }
  return groups;
}
