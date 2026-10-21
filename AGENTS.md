<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

# AGENTS.md
- Scan history/favorites live in localStorage via src/lib/scans.ts (useScans hook + custom change event) — keeps data on-device with no backend.
- Scanning uses html5-qrcode (dynamic import in the browser only); QR generation uses the `qrcode` package — both are free and run fully client-side.
- Shared nav/theme shell is src/components/AppShell.tsx, wrapped around <Outlet /> in __root.
