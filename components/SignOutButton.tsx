"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { backend } from "@/lib/backend/browser";

export function SignOutButton({ label }: { label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    await backend().auth.signOut();
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={busy}
      title="Sign out"
      className="flex max-w-[14rem] items-center gap-1.5 border-2 border-zinc-900 bg-white px-3 py-1 text-xs font-bold shadow-[3px_3px_0px_#18181b] transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:opacity-50"
    >
      <span className="truncate">{label}</span>
      <LogOut className="size-3.5 shrink-0" />
    </button>
  );
}
