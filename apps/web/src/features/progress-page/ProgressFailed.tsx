"use client";

import { useRouter } from "next/navigation";

import { LoadFailed } from "../wordbook/Messages";

import w from "../wordbook/wordbook.module.css";

/** The Progress page didn't load: the Wordbook's load-failed line, whose RETRY renders the page again. */
export function ProgressFailed() {
  const router = useRouter();

  return (
    <div className={w.panel}>
      <LoadFailed
        onRetry={() => {
          router.refresh();
        }}
      />
    </div>
  );
}
