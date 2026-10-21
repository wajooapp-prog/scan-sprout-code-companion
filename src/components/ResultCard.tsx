import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Copy, ExternalLink, Search, Share2, Star, Trash2, Check } from "lucide-react";
import { detectKind, parseWifi, shareText, toUrl, urlWarnings, type Scan } from "@/lib/scans";

export function ResultCard({ s, highlight, onFav, onDelete }: { s: Scan; highlight?: boolean; onFav?: () => void; onDelete?: () => void }) {
  const k = detectKind(s.text, s.format);
  const [copied, setCopied] = useState(false);
  const warnings = k === "Link" ? urlWarnings(s.text) : [];
  let host = "";
  if (k === "Link") { try { host = new URL(toUrl(s.text)).hostname; } catch {} }

  const copy = async () => {
    try { await navigator.clipboard.writeText(s.text); setCopied(true); toast.success("Copied"); setTimeout(() => setCopied(false), 1200); }
    catch { toast.error("Couldn't copy on this browser."); }
  };
  const share = async () => {
    const r = await shareText(s.text);
    if (r === "copied") toast.success("Sharing not supported — copied instead");
    else if (r === "failed") toast.error("Couldn't share");
  };
  const open = () => {
    if (warnings.length && !confirm(`Be careful:\n• ${warnings.join("\n• ")}\n\nOpen ${host || "this link"} anyway?`)) return;
    window.open(toUrl(s.text), "_blank", "noopener,noreferrer");
  };

  const btn = "inline-flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground transition hover:bg-accent active:scale-95";
  const wifi = k === "Wi-Fi" ? parseWifi(s.text) : null;

  return (
    <article className={`rounded-2xl border p-4 shadow-[var(--shadow-card)] ${highlight ? "border-primary bg-accent/40" : "border-border bg-card"}`}>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="rounded-full bg-primary/15 px-2.5 py-0.5 font-semibold text-primary">{k} · {s.format}</span>
        <time>{new Date(s.at).toLocaleString()}</time>
      </div>

      {k === "Link" && <p className="mt-3 text-xs font-medium text-muted-foreground">External link to <span className="text-foreground">{host}</span></p>}
      {wifi ? (
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Network</dt><dd className="font-medium">{wifi.ssid}</dd>
          <dt className="text-muted-foreground">Password</dt><dd className="break-all font-medium">{wifi.password || "—"}</dd>
          <dt className="text-muted-foreground">Security</dt><dd>{wifi.type}</dd>
        </dl>
      ) : (
        <p className="mt-2 whitespace-pre-wrap break-all text-sm">{s.text}</p>
      )}

      {warnings.length > 0 && (
        <div className="mt-3 flex gap-2 rounded-lg bg-warning/15 p-2.5 text-xs">
          <AlertTriangle className="h-4 w-4 shrink-0 text-warning" aria-hidden />
          <ul>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {k === "Link" && <button onClick={open} className={`${btn} bg-primary text-primary-foreground hover:bg-primary/90`}><ExternalLink className="h-4 w-4" />Open</button>}
        {k === "Product" && <a href={`https://www.google.com/search?q=${encodeURIComponent(s.text)}`} target="_blank" rel="noopener noreferrer" className={btn}><Search className="h-4 w-4" />Search product</a>}
        {k === "Email" && <a href={s.text.startsWith("mailto:") ? s.text : `mailto:${s.text}`} className={btn}>Send email</a>}
        {k === "Phone" && <a href={s.text} className={btn}>Call</a>}
        <button onClick={copy} className={btn} aria-label="Copy result">{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Copied" : "Copy"}</button>
        <button onClick={share} className={btn} aria-label="Share result"><Share2 className="h-4 w-4" />Share</button>
        {onFav && <button onClick={onFav} className={btn} aria-label={s.fav ? "Remove from favorites" : "Add to favorites"} aria-pressed={!!s.fav}><Star className={`h-4 w-4 ${s.fav ? "fill-warning text-warning" : ""}`} />{s.fav ? "Saved" : "Favorite"}</button>}
        {onDelete && <button onClick={onDelete} className={`${btn} text-destructive`} aria-label="Delete"><Trash2 className="h-4 w-4" /></button>}
      </div>
    </article>
  );
}
