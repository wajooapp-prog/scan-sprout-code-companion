import { useCallback, useEffect, useState } from "react";

export type Scan = { id: string; text: string; format: string; at: number; fav?: boolean | undefined };
export type Kind = "Link" | "Wi-Fi" | "Contact" | "Email" | "Phone" | "SMS" | "Event" | "Location" | "Product" | "Text";

const KEY = "scanease-history";
const EVT = "scanease-change";

export function detectKind(t: string, format = ""): Kind {
  const s = t.trim();
  if (/^https?:\/\//i.test(s) || /^www\./i.test(s)) return "Link";
  if (/^WIFI:/i.test(s)) return "Wi-Fi";
  if (/^(BEGIN:VCARD|MECARD:)/i.test(s)) return "Contact";
  if (/^(mailto:|MATMSG:)/i.test(s) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return "Email";
  if (/^tel:/i.test(s)) return "Phone";
  if (/^(smsto?:)/i.test(s)) return "SMS";
  if (/BEGIN:VEVENT/i.test(s)) return "Event";
  if (/^geo:/i.test(s)) return "Location";
  if (/^\d{6,14}$/.test(s) && !/QR/i.test(format)) return "Product";
  return "Text";
}

export function toUrl(t: string) {
  const s = t.trim();
  return /^www\./i.test(s) ? `https://${s}` : s;
}

/** Returns a list of warnings for a URL; empty list means nothing looked suspicious. */
export function urlWarnings(raw: string): string[] {
  const w: string[] = [];
  let u: URL;
  try { u = new URL(toUrl(raw)); } catch { return ["This link looks malformed."]; }
  if (u.protocol !== "https:") w.push("Not a secure (https) link.");
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(u.hostname)) w.push("Uses a raw IP address instead of a name.");
  if (u.hostname.includes("xn--")) w.push("Contains look-alike characters in the address.");
  if (u.username || u.password || raw.includes("@")) w.push("Contains an @ sign, which can hide the real site.");
  if (/(bit\.ly|tinyurl|t\.co|goo\.gl|is\.gd|cutt\.ly|rb\.gy)$/i.test(u.hostname)) w.push("Shortened link — the real destination is hidden.");
  return w;
}

export function parseWifi(t: string) {
  const get = (k: string) => t.match(new RegExp(`${k}:((?:\\\\.|[^;])*)`, "i"))?.[1]?.replace(/\\(.)/g, "$1") ?? "";
  return { ssid: get("S"), password: get("P"), type: get("T") || "None" };
}

function read(): Scan[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
function write(list: Scan[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(EVT));
}

export function addScan(text: string, format: string): Scan {
  const list = read();
  const old = list.find((x) => x.text === text);
  const s: Scan = { id: crypto.randomUUID(), text, format, at: Date.now(), fav: old?.fav };
  write([s, ...list.filter((x) => x.text !== text)].slice(0, 500));
  return s;
}

export function useScans() {
  const [scans, setScans] = useState<Scan[]>([]);
  useEffect(() => {
    const sync = () => setScans(read());
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVT, sync); window.removeEventListener("storage", sync); };
  }, []);
  const toggleFav = useCallback((id: string) => write(read().map((x) => (x.id === id ? { ...x, fav: !x.fav } : x))), []);
  const remove = useCallback((id: string) => write(read().filter((x) => x.id !== id)), []);
  const clear = useCallback(() => write([]), []);
  return { scans, toggleFav, remove, clear };
}

export async function shareText(text: string): Promise<"shared" | "copied" | "failed"> {
  try {
    if (navigator.share) { await navigator.share({ text }); return "shared"; }
  } catch (e) { if ((e as Error).name === "AbortError") return "failed"; }
  try { await navigator.clipboard.writeText(text); return "copied"; } catch { return "failed"; }
}
