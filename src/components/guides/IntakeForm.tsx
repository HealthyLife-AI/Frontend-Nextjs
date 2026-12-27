import Image from "next/image";
import type { ReactNode } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { SITE_URL } from "@/lib/siteUrl";

type Fields = { title: string; fields: string[] };
type Choices = { title: string; choices: string[]; other?: string; hint?: string };

/** The texts of the form, under "guides.intake.form" in the messages. */
type Form = {
  clinic: string;
  nutritionist: string;
  private: string;
  first: {
    title: string;
    person: Fields;
    goal: Fields & Choices;
    body: Fields;
    activity: Choices;
    conditions: Choices;
    medications: { title: string; columns: string[] };
    allergies: Choices;
    day: { title: string; columns: string[]; meals: string[] };
    habits: Fields;
    plan: Fields & { notes: string };
  };
  followUp: { title: string; fields: string[]; columns: string[] };
};

const MEDICATION_ROWS = 3;
const VISIT_ROWS = 20;

/**
 * The intake form of the "nutrition-intake-form" guide: a first-visit page and a
 * follow-up page, with the fields a client's record has in the product. On
 * screen it is a preview; printed, each part fills one A4 sheet, and that print
 * is the PDF (scripts/guide-files.ts).
 */
export async function IntakeForm() {
  const t = await getTranslations("guides.intake");
  const { first, followUp, ...form } = t.raw("form") as Form;

  return (
    <div className="flex flex-col gap-6 text-sm leading-6 text-ink print:gap-0">
      <Sheet title={first.title} form={form}>
        <Box title={first.person.title} className="md:col-span-2">
          <Blanks labels={first.person.fields} className="md:grid-cols-3 print:grid-cols-3" wideFirst />
        </Box>
        <Box title={first.goal.title}>
          <Ticks {...first.goal} className="grid-cols-2" />
          <Blanks labels={first.goal.fields} className="mt-2" />
        </Box>
        <Box title={first.body.title}>
          <Blanks labels={first.body.fields} />
        </Box>
        <Box title={first.activity.title} className="md:col-span-2">
          <Ticks {...first.activity} className="grid-cols-2 sm:grid-cols-5 print:grid-cols-5" />
        </Box>
        <Box title={first.conditions.title}>
          <Ticks {...first.conditions} className="grid-cols-2" />
        </Box>
        <Box title={first.allergies.title} hint={first.allergies.hint}>
          <Ticks {...first.allergies} className="grid-cols-2" />
        </Box>
        <Box title={first.medications.title} className="md:col-span-2">
          <Lines columns={first.medications.columns} rows={Array(MEDICATION_ROWS).fill("")} />
        </Box>
        <Box title={first.day.title} className="md:col-span-2">
          <Lines columns={first.day.columns} rows={first.day.meals} widths={["18%", "12%"]} />
        </Box>
        <Box title={first.habits.title}>
          <Blanks labels={first.habits.fields.slice(0, 2)} />
          <Blanks labels={first.habits.fields.slice(2)} className="mt-0.5 grid-cols-2" />
        </Box>
        <Box title={first.plan.title}>
          <Blanks labels={first.plan.fields} className="grid-cols-2" />
          <Blanks labels={[first.plan.notes, ""]} className="mt-2" />
        </Box>
      </Sheet>

      <Sheet title={followUp.title} form={form} className="print:break-before-page">
        <div className="md:col-span-2">
          <Blanks labels={followUp.fields} className="md:grid-cols-3 print:grid-cols-3" />
        </div>
        <div className="md:col-span-2">
          <Lines columns={followUp.columns} rows={Array(VISIT_ROWS).fill("")} widths={["13%", "10%", "10%", "11%"]} tall />
        </div>
      </Sheet>
    </div>
  );
}

async function Sheet({ title, form, className = "", children }: { title: string; form: Pick<Form, "clinic" | "nutritionist" | "private">; className?: string; children: ReactNode }) {
  const home = `${SITE_URL}/${await getLocale()}`;

  return (
    <section className={`rounded-panel border border-border bg-card p-4 sm:p-6 print:rounded-none print:border-0 print:p-px ${className}`}>
      <header className="mb-3 flex items-center justify-between gap-6">
        <div className="min-w-0 flex-1">
          <h3 className="text-xl font-extrabold text-ink">{title}</h3>
          <Blanks labels={[form.clinic, form.nutritionist]} className="mt-1 sm:grid-cols-2 print:grid-cols-2" />
        </div>
        <Image src="/home/logo.webp" alt="" width={128} height={64} className="h-auto w-24 shrink-0" />
      </header>
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 print:grid-cols-2">{children}</div>
      <p className="mt-2.5 flex flex-wrap justify-between gap-x-4 text-xs text-ink-muted">
        <span>{form.private}</span>
        {/* For the PDF, where it can be pressed; the preview on the page skips it. */}
        <a href={home} dir="ltr" tabIndex={-1}>{new URL(home).host}</a>
      </p>
    </section>
  );
}

function Box({ title, hint, className = "", children }: { title: string; hint?: string; className?: string; children: ReactNode }) {
  return (
    <section className={`rounded-card border border-border px-3 py-2 ${className}`}>
      <h4 className="font-bold text-mkt-teal-deep">{title}</h4>
      {hint && <p className="text-xs leading-5 text-ink-muted">{hint}</p>}
      <div className="mt-1">{children}</div>
    </section>
  );
}

/** A dotted line to write on, after each label. */
function Blanks({ labels, className = "", wideFirst }: { labels: string[]; className?: string; wideFirst?: boolean }) {
  return (
    <ul className={`grid gap-x-5 gap-y-0.5 ${className}`}>
      {labels.map((label, i) => (
        <li key={`${label}-${i}`} className={`flex items-end gap-2 ${wideFirst && i === 0 ? "md:col-span-2 print:col-span-2" : ""}`}>
          {label && <span className="shrink-0">{label}</span>}
          <span aria-hidden="true" className="mb-1.5 h-5 min-w-0 flex-1 border-b border-dotted border-ink-muted" />
        </li>
      ))}
    </ul>
  );
}

function Ticks({ choices, other, className = "" }: Choices & { className?: string }) {
  const square = <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rounded-[3px] border border-ink-muted" />;

  return (
    <ul className={`grid gap-x-4 gap-y-0.5 ${className}`}>
      {choices.map((choice) => (
        <li key={choice} className="flex items-center gap-2">
          {square}
          {choice}
        </li>
      ))}
      {other && (
        <li className="flex items-center gap-2">
          {square}
          {other}
          <span aria-hidden="true" className="h-4 min-w-0 flex-1 self-start border-b border-dotted border-ink-muted" />
        </li>
      )}
    </ul>
  );
}

/** A table of empty rows; `rows` holds what is already printed in the first column. */
function Lines({ columns, rows, widths = [], tall }: { columns: string[]; rows: string[]; widths?: string[]; tall?: boolean }) {
  return (
    <table className="w-full table-fixed border-collapse text-start">
      <thead>
        <tr>
          {columns.map((column, i) => (
            <th key={column} scope="col" style={{ width: widths[i] }} className="border border-border bg-mkt-mint-bg px-2 py-0.5 text-start text-xs font-bold leading-5">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((label, i) => (
          <tr key={i} className={tall ? "h-13" : "h-7"}>
            {columns.map((column, cell) => (
              <td key={column} className="border border-border px-2 text-xs">
                {cell === 0 && label}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
