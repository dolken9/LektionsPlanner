import "server-only";
import { Document, Link, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { formatBytes } from "@/lib/attachments";
import type { ExportField, ExportFile, LessonExport } from "@/lib/lesson-export";

// Samma uttryck som A4-utskriften: svart linje under rubriken, små versala avsnittsrubriker, två spalter för korta fält.
const slate900 = "#0f172a";
const slate600 = "#475569";
const slate500 = "#64748b";
const slate400 = "#94a3b8";
const slate300 = "#cbd5e1";
const link = "#0369a1";

const s = StyleSheet.create({
  page: { paddingTop: 42, paddingBottom: 48, paddingHorizontal: 48, fontFamily: "Helvetica", fontSize: 10, color: slate900, lineHeight: 1.45 },
  header: { borderBottomWidth: 2, borderBottomColor: slate900, paddingBottom: 10, marginBottom: 14 },
  kicker: { fontSize: 7.5, fontFamily: "Helvetica-Bold", color: slate500, letterSpacing: 1.6, textTransform: "uppercase" },
  title: { fontSize: 19, fontFamily: "Helvetica-Bold", marginTop: 3, lineHeight: 1.2 },
  meta: { marginTop: 4, fontSize: 9.5, color: slate600 },
  area: { marginTop: -6, marginBottom: 14, fontSize: 9.5, color: slate600 },
  section: { marginBottom: 14 },
  h2: { fontSize: 7.5, fontFamily: "Helvetica-Bold", color: slate500, letterSpacing: 1.6, textTransform: "uppercase", marginBottom: 4 },
  fieldTitle: { fontSize: 7.5, fontFamily: "Helvetica-Bold", color: slate500, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 2 },
  empty: { color: slate400 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginBottom: 6 },
  half: { width: "48%", marginBottom: 10 },
  full: { width: "100%", marginBottom: 10 },
  ccSection: { fontFamily: "Helvetica-Bold", marginTop: 3 },
  bulletRow: { flexDirection: "row", marginLeft: 6 },
  bullet: { width: 10 },
  table: { marginTop: 4, borderTopWidth: 0.75, borderLeftWidth: 0.75, borderColor: slate300 },
  tr: { flexDirection: "row" },
  td: { flex: 1, padding: 5, borderRightWidth: 0.75, borderBottomWidth: 0.75, borderColor: slate300, fontSize: 8.5, lineHeight: 1.35 },
  level: { fontFamily: "Helvetica-Bold", marginBottom: 2 },
  fileRow: { flexDirection: "row", flexWrap: "wrap", marginTop: 2 },
  fileName: { color: link, textDecoration: "underline" },
  fileMeta: { color: slate500, fontSize: 8.5 },
  line: { height: 22, borderBottomWidth: 0.75, borderBottomColor: slate300 },
  footer: { position: "absolute", bottom: 22, left: 48, right: 48, borderTopWidth: 0.5, borderTopColor: "#e2e8f0", paddingTop: 4, fontSize: 7, color: slate400, flexDirection: "row", justifyContent: "space-between" },
});

function FileLinks({ files }: { files: ExportFile[] }) {
  if (!files.length) return null;
  return (
    <View style={{ marginTop: 3 }}>
      {files.map((f, i) => (
        <View key={i} style={s.fileRow} wrap={false}>
          <Text style={s.fileMeta}>{"•\u00a0\u00a0"}</Text>
          {f.url ? <Link src={f.url} style={s.fileName}>{f.name}</Link> : <Text>{f.name}</Text>}
          <Text style={s.fileMeta}>{"\u00a0\u00a0"}({formatBytes(f.size)})</Text>
          {f.downloadUrl && (
            <>
              <Text style={s.fileMeta}>{"\u00a0\u00a0·\u00a0\u00a0"}</Text>
              <Link src={f.downloadUrl} style={[s.fileMeta, { color: link, textDecoration: "underline" }]}>Ladda ned</Link>
            </>
          )}
        </View>
      ))}
    </View>
  );
}

function Body({ text }: { text: string | null }) {
  return text ? <Text>{text}</Text> : <Text style={s.empty}>—</Text>;
}

function Field({ f }: { f: ExportField }) {
  const long = (f.text?.length ?? 0) > 280 || f.files.length > 2;
  return (
    <View style={long ? s.full : s.half}>
      <Text style={s.fieldTitle}>{f.title}</Text>
      {f.text && <Text>{f.text}</Text>}
      <FileLinks files={f.files} />
    </View>
  );
}

export function LessonPdf({ data }: { data: LessonExport }) {
  return (
    <Document title={data.title} author="LektionsPlanner" subject={data.kicker} language="sv">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <Text style={s.kicker}>{data.kicker}</Text>
          <Text style={s.title}>{data.title}</Text>
          {data.meta.length > 0 && <Text style={s.meta}>{data.meta.join(" · ")}</Text>}
        </View>
        {data.areaLine && <Text style={s.area}>{data.areaLine}</Text>}

        {data.main.map((f) => (
          <View key={f.key} style={s.section}>
            <Text style={s.h2}>{f.title}</Text>
            <Body text={f.text} />
            <FileLinks files={f.files} />
          </View>
        ))}

        {data.fields.length > 0 && (
          <View style={s.grid}>
            {data.fields.map((f) => <Field key={f.key} f={f} />)}
          </View>
        )}

        {(data.centralContent.length > 0 || data.criteria.length > 0) && (
          <View style={s.section}>
            <Text style={s.h2}>Koppling till kursplanen</Text>
            {data.centralContent.map((c) => (
              <View key={c.section} wrap={false}>
                <Text style={s.ccSection}>{c.section}</Text>
                {c.items.map((t, i) => (
                  <View key={i} style={s.bulletRow}>
                    <Text style={s.bullet}>•</Text>
                    <Text style={{ flex: 1 }}>{t}</Text>
                  </View>
                ))}
              </View>
            ))}
            {data.criteria.length > 0 && (
              <>
                <Text style={[s.ccSection, { marginTop: 8 }]}>Betygskriterier</Text>
                <View style={s.table}>
                  {data.criteria.map((row, i) => (
                    <View key={i} style={s.tr} wrap={false}>
                      {row.levels.map((l) => (
                        <View key={l.level} style={s.td}>
                          {row.levels.length > 1 && <Text style={s.level}>{l.level}</Text>}
                          <Text>{l.text}</Text>
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              </>
            )}
          </View>
        )}

        {data.areaFiles.length > 0 && (
          <View style={s.section}>
            <Text style={s.h2}>Filer från områdesplaneringen</Text>
            <FileLinks files={data.areaFiles} />
          </View>
        )}

        {data.substituteLines && (
          <View style={s.section} wrap={false}>
            <Text style={s.h2}>Till vikarien</Text>
            <Text style={{ color: slate600, fontSize: 9.5 }}>
              Hur gick lektionen? Skriv gärna om närvaro, vad klassen hann med och annat läraren behöver veta.
            </Text>
            {Array.from({ length: 7 }, (_, i) => <View key={i} style={s.line} />)}
          </View>
        )}

        <View style={s.footer} fixed>
          <Text>Från LektionsPlanner {data.printedAt}{data.showFiles ? " · Klicka på en fil för att öppna den" : ""}</Text>
          <Text render={({ pageNumber, totalPages }) => (totalPages > 1 ? `Sida ${pageNumber} av ${totalPages}` : "")} />
        </View>
      </Page>
    </Document>
  );
}

export async function renderLessonPdf(data: LessonExport): Promise<Buffer> {
  return renderToBuffer(<LessonPdf data={data} />);
}
