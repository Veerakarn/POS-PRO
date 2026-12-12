"use client";

import { useActionState, useId, useState, type InputHTMLAttributes } from "react";

import {
  claimOwnerAccess,
  login,
  type AccessState,
} from "@/app/auth-actions";

const initialState: AccessState = {};

function SecretField({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const [visible, setVisible] = useState(false);
  const inputId = useId();

  return (
    <div className="access-secret-field">
      <label htmlFor={inputId}>{label}</label>
      <div className="access-secret-input">
        <input {...props} id={inputId} type={visible ? "text" : "password"} />
        <button type="button" className="access-secret-toggle" aria-label={`${visible ? "ซ่อน" : "แสดง"}${label}`} aria-pressed={visible} aria-controls={inputId} onClick={() => setVisible((current) => !current)}>
          <svg className={`access-eye ${visible ? "is-open" : "is-closed"}`} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <g className="access-eye-lids">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
              <circle className="access-eye-pupil" cx="12" cy="12" r="3" />
            </g>
            <path className="access-eye-closed-lid" d="M2 12q10 7 20 0m-16 2-1 3m7-2v3m6-4 1 3" />
            <path className="access-eye-slash" pathLength="1" d="m3 3 18 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}

type AccessFormProps = {
  mode: "claim" | "login";
  requiresSetupToken?: boolean;
};

export function AccessForm({ mode, requiresSetupToken = false }: AccessFormProps) {
  const action = mode === "claim" ? claimOwnerAccess : login;
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [loginFieldsComplete, setLoginFieldsComplete] = useState(false);
  const isClaim = mode === "claim";

  return (
    <form action={formAction} className="access-form" onChange={(event) => {
      if (mode !== "login") return;
      const fields = new FormData(event.currentTarget);
      setLoginFieldsComplete(Boolean(String(fields.get("email") ?? "").trim() && String(fields.get("pin") ?? "").trim()));
    }}>
      <label>
        <span>อีเมล</span>
        <input autoComplete="email" name="email" placeholder="owner@example.com" required type="email" />
      </label>
      <SecretField label="PIN 6 หลัก" autoComplete={isClaim ? "new-password" : "current-password"} inputMode="numeric" maxLength={6} name="pin" pattern="[0-9]{6}" required />
      {isClaim ? (
        <SecretField label="ยืนยัน PIN" autoComplete="new-password" inputMode="numeric" maxLength={6} name="pinConfirmation" pattern="[0-9]{6}" required />
      ) : null}
      {requiresSetupToken ? (
        <SecretField label="รหัสตั้งค่าครั้งแรก" autoComplete="off" name="setupToken" required />
      ) : null}
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      <button className="primary-button" disabled={isPending || (mode === "login" && !loginFieldsComplete)} type="submit">
        {isPending ? "กำลังตรวจสอบ…" : isClaim ? "เปิดใช้บัญชีเจ้าของ" : "เข้าสู่ระบบ"}
      </button>
    </form>
  );
}
