export function StationActionIcon({ kind }: { kind: "pen" | "edit" | "delete" | "check" | "search" | "chevron" }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === "pen" ? <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /> : kind === "edit" ? <><path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="m18 2 4 4-12 12-5 1 1-5Z" /></> : kind === "delete" ? <><path d="M3 6h18M9 6V3h6v3M5 6v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6M10 10v7M14 10v7" /></> : kind === "check" ? <path d="m5 12 4 4L19 6" /> : kind === "search" ? <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></> : <path d="m8 10 4 4 4-4" />}
  </svg>;
}
