import { createFileRoute } from "@tanstack/react-router";
import { ScanList } from "@/components/ScanList";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Scan History — ScanEase" },
      { name: "description", content: "Search, filter and manage the QR codes and barcodes you've scanned." },
      { property: "og:title", content: "Scan History — ScanEase" },
      { property: "og:description", content: "Your scanned codes, stored privately on your device." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ScanList />,
});
