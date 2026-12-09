"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ChevronDown, Download, FileText, Loader2, Mail, Send, Share2, X } from "lucide-react";
import { emailLesson } from "@/app/(app)/lesson-email-actions";
import { Alert, Button, Field, Input, Textarea, buttonClass, cn } from "@/components/ui";

function exportUrl(lessonId: string, format: "pdf" | "word", options?: string[], view = false) {
  const p = new URLSearchParams({ format });
  if (options) p.set("med", options.join(","));
  if (view) p.set("visa", "1");
  return `/api/lektioner/${lessonId}/ladda-ner?${p}`;
}

/** "Ladda ned" med val mellan PDF (samma stil som A4-utskriften) och Word (redigerbar). */
export function DownloadMenu({ lessonId, options, size }: { lessonId: string; options?: string[]; size?: "sm" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <Button type="button" variant="secondary" size={size} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Download className="size-4" /> Ladda ned <ChevronDown className="size-3.5 opacity-60" />
      </Button>
      {open && (
        <div className="absolute right-0 z-30 mt-1.5 w-64 overflow-hidden rounded-xl bg-white p-1 shadow-lg ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
          <MenuLink href={exportUrl(lessonId, "pdf", options)} onClick={() => setOpen(false)} title="PDF" text="Ser ut som utskriften. Filerna går att klicka på." />
          <MenuLink href={exportUrl(lessonId, "word", options)} onClick={() => setOpen(false)} title="Word (.docx)" text="Om du vill ändra i texten." />
        </div>
      )}
    </div>
  );
}

function MenuLink({ href, title, text, onClick }: { href: string; title: string; text: string; onClick: () => void }) {
  return (
    <a href={href} download onClick={onClick} className="flex gap-2.5 rounded-lg px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800">
      <FileText className="mt-0.5 size-4 shrink-0 text-accent-600 dark:text-accent-400" />
      <span>
        <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">{title}</span>
        <span className="block text-xs text-slate-500 dark:text-slate-400">{text}</span>
      </span>
    </a>
  );
}

/**
 * "Mejla": skickar lektionen med PDF:en bifogad direkt från appen (om mejltjänsten är påslagen),
 * eller öppnar lärarens eget mejlprogram med PDF:en (dela-menyn där den finns, annars nedladdning och mejllänk).
 */
export function EmailButton({
  lessonId,
  title,
  options,
  canSend,
  size,
}: {
  lessonId: string;
  title: string;
  options?: string[];
  canSend: boolean;
  size?: "sm";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="secondary" size={size} onClick={() => setOpen(true)}>
        <Mail className="size-4" /> Mejla
      </Button>
      {open && <EmailDialog lessonId={lessonId} title={title} options={options} canSend={canSend} onClose={() => setOpen(false)} />}
    </>
  );
}

function EmailDialog({
  lessonId,
  title,
  options,
  canSend,
  onClose,
}: {
  lessonId: string;
  title: string;
  options?: string[];
  canSend: boolean;
  onClose: () => void;
}) {
  const [to, setTo] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string[] | null>(null);
  const [sending, start] = useTransition();
  const [opening, setOpening] = useState(false);
  const [mailNote, setMailNote] = useState<string | null>(null);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);

  function send() {
    setError(null);
    start(async () => {
      const res = await emailLesson(lessonId, { to, message, options: (options ?? ["kursplan", "filer"]).join(",") });
      if (res.error) setError(res.error);
      else setSent(res.sentTo ?? []);
    });
  }

  async function openInMailApp() {
    setError(null);
    setOpening(true);
    try {
      const res = await fetch(exportUrl(lessonId, "pdf", options));
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const name = decodeURIComponent(res.headers.get("Content-Disposition")?.match(/filename\*=UTF-8''([^;]+)/)?.[1] ?? "Lektion.pdf");
      const file = new File([blob], name, { type: "application/pdf" });
      const subject = `Lektion: ${title}`;
      const body = `${message ? `${message}\n\n` : ""}Lektionsplaneringen finns i den bifogade PDF:en. Klicka på filerna i PDF:en för att öppna eller ladda ned dem.`;
      // Dela-menyn (Windows, Mac, mobil) lägger PDF:en direkt i ett nytt mejl i t.ex. Outlook eller Mail.
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: subject, text: body });
          onClose();
          return;
        } catch (e) {
          if ((e as Error).name === "AbortError") return;
        }
      }
      // Annars: ladda ner PDF:en och öppna ett nytt mejl där läraren bifogar den.
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      const recipients = to.split(/[\s,;]+/).filter(Boolean).join(",");
      window.location.href = `mailto:${encodeURIComponent(recipients).replace(/%2C/g, ",").replace(/%40/g, "@")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setMailNote(`PDF:en har laddats ner som "${name}". Bifoga den i mejlet som öppnades (dra in den från Hämtade filer).`);
    } catch {
      setError("Kunde inte skapa PDF:en. Försök igen.");
    } finally {
      setOpening(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center print:hidden" role="dialog" aria-modal="true" aria-labelledby="email-title">
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="email-title" className="font-semibold text-slate-900 dark:text-slate-100">Mejla lektionen</h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Lektionen skickas som en PDF, i samma stil som utskriften. Filerna i den går att klicka på.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Stäng">
            <X className="size-5" />
          </button>
        </div>

        {sent ? (
          <div className="space-y-4">
            <Alert tone="success">Skickat till {sent.join(", ")}.</Alert>
            <div className="flex justify-end"><Button type="button" onClick={onClose}>Klar</Button></div>
          </div>
        ) : (
          <div className="space-y-4">
            <Field label="Till" htmlFor="email-to" hint="Flera adresser? Skilj dem med komma.">
              <Input id="email-to" type="text" inputMode="email" autoComplete="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="namn@skola.se" autoFocus />
            </Field>
            <Field label="Meddelande (valfritt)" htmlFor="email-message">
              <Textarea id="email-message" value={message} onChange={(e) => setMessage(e.target.value)} className="min-h-20" placeholder="Hej! Här är planeringen för lektionen…" />
            </Field>
            {error && <Alert>{error}</Alert>}
            {mailNote && <Alert tone="info">{mailNote}</Alert>}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => void openInMailApp()}
                disabled={opening}
                className={cn(buttonClass({ variant: canSend ? "ghost" : "primary" }), "justify-center")}
              >
                {opening ? <Loader2 className="size-4 animate-spin" /> : <Share2 className="size-4" />} Öppna i mitt mejlprogram
              </button>
              {canSend && (
                <Button type="button" onClick={send} disabled={sending || !to.trim()} className="justify-center">
                  {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} {sending ? "Skickar…" : "Skicka"}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
