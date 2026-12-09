"use client";

import { createElement, useCallback, useEffect, useRef, useState, useTransition, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  ExternalLink,
  File as FileIcon,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  FileAudio,
  Maximize2,
  Minimize2,
  Paperclip,
  Presentation,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  ATTACHMENT_BUCKET,
  MAX_ATTACHMENT_BYTES,
  MAX_FILES_PER_UPLOAD,
  extension,
  formatBytes,
  previewKind,
  safeStorageName,
  downloadUrl,
  type AttachmentParent,
  type LessonSection,
  type AttachmentView,
} from "@/lib/attachments";
import { deleteAttachment, registerAttachments } from "@/app/(app)/attachment-actions";
import { Alert, Button, cn } from "@/components/ui";

function FileTypeIcon({ file, className }: { file: AttachmentView; className?: string }) {
  return createElement(iconFor(file), { className });
}

function iconFor(f: AttachmentView) {
  const kind = previewKind(f.name, f.mimeType);
  const ext = extension(f.name);
  if (kind === "image") return FileImage;
  if (kind === "video") return FileVideo;
  if (kind === "audio") return FileAudio;
  if (["ppt", "pptx", "pps", "ppsx", "odp", "key"].includes(ext)) return Presentation;
  if (["xls", "xlsx", "ods", "csv"].includes(ext)) return FileSpreadsheet;
  if (kind === "pdf" || kind === "text" || kind === "office") return FileText;
  return FileIcon;
}

