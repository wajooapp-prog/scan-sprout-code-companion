import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { detectKind, useScans } from "@/lib/scans";
import { ResultCard } from "@/components/ResultCard";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function ScanList({ favOnly }: { favOnly?: boolean }) {
  const { scans, toggleFav, remove, clear } = useScans();
  const [q, setQ] = useState("");
  const [type, setType] = useState("All");
  const base = favOnly ? scans.filter((s) => s.fav) : scans;
  const types = useMemo(() => ["All", ...new Set(base.map((s) => detectKind(s.text, s.format)))], [base]);
  const list = base.filter((s) => (type === "All" || detectKind(s.text, s.format) === type) && s.text.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{favOnly ? "Favorites" : "Scan history"}</h1>
          <p className="text-sm text-muted-foreground">Saved only on this device.</p>
        </div>
        {!favOnly && scans.length > 0 && (
          <AlertDialog>
            <AlertDialogTrigger asChild><button className="rounded-lg px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10">Clear all</button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear all history?</AlertDialogTitle>
                <AlertDialogDescription>This deletes all {scans.length} scans, including favorites, from this device. It can't be undone.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={clear} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete all</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      {base.length > 0 && (
        <div className="mb-4 space-y-3">
          <label className="relative block">
            <span className="sr-only">Search scans</span>
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="w-full rounded-xl border border-input bg-card py-3 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring" />
          </label>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by type">
            {types.map((t) => (
              <button key={t} onClick={() => setType(t)} aria-pressed={type === t} className={`rounded-full px-3 py-1.5 text-xs font-medium ${type === t ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"}`}>{t}</button>
            ))}
          </div>
        </div>
      )}

      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          {base.length === 0 ? (favOnly ? "No favorites yet. Tap the star on a scan to save it here." : "No scans yet. Scan a code to see it here.") : "Nothing matches your search."}
        </p>
      ) : (
        <div className="space-y-3">{list.map((s) => <ResultCard key={s.id} s={s} onFav={() => toggleFav(s.id)} onDelete={() => remove(s.id)} />)}</div>
      )}
    </div>
  );
}
