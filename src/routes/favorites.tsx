import { createFileRoute } from "@tanstack/react-router";
import { ScanList } from "@/components/ScanList";

export const Route = createFileRoute("/favorites")({
  head: () => ({
    meta: [
      { title: "Favorites — ScanEase" },
      { name: "description", content: "Your starred QR codes and barcodes in one place." },
      { property: "og:title", content: "Favorites — ScanEase" },
      { property: "og:description", content: "Your starred QR codes and barcodes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ScanList favOnly />,
});
