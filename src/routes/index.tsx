import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, CameraOff, Flashlight, History, ImageUp, QrCode, RefreshCw, ScanLine, Star, X } from "lucide-react";
import { addScan, useScans, type Scan } from "@/lib/scans";
import { ResultCard } from "@/components/ResultCard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ScanEase — QR & Barcode Scanner" },
      { name: "description", content: "Scan QR codes and barcodes with your camera or a photo, right in your browser. Private, fast, free." },
      { property: "og:title", content: "ScanEase — QR & Barcode Scanner" },
      { property: "og:description", content: "Scan QR codes and barcodes with your camera or a photo, right in your browser." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Home,
});

function Home() {
  const { scans, toggleFav } = useScans();
  const [result, setResult] = useState<Scan | null>(null);
  const [scanning, setScanning] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [cams, setCams] = useState<{ id: string; label: string }[]>([]);
  const [camIdx, setCamIdx] = useState(0);
  const [torch, setTorch] = useState<boolean | null>(null);
  const [onboard, setOnboard] = useState(false);
  const sc = useRef<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!localStorage.getItem("scanease-onboarded")) setOnboard(true);
    return () => { sc.current?.stop?.().catch(() => {}); };
  }, []);

  const formats = async () => {
    const m = await import("html5-qrcode");
    const F = m.Html5QrcodeSupportedFormats;
    return { m, list: [F.QR_CODE, F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.CODE_128, F.CODE_39, F.CODE_93, F.ITF, F.PDF_417, F.DATA_MATRIX, F.AZTEC, F.CODABAR] };
  };

  const found = (text: string, format: string) => {
    const s = addScan(text, format);
    setResult(s);
    navigator.vibrate?.(80);
    toast.success("Code scanned");
  };

  const stop = async () => {
    try { await sc.current?.stop?.(); } catch {}
    sc.current = null; setScanning(false); setTorch(null);
  };

  const start = async (idx = camIdx) => {
    setError(""); setResult(null);
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setError("Camera scanning needs a secure (https) page and a modern browser. You can still scan from a photo.");
      return;
    }
    setStarting(true);
    try {
      if (sc.current) await stop();
      const { m, list } = await formats();
      const inst = new m.Html5Qrcode("reader", { formatsToSupport: list, verbose: false });
      sc.current = inst;
      let devices = cams;
      if (!devices.length) {
        try { devices = await m.Html5Qrcode.getCameras(); setCams(devices); } catch {}
      }
      const cfg = devices.length > 1 && idx > 0 ? devices[idx % devices.length]!.id : { facingMode: "environment" };
      await inst.start(cfg, { fps: 12, qrbox: (w: number, h: number) => { const s = Math.floor(Math.min(w, h) * 0.7); return { width: s, height: s }; } },
        async (text: string, res: any) => {
          found(text, res?.result?.format?.formatName ?? "QR_CODE");
          await stop();
        }, () => {});
      setScanning(true);
      try { const caps: any = inst.getRunningTrackCapabilities(); setTorch(caps?.torch ? false : null); } catch { setTorch(null); }
    } catch (e: any) {
      sc.current = null;
      const msg = String(e?.message || e);
      if (/NotAllowed|Permission/i.test(msg)) setError("Camera access was blocked. Allow camera in your browser settings, or scan from a photo.");
      else if (/NotFound|no camera|Requested device/i.test(msg)) setError("No camera found on this device. Try scanning from a photo.");
      else if (/NotReadable|in use/i.test(msg)) setError("The camera is being used by another app. Close it and try again.");
      else setError("Couldn't start the camera. Try again or scan from a photo.");
    } finally { setStarting(false); }
  };

  const switchCam = async () => { const n = camIdx + 1; setCamIdx(n); await start(n); };
  const toggleTorch = async () => {
    try { await sc.current.applyVideoConstraints({ advanced: [{ torch: !torch }] }); setTorch(!torch); }
    catch { toast.error("Flashlight isn't available on this camera."); }
  };

  const onFile = async (f?: File) => {
    if (fileRef.current) fileRef.current.value = "";
    if (!f) return;
    setError(""); setResult(null);
    if (!f.type.startsWith("image/")) { setError("That file isn't an image. Pick a photo or screenshot."); return; }
    if (scanning) await stop();
    const { m, list } = await formats();
    const inst = new m.Html5Qrcode("file-reader", { formatsToSupport: list, verbose: false });
    try {
      const r = await inst.scanFileV2(f, false);
      found(r.decodedText, r.result?.format?.formatName ?? "QR_CODE");
    } catch { setError("No code found in that image. Try a sharper, closer picture."); }
    finally { try { inst.clear(); } catch {} }
  };

  const recent = scans.slice(0, 3);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">QR &amp; Barcode Scanner</h1>
        <p className="text-sm text-muted-foreground">ScanEase reads QR codes and product barcodes with your camera or a photo, right in your browser.</p>
      </header>

      {onboard && (
        <div className="relative rounded-2xl border border-primary/40 bg-accent/40 p-4 text-sm">
          <button aria-label="Dismiss tips" onClick={() => { setOnboard(false); localStorage.setItem("scanease-onboarded", "1"); }} className="absolute right-2 top-2 rounded p-1 hover:bg-secondary"><X className="h-4 w-4" /></button>
          <p className="font-semibold">Welcome to ScanEase 👋</p>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-muted-foreground">
            <li>Tap <b>Scan QR or Barcode</b> and allow the camera.</li>
            <li>Hold the code inside the frame — it scans by itself.</li>
            <li>Or tap <b>Upload image</b> to scan a screenshot.</li>
          </ol>
          <p className="mt-2 text-xs text-muted-foreground">Everything stays on your device.</p>
        </div>
      )}

      <section>
        <div className="relative aspect-square overflow-hidden rounded-3xl border border-border bg-muted shadow-[var(--shadow-card)]">
          <div id="reader" className="h-full w-full [&_video]:!h-full [&_video]:!w-full [&_video]:object-cover" />
          {!scanning && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
              <div className="relative h-40 w-40">
                {["left-0 top-0 border-l-4 border-t-4 rounded-tl-xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-xl", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-xl", "bottom-0 right-0 border-b-4 border-r-4 rounded-br-xl"].map((c) => (
                  <span key={c} className={`absolute h-10 w-10 border-primary ${c}`} />
                ))}
                <ScanLine className="absolute inset-0 m-auto h-12 w-12 text-primary/60" />
              </div>
              <p className="max-w-xs text-sm text-muted-foreground">Point your camera at a QR code or barcode. We'll ask for camera permission only when you tap scan.</p>
            </div>
          )}
          {scanning && (
            <div className="absolute inset-x-0 bottom-0 flex justify-center gap-2 p-3">
              {torch !== null && <button onClick={toggleTorch} aria-label="Toggle flashlight" aria-pressed={torch} className={`grid h-11 w-11 place-items-center rounded-full ${torch ? "bg-primary text-primary-foreground" : "bg-card/90"}`}><Flashlight className="h-5 w-5" /></button>}
              {cams.length > 1 && <button onClick={switchCam} aria-label="Switch camera" className="grid h-11 w-11 place-items-center rounded-full bg-card/90"><RefreshCw className="h-5 w-5" /></button>}
              <button onClick={stop} aria-label="Stop camera" className="grid h-11 w-11 place-items-center rounded-full bg-destructive text-destructive-foreground"><CameraOff className="h-5 w-5" /></button>
            </div>
          )}
        </div>
        <div id="file-reader" className="hidden" />

        <div className="mt-4 grid gap-3 sm:grid-cols-[2fr_1fr]">
          <button onClick={() => (scanning ? stop() : start())} disabled={starting} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-4 text-base font-semibold text-primary-foreground transition hover:bg-primary/90 active:scale-[0.98] disabled:opacity-60">
            {scanning ? <CameraOff className="h-5 w-5" /> : <Camera className="h-5 w-5" />}
            {starting ? "Starting camera…" : scanning ? "Stop scanning" : "Scan QR or Barcode"}
          </button>
          <button onClick={() => fileRef.current?.click()} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-5 py-4 font-semibold transition hover:bg-secondary active:scale-[0.98]">
            <ImageUp className="h-5 w-5" />Upload image
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
        {error && <p role="alert" className="mt-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      </section>

      {result && <div aria-live="polite"><ResultCard s={scans.find((x) => x.id === result.id) ?? result} highlight onFav={() => toggleFav(result.id)} /></div>}

      <section className="grid grid-cols-3 gap-3">
        {[{ to: "/create", label: "Create QR", icon: QrCode }, { to: "/history", label: "History", icon: History }, { to: "/favorites", label: "Favorites", icon: Star }].map((q) => (
          <Link key={q.to} to={q.to} className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-4 text-sm font-medium shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:border-primary active:scale-95">
            <q.icon className="h-6 w-6 text-primary" />{q.label}
          </Link>
        ))}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Recent scans</h2>
          {scans.length > 0 && <Link to="/history" className="text-sm font-medium text-primary">See all</Link>}
        </div>
        {recent.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            <ScanLine className="mx-auto mb-2 h-8 w-8 text-primary/60" />No scans yet. Your scans will show up here.
          </div>
        ) : (
          <div className="space-y-3">{recent.map((s) => <ResultCard key={s.id} s={s} onFav={() => toggleFav(s.id)} />)}</div>
        )}
      </section>
    </div>
  );
}
