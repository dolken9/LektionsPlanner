/**
 * Ämneskategorier och färger för schemat. Används både på servern och i webbläsaren.
 * Rubrikerna i Skola24 skrivs olika på olika skolor ("MA", "Matematik", "MA 7A"),
 * så kategorin gissas från förkortningar och ord i rubriken.
 */

export type SubjectCategory =
  | "matte"
  | "svenska"
  | "engelska"
  | "sprak"
  | "no"
  | "so"
  | "idrott"
  | "bild"
  | "musik"
  | "slojd"
  | "hkk"
  | "teknik"
  | "ovrigt";

type Style = { label: string; card: string; bar: string; chip: string; chipActive: string };

/** Fasta Tailwind-klasser (måste stå utskrivna för att Tailwind ska hitta dem). */
export const CATEGORY_STYLES: Record<SubjectCategory, Style> = {
  matte: {
    label: "Matematik",
    card: "bg-sky-50 dark:bg-sky-500/10 ring-sky-200 dark:ring-sky-500/30",
    bar: "bg-sky-500",
    chip: "text-sky-700 dark:text-sky-300 ring-sky-200 dark:ring-sky-500/40 hover:bg-sky-50 dark:hover:bg-sky-500/10",
    chipActive: "bg-sky-600 text-white ring-sky-600 dark:bg-sky-500 dark:ring-sky-500",
  },
  svenska: {
    label: "Svenska",
    card: "bg-rose-50 dark:bg-rose-500/10 ring-rose-200 dark:ring-rose-500/30",
    bar: "bg-rose-500",
    chip: "text-rose-700 dark:text-rose-300 ring-rose-200 dark:ring-rose-500/40 hover:bg-rose-50 dark:hover:bg-rose-500/10",
    chipActive: "bg-rose-600 text-white ring-rose-600 dark:bg-rose-500 dark:ring-rose-500",
  },
  engelska: {
    label: "Engelska",
    card: "bg-violet-50 dark:bg-violet-500/10 ring-violet-200 dark:ring-violet-500/30",
    bar: "bg-violet-500",
    chip: "text-violet-700 dark:text-violet-300 ring-violet-200 dark:ring-violet-500/40 hover:bg-violet-50 dark:hover:bg-violet-500/10",
    chipActive: "bg-violet-600 text-white ring-violet-600 dark:bg-violet-500 dark:ring-violet-500",
  },
  sprak: {
    label: "Moderna språk",
    card: "bg-fuchsia-50 dark:bg-fuchsia-500/10 ring-fuchsia-200 dark:ring-fuchsia-500/30",
    bar: "bg-fuchsia-500",
    chip: "text-fuchsia-700 dark:text-fuchsia-300 ring-fuchsia-200 dark:ring-fuchsia-500/40 hover:bg-fuchsia-50 dark:hover:bg-fuchsia-500/10",
    chipActive: "bg-fuchsia-600 text-white ring-fuchsia-600 dark:bg-fuchsia-500 dark:ring-fuchsia-500",
  },
  no: {
    label: "NO",
    card: "bg-emerald-50 dark:bg-emerald-500/10 ring-emerald-200 dark:ring-emerald-500/30",
    bar: "bg-emerald-500",
    chip: "text-emerald-700 dark:text-emerald-300 ring-emerald-200 dark:ring-emerald-500/40 hover:bg-emerald-50 dark:hover:bg-emerald-500/10",
    chipActive: "bg-emerald-600 text-white ring-emerald-600 dark:bg-emerald-500 dark:ring-emerald-500",
  },
  so: {
    label: "SO",
    card: "bg-amber-50 dark:bg-amber-500/10 ring-amber-200 dark:ring-amber-500/30",
    bar: "bg-amber-500",
    chip: "text-amber-800 dark:text-amber-200 ring-amber-200 dark:ring-amber-500/40 hover:bg-amber-50 dark:hover:bg-amber-500/10",
    chipActive: "bg-amber-500 text-white ring-amber-500 dark:bg-amber-500 dark:ring-amber-500",
  },
  idrott: {
    label: "Idrott",
    card: "bg-orange-50 dark:bg-orange-500/10 ring-orange-200 dark:ring-orange-500/30",
    bar: "bg-orange-500",
    chip: "text-orange-700 dark:text-orange-300 ring-orange-200 dark:ring-orange-500/40 hover:bg-orange-50 dark:hover:bg-orange-500/10",
    chipActive: "bg-orange-600 text-white ring-orange-600 dark:bg-orange-500 dark:ring-orange-500",
  },
  bild: {
    label: "Bild",
    card: "bg-pink-50 dark:bg-pink-500/10 ring-pink-200 dark:ring-pink-500/30",
    bar: "bg-pink-500",
    chip: "text-pink-700 dark:text-pink-300 ring-pink-200 dark:ring-pink-500/40 hover:bg-pink-50 dark:hover:bg-pink-500/10",
    chipActive: "bg-pink-600 text-white ring-pink-600 dark:bg-pink-500 dark:ring-pink-500",
  },
  musik: {
    label: "Musik",
    card: "bg-purple-50 dark:bg-purple-500/10 ring-purple-200 dark:ring-purple-500/30",
    bar: "bg-purple-500",
    chip: "text-purple-700 dark:text-purple-300 ring-purple-200 dark:ring-purple-500/40 hover:bg-purple-50 dark:hover:bg-purple-500/10",
    chipActive: "bg-purple-600 text-white ring-purple-600 dark:bg-purple-500 dark:ring-purple-500",
  },
  slojd: {
    label: "Slöjd",
    card: "bg-yellow-50 dark:bg-yellow-500/10 ring-yellow-200 dark:ring-yellow-500/30",
    bar: "bg-yellow-500",
    chip: "text-yellow-800 dark:text-yellow-200 ring-yellow-200 dark:ring-yellow-500/40 hover:bg-yellow-50 dark:hover:bg-yellow-500/10",
    chipActive: "bg-yellow-500 text-white ring-yellow-500 dark:bg-yellow-500 dark:ring-yellow-500",
  },
  hkk: {
    label: "Hem- och konsumentkunskap",
    card: "bg-lime-50 dark:bg-lime-500/10 ring-lime-200 dark:ring-lime-500/30",
    bar: "bg-lime-500",
    chip: "text-lime-800 dark:text-lime-200 ring-lime-200 dark:ring-lime-500/40 hover:bg-lime-50 dark:hover:bg-lime-500/10",
    chipActive: "bg-lime-600 text-white ring-lime-600 dark:bg-lime-500 dark:ring-lime-500",
  },
  teknik: {
    label: "Teknik",
    card: "bg-cyan-50 dark:bg-cyan-500/10 ring-cyan-200 dark:ring-cyan-500/30",
    bar: "bg-cyan-500",
    chip: "text-cyan-700 dark:text-cyan-300 ring-cyan-200 dark:ring-cyan-500/40 hover:bg-cyan-50 dark:hover:bg-cyan-500/10",
    chipActive: "bg-cyan-600 text-white ring-cyan-600 dark:bg-cyan-500 dark:ring-cyan-500",
  },
  ovrigt: {
    label: "Övrigt",
    card: "bg-slate-50 dark:bg-slate-800/60 ring-slate-200 dark:ring-slate-700",
    bar: "bg-slate-400",
    chip: "text-slate-700 dark:text-slate-300 ring-slate-200 dark:ring-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800",
    chipActive: "bg-slate-700 text-white ring-slate-700 dark:bg-slate-500 dark:ring-slate-500",
  },
};

