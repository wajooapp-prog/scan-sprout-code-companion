import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QR & Barcode Scanner" },
      { name: "description", content: "Scan QR codes and barcodes with your camera or from a photo. Keeps a history of your scans." },
      { property: "og:title", content: "QR & Barcode Scanner" },
      { property: "og:description", content: "Scan QR codes and barcodes with your camera or from a photo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

type Scan = { text: string; format: string; at: number };
const KEY = "scan-history";

function kind(t: string) {
  if (/^https?:\/\//i.test(t)) return "Link";
  if (/^WIFI:/i.test(t)) return "Wi-Fi";
  if (/^BEGIN:VCARD/i.test(t)) return "Contact";
  if (/^mailto:/i.test(t)) return "Email";
  if (/^tel:/i.test(t)) return "Phone";
  if (/^\d{8,14}$/.test(t)) return "Product";
  return "Text";
}

function Index() {
  const [history, setHistory] = useState<Scan[]>([]);
  const [result, setResult] = useState<Scan | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");
  const scannerRef = useRef<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try { setHistory(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {}
    return () => { scannerRef.current?.stop?.().catch(() => {}); };
  }, []);

  const save = (text: string, format: string) => {
    const s = { text, format, at: Date.now() };
    setResult(s);
    setHistory((h) => {
      const n = [s, ...h.filter((x) => x.text !== text)].slice(0, 100);
      localStorage.setItem(KEY, JSON.stringify(n));
      return n;
    });
  };

  const start = async () => {
    setError(""); setResult(null);
    const { Html5Qrcode } = await import("html5-qrcode");
    const sc = new Html5Qrcode("reader");
    scannerRef.current = sc;
    try {
      setScanning(true);
      await sc.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (text, res) => {
          save(text, res?.result?.format?.formatName ?? "QR");
          await sc.stop().catch(() => {});
          setScanning(false);
        },
        () => {},
      );
    } catch {
      setScanning(false);
      setError("Couldn't open the camera. Allow camera access or pick a photo instead.");
    }
  };

  const stop = async () => { await scannerRef.current?.stop?.().catch(() => {}); setScanning(false); };

  const onFile = async (f?: File) => {
    if (!f) return;
    setError(""); setResult(null);
    if (scanning) await stop();
    const { Html5Qrcode } = await import("html5-qrcode");
    const sc = new Html5Qrcode("file-reader");
    try {
      const r = await sc.scanFileV2(f, false);
      save(r.decodedText, r.result?.format?.formatName ?? "QR");
    } catch { setError("No code found in that image."); }
    if (fileRef.current) fileRef.current.value = "";
  };

  const clear = () => { setHistory([]); localStorage.removeItem(KEY); };

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <h1 className="text-3xl font-bold tracking-tight">Scan<span className="text-primary">.</span></h1>
      <p className="mt-1 text-sm text-muted-foreground">QR codes, barcodes, links, Wi-Fi, contacts.</p>

      <div className="relative mt-6 aspect-square overflow-hidden rounded-2xl border border-border bg-card">
        <div id="reader" className="h-full w-full [&_video]:h-full [&_video]:object-cover" />
        {!scanning && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="h-28 w-28 rounded-xl border-4 border-dashed border-primary/60" />
            <p className="text-sm text-muted-foreground">Point your camera at a code</p>
          </div>
        )}
      </div>
      <div id="file-reader" className="hidden" />

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button onClick={scanning ? stop : start} className="rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground transition hover:opacity-90">
          {scanning ? "Stop" : "Scan with camera"}
        </button>
        <button onClick={() => fileRef.current?.click()} className="rounded-xl bg-secondary px-4 py-3 font-semibold text-secondary-foreground transition hover:bg-accent">
          From photo
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      </div>

      {error && <p className="mt-4 rounded-xl bg-destructive/15 p-3 text-sm text-destructive">{error}</p>}

      {result && <ResultCard s={result} highlight />}

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">History</h2>
          {history.length > 0 && <button onClick={clear} className="text-xs text-muted-foreground hover:text-foreground">Clear</button>}
        </div>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No scans yet.</p>
        ) : (
          <div className="mt-3 space-y-2">{history.map((s) => <ResultCard key={s.at} s={s} />)}</div>
        )}
      </section>
    </main>
  );
}

function ResultCard({ s, highlight }: { s: Scan; highlight?: boolean }) {
  const k = kind(s.text);
  const [copied, setCopied] = useState(false);
  return (
    <div className={`mt-3 rounded-xl border p-4 ${highlight ? "border-primary bg-primary/10" : "border-border bg-card"}`}>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="rounded-full bg-secondary px-2 py-0.5 font-medium text-secondary-foreground">{k} · {s.format}</span>
        <span>{new Date(s.at).toLocaleString()}</span>
      </div>
      <p className="mt-2 break-all text-sm">{s.text}</p>
      <div className="mt-3 flex gap-3 text-sm font-medium">
        {k === "Link" && <a href={s.text} target="_blank" rel="noreferrer" className="text-primary">Open</a>}
        {k === "Product" && <a href={`https://www.google.com/search?q=${s.text}`} target="_blank" rel="noreferrer" className="text-primary">Search product</a>}
        <button onClick={() => { navigator.clipboard.writeText(s.text); setCopied(true); setTimeout(() => setCopied(false), 1200); }} className="text-muted-foreground hover:text-foreground">
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
    </div>
  );
}
