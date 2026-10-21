import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import QRCode from "qrcode";
import { Download, Share2 } from "lucide-react";

export const Route = createFileRoute("/create")({
  head: () => ({
    meta: [
      { title: "Create a QR Code — ScanEase" },
      { name: "description", content: "Make free QR codes for links, text, Wi-Fi, email, phone, contacts and social profiles. Download as PNG." },
      { property: "og:title", content: "Create a QR Code — ScanEase" },
      { property: "og:description", content: "Free QR codes for links, Wi-Fi, contacts and more." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Create,
});

type T = "Link" | "Text" | "Wi-Fi" | "Email" | "Phone" | "Contact" | "Social";
const TYPES: T[] = ["Link", "Text", "Wi-Fi", "Email", "Phone", "Contact", "Social"];
const esc = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");

function lum(hex: string) {
  const c = hex.replace("#", "").match(/../g)!.map((x) => { const v = parseInt(x, 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * (c[0] ?? 0) + 0.7152 * (c[1] ?? 0) + 0.0722 * (c[2] ?? 0);
}
export function contrast(a: string, b: string) { const la = lum(a), lb = lum(b); const x = Math.max(la, lb), y = Math.min(la, lb); return (x + 0.05) / (y + 0.05); }

function build(t: T, f: Record<string, string>): { value?: string; error?: string } {
  const v = (k: string) => (f[k] ?? "").trim();
  switch (t) {
    case "Link": case "Social": {
      if (!v("url")) return {};
      const u = /^https?:\/\//i.test(v("url")) ? v("url") : `https://${v("url")}`;
      try { const p = new URL(u); if (!p.hostname.includes(".")) throw 0; return { value: u }; } catch { return { error: "Enter a valid web address, like example.com" }; }
    }
    case "Text": return v("text") ? { value: v("text") } : {};
    case "Wi-Fi": return v("ssid") ? { value: `WIFI:T:${f["sec"] || "WPA"};S:${esc(v("ssid"))};P:${esc(v("pass"))};;` } : {};
    case "Email": {
      if (!v("email")) return {};
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))) return { error: "Enter a valid email address" };
      const q = new URLSearchParams(); if (v("subject")) q.set("subject", v("subject")); if (v("body")) q.set("body", v("body"));
      return { value: `mailto:${v("email")}${q.toString() ? "?" + q.toString().replace(/\+/g, "%20") : ""}` };
    }
    case "Phone": {
      if (!v("phone")) return {};
      if (!/^\+?[\d\s()-]{5,20}$/.test(v("phone"))) return { error: "Enter a valid phone number" };
      return { value: `tel:${v("phone").replace(/[\s()-]/g, "")}` };
    }
    case "Contact": {
      if (!v("name")) return {};
      const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${v("name")}`];
      if (v("phone")) lines.push(`TEL:${v("phone")}`);
      if (v("email")) lines.push(`EMAIL:${v("email")}`);
      if (v("org")) lines.push(`ORG:${v("org")}`);
      lines.push("END:VCARD");
      return { value: lines.join("\n") };
    }
  }
}

const FIELDS: Record<T, { k: string; label: string; ph?: string; type?: string; area?: boolean }[]> = {
  Link: [{ k: "url", label: "Website address", ph: "example.com" }],
  Social: [{ k: "url", label: "Profile link", ph: "instagram.com/yourname" }],
  Text: [{ k: "text", label: "Text", area: true, ph: "Type anything…" }],
  "Wi-Fi": [{ k: "ssid", label: "Network name" }, { k: "pass", label: "Password", type: "password" }],
  Email: [{ k: "email", label: "Email address", type: "email" }, { k: "subject", label: "Subject (optional)" }, { k: "body", label: "Message (optional)", area: true }],
  Phone: [{ k: "phone", label: "Phone number", type: "tel", ph: "+1 555 123 4567" }],
  Contact: [{ k: "name", label: "Full name" }, { k: "phone", label: "Phone", type: "tel" }, { k: "email", label: "Email", type: "email" }, { k: "org", label: "Company (optional)" }],
};

function Create() {
  const [t, setT] = useState<T>("Link");
  const [f, setF] = useState<Record<string, string>>({ sec: "WPA" });
  const [fg, setFg] = useState("#0f3d2e");
  const [bg, setBg] = useState("#ffffff");
  const [img, setImg] = useState("");
  const { value, error } = build(t, f);
  const ratio = contrast(fg, bg);
  const lowContrast = ratio < 4;

  useEffect(() => {
    if (!value) { setImg(""); return; }
    QRCode.toDataURL(value, { width: 768, margin: 2, errorCorrectionLevel: "M", color: { dark: fg, light: bg } })
      .then(setImg).catch(() => { setImg(""); toast.error("That's too much content for one QR code."); });
  }, [value, fg, bg]);

  const download = () => {
    if (!img) return;
    try {
      const a = document.createElement("a"); a.href = img; a.download = `scanease-qr-${t.toLowerCase()}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      toast.success("Download started");
    } catch { toast.error("Download failed"); }
  };
  const share = async () => {
    try {
      const blob = await (await fetch(img)).blob();
      const file = new File([blob], "qr-code.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; }
      if ("ClipboardItem" in window) { await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); toast.success("QR image copied"); return; }
      toast.error("Sharing isn't supported here — use Download instead.");
    } catch (e) { if ((e as Error).name !== "AbortError") toast.error("Couldn't share the image"); }
  };

  const input = "w-full rounded-xl border border-input bg-card px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Create a QR code</h1>
        <div className="flex flex-wrap gap-2" role="group" aria-label="QR type">
          {TYPES.map((x) => (
            <button key={x} onClick={() => setT(x)} aria-pressed={t === x} className={`rounded-full px-3 py-1.5 text-sm font-medium ${t === x ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"}`}>{x}</button>
          ))}
        </div>
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
          {FIELDS[t].map((fd) => (
            <label key={t + fd.k} className="block text-sm font-medium">
              {fd.label}
              {fd.area
                ? <textarea rows={3} className={`${input} mt-1`} placeholder={fd.ph} value={f[fd.k] ?? ""} onChange={(e) => setF({ ...f, [fd.k]: e.target.value })} />
                : <input type={fd.type ?? "text"} className={`${input} mt-1`} placeholder={fd.ph} value={f[fd.k] ?? ""} onChange={(e) => setF({ ...f, [fd.k]: e.target.value })} />}
            </label>
          ))}
          {t === "Wi-Fi" && (
            <label className="block text-sm font-medium">Security
              <select className={`${input} mt-1`} value={f["sec"]} onChange={(e) => setF({ ...f, sec: e.target.value })}>
                <option value="WPA">WPA/WPA2/WPA3</option><option value="WEP">WEP</option><option value="nopass">None</option>
              </select>
            </label>
          )}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <div className="flex gap-4 rounded-2xl border border-border bg-card p-4 text-sm">
          <label className="flex items-center gap-2">Code color <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-9 w-12 cursor-pointer rounded" /></label>
          <label className="flex items-center gap-2">Background <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-9 w-12 cursor-pointer rounded" /></label>
        </div>
        {lowContrast && <p role="alert" className="rounded-xl bg-warning/15 p-3 text-sm">Colors are too similar — scanners may not read this code. Pick a darker code color or lighter background.</p>}
      </div>

      <div className="flex flex-col items-center gap-4 rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
        {img ? <img src={img} alt="Generated QR code" className="w-full max-w-xs rounded-xl" />
          : <div className="grid aspect-square w-full max-w-xs place-items-center rounded-xl border-2 border-dashed border-border p-6 text-center text-sm text-muted-foreground">Fill in the form to see your QR code here.</div>}
        <div className="grid w-full max-w-xs grid-cols-2 gap-2">
          <button onClick={download} disabled={!img || lowContrast} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground hover:bg-primary/90 active:scale-95 disabled:opacity-50"><Download className="h-4 w-4" />PNG</button>
          <button onClick={share} disabled={!img || lowContrast} className="inline-flex items-center justify-center gap-2 rounded-xl bg-secondary px-4 py-3 font-semibold hover:bg-accent active:scale-95 disabled:opacity-50"><Share2 className="h-4 w-4" />Share</button>
        </div>
      </div>
    </div>
  );
}
