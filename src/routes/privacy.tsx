import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy — ScanEase" },
      { name: "description", content: "How ScanEase handles your camera and scan data: everything stays on your device." },
      { property: "og:title", content: "Privacy — ScanEase" },
      { property: "og:description", content: "Everything stays on your device." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  const wipe = () => {
    if (!confirm("Delete all ScanEase data (history, favorites, settings) from this device?")) return;
    Object.keys(localStorage).filter((k) => k.startsWith("scanease")).forEach((k) => localStorage.removeItem(k));
    window.dispatchEvent(new Event("scanease-change"));
    toast.success("All data deleted from this device");
  };
  const items = [
    ["Camera", "We only ask for the camera when you tap Scan. It's used to read codes live — frames are processed in your browser and never recorded, saved or uploaded."],
    ["Photos", "Images you upload are read in your browser to find a code. They are not stored or sent anywhere."],
    ["History", "Scans and favorites are saved in your browser's storage on this device only. There's no account and no server."],
    ["Links", "Links are never opened automatically. We show the destination and warn about risky-looking links before you open them."],
    ["Product search", "Searching a barcode sends it to Google only when you tap Search product."],
    ["Testing on a phone", "Browsers only allow the camera on secure (https) pages. Publish the app and open its link on your phone, then tap Allow when asked."],
  ];
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Privacy</h1>
      {items.map(([t, d]) => (
        <section key={t} className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
          <h2 className="font-semibold">{t}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{d}</p>
        </section>
      ))}
      <button onClick={wipe} className="rounded-xl bg-destructive px-4 py-3 text-sm font-semibold text-destructive-foreground hover:bg-destructive/90">Delete all my data</button>
    </div>
  );
}