/** Lista med filer, uppladdning (knapp eller dra och släpp) och förhandsgranskning. */
export function Attachments({
  parent,
  userId,
  files,
  emptyText = "Inga filer ännu.",
  readOnly = false,
  stageName,
  section,
  compact = false,
}: {
  parent?: AttachmentParent;
  /** Rutan i lektionen som filerna hör till (t.ex. Material eller Läxa). */
  section?: LessonSection;
  /** Liten variant under en textruta: ingen tom-text och en diskret knapp. */
  compact?: boolean;
  /**
   * För en planering som inte är sparad än: filerna laddas upp direkt men kopplas till planeringen
   * först när formuläret sparas. Uppgifterna skickas med formuläret i ett dolt fält med det här namnet.
   */
  stageName?: string;
  userId?: string;
  files: AttachmentView[];
  emptyText?: string;
  readOnly?: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [open, setOpen] = useState<AttachmentView | null>(null);
  const [staged, setStaged] = useState<StagedFile[]>([]);
  const canUpload = !readOnly && !!userId && (!!parent || !!stageName);

  async function upload(list: FileList | File[]) {
    if (!canUpload) return;
    const all = [...list];
    setError(null);
    if (!all.length) return;
    if (all.length > MAX_FILES_PER_UPLOAD) {
      setError(`Du kan ladda upp högst ${MAX_FILES_PER_UPLOAD} filer åt gången.`);
      return;
    }
    const tooBig = all.filter((f) => f.size > MAX_ATTACHMENT_BYTES);
    if (tooBig.length) {
      setError(`${tooBig.map((f) => f.name).join(", ")} är större än 50 MB.`);
      return;
    }
    const supabase = createClient();
    const done: StagedFile[] = [];
    const failed: string[] = [];
    for (const [i, file] of all.entries()) {
      setUploading(all.length > 1 ? `Laddar upp ${i + 1} av ${all.length}…` : `Laddar upp ${file.name}…`);
      const path = `${userId}/${crypto.randomUUID()}/${safeStorageName(file.name)}`;
      const { error: upErr } = await supabase.storage
        .from(ATTACHMENT_BUCKET)
        .upload(path, file, { contentType: file.type || undefined, upsert: false });
      if (upErr) failed.push(file.name);
      else done.push({ path, name: file.name, mimeType: file.type || null, size: file.size, section: section ?? null });
    }
    if (done.length && parent) {
      setUploading("Sparar…");
      const res = await registerAttachments(parent, done, section);
      if (res.error) setError(res.error);
    } else if (done.length) {
      setStaged((cur) => [...cur, ...done]);
    }
    if (failed.length) setError(`Kunde inte ladda upp ${failed.join(", ")}. Försök igen.`);
    setUploading(null);
    if (inputRef.current) inputRef.current.value = "";
    if (parent) router.refresh();
  }

  async function unstage(path: string) {
    setStaged((cur) => cur.filter((f) => f.path !== path));
    await createClient().storage.from(ATTACHMENT_BUCKET).remove([path]);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) void upload(e.dataTransfer.files);
  }

  return (
    <div
      onDragOver={canUpload ? (e) => { e.preventDefault(); setDragging(true); } : undefined}
      onDragLeave={canUpload ? () => setDragging(false) : undefined}
      onDrop={canUpload ? onDrop : undefined}
      className={cn(compact ? "space-y-1.5 rounded-lg transition" : "space-y-3 rounded-xl transition", dragging && "bg-accent-50/70 ring-2 ring-accent-300 dark:bg-accent-500/10 dark:ring-accent-500/50")}
    >
      {files.length + staged.length === 0 ? (
        compact ? null : <p className="text-sm text-slate-400 dark:text-slate-500">{emptyText}</p>
      ) : (
        <ul className="space-y-1.5">
          {files.map((f) => (
            <FileRow key={f.id} file={f} onOpen={() => setOpen(f)} readOnly={readOnly} />
          ))}
          {staged.map((f) => (
            <StagedRow key={f.path} file={f} onRemove={() => void unstage(f.path)} />
          ))}
        </ul>
      )}
      {stageName && <input type="hidden" name={stageName} value={JSON.stringify(staged)} />}

      {error && <Alert>{error}</Alert>}

      {canUpload && compact && (
        <div className="print:hidden">
          <input
            ref={inputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => e.target.files && void upload(e.target.files)}
          />
          <button
            type="button"
            disabled={!!uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-accent-700 disabled:opacity-60 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-accent-300"
            title="Ladda upp filer, eller dra och släpp dem här"
          >
            <Paperclip className="size-3.5" /> {uploading ?? "Bifoga fil"}
          </button>
        </div>
      )}

      {canUpload && !compact && (
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <input
            ref={inputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => e.target.files && void upload(e.target.files)}
          />
          <Button type="button" variant="secondary" size="sm" disabled={!!uploading} onClick={() => inputRef.current?.click()}>
            <Upload className="size-4" /> {uploading ?? "Ladda upp filer"}
          </Button>
          {!uploading && <span className="text-xs text-slate-400 dark:text-slate-500">eller dra och släpp hit · högst 50 MB per fil</span>}
        </div>
      )}

      {open && <FilePreview file={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

type StagedFile = { path: string; name: string; mimeType: string | null; size: number; section?: string | null };

/** En fil som är uppladdad men sparas med planeringen först när formuläret skickas. */
function StagedRow({ file, onRemove }: { file: StagedFile; onRemove: () => void }) {
  const view: AttachmentView = { id: file.path, name: file.name, mimeType: file.mimeType, sizeBytes: file.size, createdAt: "", url: null };
  return (
    <li className="flex items-center gap-2 rounded-lg px-2 py-1.5 ring-1 ring-slate-200 dark:ring-slate-800">
      <span className="flex min-w-0 flex-1 items-center gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-accent-50 text-accent-600 dark:bg-accent-500/15 dark:text-accent-300">
          <FileTypeIcon file={view} className="size-4" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-slate-800 dark:text-slate-200">{file.name}</span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">{formatBytes(file.size)} · sparas med lektionen</span>
        </span>
      </span>
      <button
        type="button"
        onClick={onRemove}
        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
        title="Ta bort filen"
      >
        <Trash2 className="size-4" />
      </button>
    </li>
  );
}

function FileRow({ file, onOpen, readOnly }: { file: AttachmentView; onOpen: () => void; readOnly: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <li className="group flex items-center gap-2 rounded-lg px-2 py-1.5 ring-1 ring-slate-200 transition hover:ring-accent-300 dark:ring-slate-800 dark:hover:ring-accent-500/50">
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left" title="Förhandsgranska">
        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-accent-50 text-accent-600 dark:bg-accent-500/15 dark:text-accent-300">
          <FileTypeIcon file={file} className="size-4" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-slate-800 dark:text-slate-200">{file.name}</span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">{formatBytes(file.sizeBytes)}</span>
        </span>
      </button>
      {confirming ? (
        <span className="flex items-center gap-1 print:hidden">
          <Button
            type="button"
            variant="danger"
            size="sm"
            disabled={pending}
            onClick={() => start(async () => { await deleteAttachment(file.id); router.refresh(); })}
          >
            {pending ? "Tar bort…" : "Ta bort"}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(false)}>Avbryt</Button>
        </span>
      ) : (
        <span className="flex items-center print:hidden">
          {file.url && (
            <a href={downloadUrl(file)!} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200" title="Ladda ner">
              <Download className="size-4" />
            </a>
          )}
          {!readOnly && (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
              title="Ta bort filen"
            >
              <Trash2 className="size-4" />
            </button>
          )}
        </span>
      )}
    </li>
  );
}

/** Förhandsgranskning i en ruta. "Visa i helskärm" används för att visa filen för klassen. */
function FilePreview({ file, onClose }: { file: AttachmentView; onClose: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const kind = previewKind(file.name, file.mimeType);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) onClose();
    };
    const onFs = () => setFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stageRef.current?.requestFullscreen?.();
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6 print:hidden" role="dialog" aria-modal="true" aria-label={file.name} onClick={onClose}>
      <div className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <Paperclip className="size-4 shrink-0 text-slate-400" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{file.name}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{formatBytes(file.sizeBytes)}</div>
          </div>
          {kind !== "none" && kind !== "audio" && (
            <Button type="button" size="sm" onClick={toggleFullscreen}>
              <Maximize2 className="size-4" /> Visa i helskärm
            </Button>
          )}
          {file.url && (
            <>
              <a href={file.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                <ExternalLink className="size-4" /> Öppna
              </a>
              <a href={downloadUrl(file)!} className="inline-flex h-8 items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                <Download className="size-4" /> Ladda ner
              </a>
            </>
          )}
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Stäng">
            <X className="size-5" />
          </button>
        </div>
        <div ref={stageRef} className={cn("relative min-h-0 flex-1", fullscreen ? "bg-black" : "bg-slate-100 dark:bg-slate-950")}>
          {fullscreen && (
            <button type="button" onClick={toggleFullscreen} className="absolute right-3 top-3 z-10 inline-flex items-center gap-2 rounded-lg bg-black/60 px-3 py-2 text-sm text-white hover:bg-black/80">
              <Minimize2 className="size-4" /> Avsluta helskärm
            </button>
          )}
          <PreviewBody file={file} kind={kind} />
        </div>
      </div>
    </div>
  );
}

function PreviewBody({ file, kind }: { file: AttachmentView; kind: ReturnType<typeof previewKind> }) {
  if (!file.url) return <Unavailable text="Länken till filen kunde inte skapas. Ladda om sidan och försök igen." />;
  switch (kind) {
    case "image":
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={file.url} alt={file.name} className="absolute inset-0 m-auto max-h-full max-w-full object-contain" />;
    case "pdf":
      return <iframe src={file.url} title={file.name} className="absolute inset-0 size-full bg-white" />;
    case "video":
      return <video src={file.url} controls className="absolute inset-0 m-auto max-h-full max-w-full" />;
    case "audio":
      return (
        <div className="absolute inset-0 grid place-items-center p-6">
          <audio src={file.url} controls className="w-full max-w-lg" />
        </div>
      );
    case "text":
      return <TextPreview url={file.url} />;
    case "office":
      return (
        <>
          <iframe
            src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(file.url)}`}
            title={file.name}
            className="absolute inset-0 size-full bg-white"
          />
          <p className="absolute bottom-0 left-0 right-0 bg-white/90 px-3 py-1 text-center text-[11px] text-slate-500 dark:bg-slate-900/90 dark:text-slate-400">
            Förhandsvisas med Microsofts Office-visare. Fungerar det inte, ladda ner filen och öppna den i Word, PowerPoint eller Excel.
          </p>
        </>
      );
    default:
      return <Unavailable text="Den här filtypen kan inte förhandsgranskas. Ladda ner filen för att öppna den." />;
  }
}

function TextPreview({ url }: { url: string }) {
  const [text, setText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(url)
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((t) => alive && setText(t.slice(0, 200_000)))
      .catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [url]);
  if (failed) return <Unavailable text="Kunde inte läsa filen." />;
  return (
    <pre className="absolute inset-0 overflow-auto whitespace-pre-wrap bg-white p-6 font-mono text-sm text-slate-800 dark:bg-slate-900 dark:text-slate-200">
      {text ?? "Laddar…"}
    </pre>
  );
}

function Unavailable({ text }: { text: string }) {
  return (
    <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-slate-500 dark:text-slate-400">
      <div>
        <FileIcon className="mx-auto mb-3 size-10 text-slate-300 dark:text-slate-600" />
        {text}
      </div>
    </div>
  );
}
