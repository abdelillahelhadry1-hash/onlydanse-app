"use client";

import { useEffect, useState } from "react";
import SearchBar from "./SearchBar";

export default function SearchModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = () => setOpen(true);
    document.addEventListener("openSearchModal", handler);
    return () => document.removeEventListener("openSearchModal", handler);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm p-4 pt-24">
      <div className="w-full max-w-xl">
        <SearchBar hero />
        <button
          onClick={() => setOpen(false)}
          className="mt-3 w-full rounded-xl border border-white/10 bg-[#14141F] py-2.5 text-sm text-zinc-400 hover:bg-white/5 transition"
        >
          Close
        </button>
      </div>
    </div>
  );
}