export const CATEGORY_ORDER: SubjectCategory[] = [
  "matte", "svenska", "engelska", "sprak", "no", "so", "teknik", "idrott", "bild", "musik", "slojd", "hkk", "ovrigt",
];

/** Ord och förkortningar som pekar ut en kategori. Prövas mot rubrikens första ord och mot hela rubriken. */
const RULES: [SubjectCategory, RegExp][] = [
  ["sprak", /^(m1|m2|ml|mlspr|mod|modersm[a-zåäö]*|moderna[a-zåäö]*|spr[a-zåäö]*val|spr[aå]k[a-zåäö]*|sp|spa|spanska|ty|tys|tyska|fr|fra|franska|kinesiska|arabiska|italienska|teckenspr[a-zåäö]*|ita|ara|kin)$/],
  ["matte", /^(ma|mat|matte|matematik)$/],
  ["svenska", /^(sv|sve|sva|svenska|sv2)$/],
  ["engelska", /^(en|eng|engelska)$/],
  ["no", /^(no|bi|bio|biologi|fy|fys|fysik|ke|kem|kemi)$/],
  ["so", /^(so|hi|his|historia|ge|geo|geografi|re|rel|religion|religionskunskap|sh|sam|samh[a-zåäö]*)$/],
  ["teknik", /^(tk|te|tek|teknik)$/],
  ["idrott", /^(id|idh|idr|idrott[a-zåäö]*)$/],
  ["bild", /^(bl|bd|bi?ld|bild)$/],
  ["musik", /^(mu|mus|musik)$/],
  ["slojd", /^(sl|slj|sl[oö]jd|ts|tx|textil[a-zåäö]*|tr[aä][a-zåäö]*)$/],
  ["hkk", /^(hk|hkk|hemkunskap|hem)$/],
];

/** Gissar ämneskategori från en schemarubrik, t.ex. "MA 7A" → matte, "Spanska" → sprak. */
export function categoryOf(title: string): SubjectCategory {
  const words = title.toLowerCase().split(/[^a-zåäö0-9]+/).filter(Boolean);
  for (const w of words.slice(0, 2)) {
    const hit = RULES.find(([, re]) => re.test(w));
    if (hit) return hit[0];
  }
  return "ovrigt";
}

export function categoryStyle(title: string) {
  return CATEGORY_STYLES[categoryOf(title)];
}
