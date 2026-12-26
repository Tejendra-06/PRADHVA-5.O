import { isAdmin } from "../../../../../lib/auth";
import { getFormByEditKey, listAllResponses } from "../../../../../lib/forms";
import { responseTable } from "../../../../../lib/sheets";

function cell(value: string) {
  // Answers come from the public. A leading quote stops spreadsheets running them as formulas.
  const isPhoneOrNumber = /^[+-]?\d[\d\s.-]*$/.test(value);
  const safe = /^[=+\-@\t\r]/.test(value) && !isPhoneOrNumber ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return new Response("Admin mode is locked. Unlock it at /admin first.", { status: 401 });
  const form = await getFormByEditKey((await params).id);
  if (!form) return new Response("Form not found.", { status: 404 });

  const rows = responseTable(form, await listAllResponses(form.id));
  const fileName = form.title.replace(/[^\w-]+/g, "-").slice(0, 80);

  // The byte order mark makes Excel read the file as UTF-8.
  return new Response(`\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}-responses.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
