"use client";

import { useEffect, useRef } from "react";

export function SuccessNotice({ message, event }: { message: string; event?: unknown }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (message && !ref.current?.open) ref.current?.showModal();
  }, [message, event]);
  return <dialog ref={ref} className="action-success-notice" aria-label="บันทึกสำเร็จ">
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m7 12 3 3 7-7" /></svg>
    <p>{message}</p><button className="primary-button" type="button" onClick={() => ref.current?.close()}>ตกลง</button>
  </dialog>;
}
