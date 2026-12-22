"use client";
import { SuccessNotice } from "@/components/success-notice";

import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { StaffIcon } from "@/components/staff-icon";
import { PrinterIcon } from "@/components/printer-icon";
import { MenuDialog } from "@/components/menu-dialog";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";

import {
  addRoleAssignment,
  createDefaultRoles,
  createRole,
  deleteStaffRole,
  createStaff,
  removeRoleAssignment,
  resetStaffPin,
  toggleRoleStatus,
  toggleStaffStatus,
  updateRole,
  updateStaffProfile,
  type StaffActionState,
} from "@/app/settings/staff/actions";
import { missingRoleTemplates, operationalRoleTemplates, permissionCatalog, roleTemplates, type PermissionKey } from "@/lib/permissions";

type BranchOption = {
  id: string;
  name: string;
  code: string;
};

type RoleOption = {
  id: string;
  name: string;
  description: string | null;
  permissions: string[];
  isSystem: boolean;
  isActive: boolean;
  assignmentCount: number;
  userCount?: number;
};

type StaffAssignment = {
  id: string;
  roleId: string;
  roleName: string;
  roleIsSystem: boolean;
  branchId: string | null;
  branchName: string | null;
};

type StaffMember = {
  id: string;
  displayName: string;
  email: string;
  avatarData?: string | null;
  isActive: boolean;
  mustChangePin: boolean;
  assignments: StaffAssignment[];
};

type StaffManagementProps = {
  organizationName: string;
  currentUserId: string;
  branches: BranchOption[];
  roles: RoleOption[];
  staff: StaffMember[];
};

const initialState: StaffActionState = {};

function submitPreservingScope(event: FormEvent<HTMLFormElement>, action: (data: FormData) => void) {
  // Automatic action resets can restore a radio's original checked state.
  // Dispatch explicitly so the selected role, scope, and branch stay in sync.
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  startTransition(() => action(data));
}

function Feedback({ state }: { state: StaffActionState }) {
  return (
    <div aria-live="polite" className="staff-feedback">
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.success ? <SuccessNotice message={state.success} event={state} /> : null}
    </div>
  );
}

function ScopeFields({
  branches,
  idPrefix,
  initialBranchId,
  containsOrganizationPermissions = false,
}: {
  branches: BranchOption[];
  idPrefix: string;
  initialBranchId?: string | null;
  containsOrganizationPermissions?: boolean;
}) {
  const [scope, setScope] = useState<"organization" | "branch">(
    initialBranchId === null || !branches.length ? "organization" : "branch",
  );
  const [branchId, setBranchId] = useState(initialBranchId ?? branches[0]?.id ?? "");

  return (
    <fieldset className="staff-fieldset staff-scope-fieldset">
      <legend>ขอบเขตการทำงาน</legend>
      <div className="staff-radio-grid">
        <label htmlFor={`${idPrefix}-scope-branch`}>
          <input
            checked={scope === "branch"}
            disabled={!branches.length}
            id={`${idPrefix}-scope-branch`}
            name="scope"
            onChange={() => setScope("branch")}
            type="radio"
            value="branch"
          />
          <span><strong>เฉพาะสาขา</strong><small>ใช้สิทธิ์กับสาขาที่เลือกเท่านั้น</small></span>
        </label>
        <label htmlFor={`${idPrefix}-scope-organization`}>
          <input
            checked={scope === "organization"}
            id={`${idPrefix}-scope-organization`}
            name="scope"
            onChange={() => setScope("organization")}
            type="radio"
            value="organization"
          />
          <span><strong>ทุกสาขา</strong><small>รวมข้อมูลกลางของทั้งร้าน</small></span>
        </label>
      </div>
      {scope === "branch" ? (
        <label className="staff-select-label" htmlFor={`${idPrefix}-branch`}>
          <span>สาขา</span>
          <select id={`${idPrefix}-branch`} name="branchId" onChange={(event) => setBranchId(event.target.value)} required value={branchId}>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>{branch.name} · {branch.code}</option>
            ))}
          </select>
        </label>
      ) : (
        <input name="branchId" type="hidden" value="" />
      )}
      {scope === "branch" ? <small className="staff-scope-note">หากเลือกเฉพาะสาขา สิทธิ์ข้อมูลกลางในบทบาทนี้จะไม่มีผลกับพนักงาน</small> : null}
    </fieldset>
  );
}

function roleContainsOrganizationPermissions(role: RoleOption | undefined) {
  if (!role) return false;
  return role.permissions.some((key) =>
    permissionCatalog.some((permission) => permission.key === key && permission.scope === "organization"),
  );
}

function PermissionFields({
  idPrefix,
  selected,
  onChange,
}: {
  idPrefix: string;
  selected: readonly string[];
  onChange: (permissions: PermissionKey[]) => void;
}) {
  const toggle = (permission: PermissionKey, checked: boolean) => {
    const next = checked
      ? [...new Set([...selected, permission])]
      : selected.filter((value) => value !== permission);
    onChange(next as PermissionKey[]);
  };

  return (
    <div className="staff-permission-groups">
      {(["organization", "branch"] as const).map((scope) => {
        const options = permissionCatalog.filter((permission) => permission.scope === scope);
        return (
          <fieldset className="staff-fieldset staff-permission-fieldset" key={scope}>
            <legend>{scope === "organization" ? "สิทธิ์ข้อมูลกลางของร้าน" : "สิทธิ์ภายในสาขา"}</legend>
            <div className="staff-permission-grid">
              {options.map((permission) => {
                const inputId = `${idPrefix}-${permission.key.replaceAll(".", "-")}`;
                return (
                  <label className="staff-permission-option" htmlFor={inputId} key={permission.key}>
                    <input
                      checked={selected.includes(permission.key)}
                      id={inputId}
                      name="permissions"
                      onChange={(event) => toggle(permission.key, event.target.checked)}
                      type="checkbox"
                      value={permission.key}
                    />
                    <span><strong>{permission.label}</strong><small>{permission.description}</small></span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

function CreateStaffForm({ branches, roles }: { branches: BranchOption[]; roles: RoleOption[] }) {
  const [state, action, pending] = useActionState(createStaff, initialState);
  const activeRoles = roles.filter((role) => role.isActive && !role.isSystem);
  const [roleId, setRoleId] = useState(activeRoles[0]?.id ?? "");
  const selectedRole = activeRoles.find((role) => role.id === roleId) ?? activeRoles[0];

  return (
    <form action={action} className="staff-form staff-create-form" onSubmit={(event) => submitPreservingScope(event, action)}>
      <div className="staff-field-grid">
        <label htmlFor="new-staff-name"><span>ชื่อพนักงาน</span><input autoComplete="name" id="new-staff-name" maxLength={100} name="displayName" placeholder="เช่น สมชาย ใจดี" required /></label>
        <label htmlFor="new-staff-email"><span>อีเมล</span><input autoComplete="email" id="new-staff-email" maxLength={180} name="email" placeholder="staff@example.com" required type="email" /></label>
      </div>
      <div className="staff-field-grid">
        <label htmlFor="new-staff-pin"><span>PIN (6 หลัก)</span><input autoComplete="new-password" id="new-staff-pin" inputMode="numeric" maxLength={6} name="pin" pattern="[0-9]{6}" required type="password" /></label>
        <label htmlFor="new-staff-pin-confirmation"><span>ยืนยัน PIN</span><input autoComplete="new-password" id="new-staff-pin-confirmation" inputMode="numeric" maxLength={6} name="pinConfirmation" pattern="[0-9]{6}" required type="password" /></label>
      </div>
      <label htmlFor="new-staff-role"><span>บทบาท</span><select disabled={!activeRoles.length} id="new-staff-role" name="roleId" onChange={(event) => setRoleId(event.target.value)} required value={selectedRole?.id ?? ""}>{activeRoles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select></label>
      <ScopeFields branches={branches} containsOrganizationPermissions={roleContainsOrganizationPermissions(selectedRole)} idPrefix="new-staff" />
      {!activeRoles.length ? <p className="staff-inline-note">เพิ่มหรือเปิดใช้งานบทบาทก่อนสร้างบัญชีพนักงาน</p> : null}
      <Feedback state={state} />
      <button className="primary-button" disabled={pending || !activeRoles.length} type="submit"><StaffIcon kind="plus" />{pending ? "กำลังเพิ่มพนักงาน…" : "เพิ่มพนักงาน"}</button>
    </form>
  );
}

function ProfileForm({ member }: { member: StaffMember }) {
  const [state, action, pending] = useActionState(updateStaffProfile, initialState);
  const idPrefix = `staff-profile-${member.id}`;

  return (
    <form action={action} className="staff-form staff-detail-form staff-profile-edit-form">
      <input name="userId" type="hidden" value={member.id} />
      <div className="staff-field-grid">
        <label htmlFor={`${idPrefix}-name`}><span>ชื่อพนักงาน</span><input defaultValue={member.displayName} id={`${idPrefix}-name`} maxLength={100} name="displayName" required /></label>
        <label htmlFor={`${idPrefix}-email`}><span>อีเมล</span><input autoComplete="email" defaultValue={member.email} id={`${idPrefix}-email`} maxLength={180} name="email" required type="email" /></label>
      </div>
      <Feedback state={state} />
      <button className="primary-button" disabled={pending} type="submit"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7" /></svg>{pending ? "กำลังบันทึก…" : "บันทึก"}</button>
    </form>
  );
}

function AssignmentRemoveForm({ memberId, assignment }: { memberId: string; assignment: StaffAssignment }) {
  const [state, action, pending] = useActionState(removeRoleAssignment, initialState);

  return (
    <form action={action} className="staff-assignment-row">
      <input name="userId" type="hidden" value={memberId} />
      <input name="assignmentId" type="hidden" value={assignment.id} />
      <div>
        <strong>{assignment.roleName}</strong>
        <small>{assignment.branchId === null ? "ทุกสาขา" : assignment.branchName ?? "สาขาที่เลือก"}{assignment.roleIsSystem ? " · บทบาทระบบ" : ""}</small>
      </div>
      <button className="danger-button" disabled={pending} type="submit">{pending ? "กำลังนำออก…" : "นำออก"}</button>
      <Feedback state={state} />
    </form>
  );
}

function AddAssignmentForm({
  branches,
  assignments,
  memberId,
  roles,
}: {
  branches: BranchOption[];
  assignments: StaffAssignment[];
  memberId: string;
  roles: RoleOption[];
}) {
  const [state, action, pending] = useActionState(addRoleAssignment, initialState);
  const activeRoles = roles.filter((role) => role.isActive && !role.isSystem);
  const [roleId, setRoleId] = useState(
    assignments.find((assignment) => activeRoles.some((role) => role.id === assignment.roleId))?.roleId ?? activeRoles[0]?.id ?? "",
  );
  const selectedRole = activeRoles.find((role) => role.id === roleId) ?? activeRoles[0];
  const roleAssignments = assignments.filter((assignment) => assignment.roleId === selectedRole?.id);
  const globalAssignment = roleAssignments.find((assignment) => assignment.branchId === null);
  const hasGlobalAssignment = !!globalAssignment;
  const savedAssignment = globalAssignment ?? roleAssignments[0];

  return (
    <form action={action} className="staff-form staff-assignment-add" onSubmit={(event) => submitPreservingScope(event, action)}>
      <input name="userId" type="hidden" value={memberId} />
      <label htmlFor={`assignment-role-${memberId}`}><span>บทบาท</span><select disabled={!activeRoles.length} id={`assignment-role-${memberId}`} name="roleId" onChange={(event) => setRoleId(event.target.value)} required value={selectedRole?.id ?? ""}>{activeRoles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select></label>
      {!activeRoles.length ? <p className="staff-inline-note">ยังไม่มีบทบาทที่เปิดใช้งาน สร้างบทบาทมาตรฐานหรือเพิ่มบทบาทใหม่จากส่วน “บทบาททั้งหมด” ก่อน</p> : null}
      <ScopeFields branches={branches} containsOrganizationPermissions={roleContainsOrganizationPermissions(selectedRole)} idPrefix={`assignment-${memberId}`} initialBranchId={savedAssignment?.branchId} key={selectedRole?.id ?? "no-role"} />
      {hasGlobalAssignment ? <small className="staff-scope-note">บทบาทนี้มีสิทธิ์ทุกสาขาอยู่แล้ว หากเลือกเฉพาะสาขา ระบบจะเปลี่ยนขอบเขตเดิมให้เหลือสาขาที่เลือก</small> : null}
      <Feedback state={state} />
      <button className="primary-button" disabled={pending || !activeRoles.length} type="submit"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7" /></svg>{pending ? "กำลังบันทึก…" : "บันทึก"}</button>
    </form>
  );
}

function ResetPinForm({ member, protectedAccount }: { member: StaffMember; protectedAccount: boolean }) {
  const [state, action, pending] = useActionState(resetStaffPin, initialState);
  const idPrefix = `staff-pin-${member.id}`;

  return (
    <form action={action} className="staff-form staff-detail-form staff-reset-pin-form">
      <input name="userId" type="hidden" value={member.id} />
      {protectedAccount ? <p className="staff-inline-note">บัญชีของคุณและบัญชีเจ้าของต้องเปลี่ยน PIN ด้วยตนเองจากเมนูชื่อผู้ใช้</p> : null}
      
      <div className="staff-field-grid">
        <label htmlFor={`${idPrefix}-new`}><span>PIN (6 หลัก)</span><input autoComplete="new-password" disabled={protectedAccount} id={`${idPrefix}-new`} inputMode="numeric" maxLength={6} name="pin" pattern="[0-9]{6}" required type="password" /></label>
        <label htmlFor={`${idPrefix}-confirmation`}><span>ยืนยัน PIN</span><input autoComplete="new-password" disabled={protectedAccount} id={`${idPrefix}-confirmation`} inputMode="numeric" maxLength={6} name="pinConfirmation" pattern="[0-9]{6}" required type="password" /></label>
      </div>
      <Feedback state={state} />
      <button className="primary-button" disabled={pending || protectedAccount} type="submit">{pending ? "กำลังรีเซ็ต…" : "รีเซ็ต PIN และออกจากระบบทุกเครื่อง"}</button>
    </form>
  );
}

function StaffStatusForm({ member, protectedAccount }: { member: StaffMember; protectedAccount: boolean }) {
  const [state, action, pending] = useActionState(toggleStaffStatus, initialState);

  return (
    <form action={action} className="staff-form staff-status-form staff-account-status-form">
      <input name="userId" type="hidden" value={member.id} />
      <input name="activate" type="hidden" value={String(!member.isActive)} />
      {protectedAccount ? (
        <p className="staff-inline-note">บัญชีที่กำลังใช้งานและบัญชีเจ้าของระบบไม่สามารถปิดจากหน้านี้ได้</p>
      ) : member.isActive ? (
        <p className="staff-inline-note">พนักงานจะเข้าสู่ระบบไม่ได้และ session ทุกเครื่องจะสิ้นสุด ประวัติรายการเดิมยังอยู่ครบ</p>
      ) : (
        <p className="staff-inline-note">เปิดบัญชีนี้เพื่อให้พนักงานกลับมาเข้าสู่ระบบและใช้สิทธิ์เดิมได้</p>
      )}
      <Feedback state={state} />
      <ConfirmSubmitButton dialogClassName="staff-account-confirm-dialog" icon={member.isActive ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h.01" /></svg> : undefined} className={member.isActive ? "danger-button" : "secondary-button"} disabled={pending || protectedAccount} tone={member.isActive ? "danger" : "success"} title={member.isActive ? "ปิดใช้งานบัญชี" : "เปิดใช้งานบัญชี"} titleText={member.isActive ? "ยืนยันปิดใช้งานบัญชี" : "ยืนยันเปิดใช้งานบัญชี"} message={`ยืนยัน${member.isActive ? "ปิด" : "เปิด"}ใช้งานบัญชี “${member.displayName}” ใช่หรือไม่?${member.isActive ? " แต่ประวัติเดิมยังคงอยู่" : ""}`}>
        <PrinterIcon kind="power" /><span className="staff-account-action-label">{pending ? "กำลังบันทึก…" : member.isActive ? "ปิดใช้งานบัญชี" : "เปิดใช้งานบัญชี"}</span>
      </ConfirmSubmitButton>
    </form>
  );
}

function StaffCard({
  branches,
  currentUserId,
  member,
  roles,
}: {
  branches: BranchOption[];
  currentUserId: string;
  member: StaffMember;
  roles: RoleOption[];
}) {
  const isCurrentUser = member.id === currentUserId;
  const isSystemOwner = member.assignments.some((assignment) => assignment.roleIsSystem);
  const protectedAccount = isCurrentUser || isSystemOwner;
  const displayedRoles = member.assignments.filter((assignment, index, assignments) =>
    assignments.findIndex(item => item.roleId === assignment.roleId) === index,
  );
  const organizationRoles = new Set(member.assignments.filter(assignment => assignment.branchId === null).map(assignment => assignment.roleId));
  const effectiveScopes = member.assignments.filter(assignment => assignment.branchId === null || !organizationRoles.has(assignment.roleId));
  const displayedScopes = effectiveScopes.filter((assignment, index, assignments) =>
    assignments.findIndex(item => item.branchId === assignment.branchId) === index,
  );

  return (
    <article className={`staff-card ${member.isActive ? "is-active" : "is-inactive"}`}>
      <header className="staff-card-header">
        <div className="staff-avatar" aria-hidden="true">
          {/* Profile images are resized and re-encoded before storage. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {member.avatarData ? <img src={member.avatarData} alt="" width={43} height={43} /> : <StaffIcon kind="user" />}
        </div>
        <div className="staff-card-identity">
          <div className="staff-title-line"><h3>{member.displayName}</h3>{isCurrentUser ? <span className="staff-you-badge">คุณ</span> : null}</div>
          <p>{member.email}</p>
        </div>
        <div className="staff-card-statuses">
          <span className={`staff-status-badge ${member.isActive ? "active" : "inactive"}`}>{member.isActive ? "เปิดใช้งาน" : "ปิดใช้งาน"}</span>
          {member.mustChangePin ? <span className="staff-status-badge attention">รอเปลี่ยน PIN</span> : null}
        </div>
      </header>

      <div className="staff-assignment-chips" aria-label={`บทบาทของ ${member.displayName}`}>
        {displayedRoles.length ? displayedRoles.map((assignment) => (
          <span className={`staff-role-chip tone-${assignment.roleIsSystem ? "owner" : assignment.roleName.includes("จัดการ") ? "manager" : assignment.roleName.includes("แคชเชียร์") ? "cashier" : assignment.roleName.includes("ครัว") || assignment.roleName.includes("เชฟ") ? "chef" : assignment.roleName.includes("บาร์") ? "bar" : assignment.roleName.includes("บัญชี") ? "account" : assignment.roleName.includes("สต็อก") ? "stock" : assignment.roleName.includes("บริการ") || assignment.roleName.includes("เสิร์ฟ") ? "service" : "other"}`} key={assignment.id}>{assignment.roleName}</span>
        )) : <span className="staff-empty-chip">ยังไม่มีบทบาท</span>}
      </div>

      <div className="staff-branch-scopes">{displayedScopes.map(assignment => <span key={assignment.id}><StaffIcon kind="location" />{assignment.branchId === null ? "ทุกสาขา" : assignment.branchName ?? "สาขาที่เลือก"}</span>)}</div>

      <details className="staff-card-menu"><summary aria-label={`จัดการพนักงาน ${member.displayName}`}>⋯</summary><div className="staff-card-details">
        <MenuDialog title="แก้ไขข้อมูลพนักงาน" trigger={<><PrinterIcon kind="edit" />แก้ไขข้อมูลพนักงาน</>}>
          <ProfileForm member={member} />
        </MenuDialog>
        <MenuDialog title="เปลี่ยนบทบาทและสาขา" trigger={<><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6Z" /><path d="m8 12 3 3 5-6" /></svg>เปลี่ยนบทบาทและสาขา</>}>
          {isSystemOwner ? (
            <p className="staff-inline-note">บทบาทเจ้าของระบบถูกล็อกเพื่อป้องกันร้านสูญเสียบัญชีผู้ดูแล</p>
          ) : (
            <>
              <div className="staff-assignment-list">
                {member.assignments.length ? member.assignments.map((assignment) => (
                  <AssignmentRemoveForm assignment={assignment} key={assignment.id} memberId={member.id} />
                )) : <p className="staff-inline-note">บัญชีนี้ยังไม่มีสิทธิ์ใช้งานส่วนใดของระบบ</p>}
              </div>
              <AddAssignmentForm assignments={member.assignments} branches={branches} memberId={member.id} roles={roles} />
            </>
          )}
        </MenuDialog>
        <MenuDialog title="รีเซ็ต PIN" trigger={<><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="2" /><path d="M8 10V6a4 4 0 0 1 8 0v4M12 15v2" /></svg>รีเซ็ต PIN</>}>
          <ResetPinForm member={member} protectedAccount={protectedAccount} />
        </MenuDialog>
        <StaffStatusForm member={member} protectedAccount={protectedAccount} />
      </div></details>
    </article>
  );
}

function CreateRoleForm() {
  const [state, action, pending] = useActionState(createRole, initialState);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [permissions, setPermissions] = useState<PermissionKey[]>([]);

  const applyTemplate = (templateName: string) => {
    const template = roleTemplates.find((item) => item.name === templateName);
    if (!template) return;
    setName(template.name);
    setPermissions([...template.permissions]);
  };

  return (
    <form action={action} className="staff-form staff-role-create-form">
      <label htmlFor="role-template"><span>เริ่มจากแม่แบบ (ไม่บังคับ)</span><select defaultValue="" id="role-template" onChange={(event) => applyTemplate(event.target.value)}><option value="">กำหนดเอง</option>{roleTemplates.map((template) => <option key={template.name} value={template.name}>{template.name}</option>)}</select></label>
      <label htmlFor="new-role-name"><span>ชื่อบทบาท</span><input id="new-role-name" maxLength={60} name="name" onChange={(event) => setName(event.target.value)} placeholder="เช่น ผู้จัดการกะเย็น" required value={name} /></label>
      <label htmlFor="new-role-description"><span>คำอธิบาย</span><textarea id="new-role-description" maxLength={240} name="description" onChange={(event) => setDescription(event.target.value)} placeholder="อธิบายหน้าที่ของตำแหน่งนี้" rows={3} value={description} /></label>
      <PermissionFields idPrefix="new-role" onChange={setPermissions} selected={permissions} />
      <Feedback state={state} />
      <button className="primary-button" disabled={pending || !permissions.length} type="submit">{pending ? "กำลังสร้างบทบาท…" : "สร้างบทบาท"}</button>
    </form>
  );
}

function CreateDefaultRolesForm({ roles }: { roles: RoleOption[] }) {
  const [state, action, pending] = useActionState(createDefaultRoles, initialState);
  const missing = missingRoleTemplates(roles.map((role) => role.name)).filter((template) => operationalRoleTemplates.some((standard) => standard.name === template.name));
  if (!missing.length) return null;

  return <form action={action} className="staff-default-roles-form">
    <button className="secondary-button" disabled={pending} type="submit">
      {pending ? "กำลังเพิ่มตำแหน่ง…" : `เพิ่มตำแหน่งมาตรฐานที่ขาด (${missing.length})`}
    </button>
    <span>จะเพิ่ม {missing.map((role) => role.name).join(" · ")}</span>
    <Feedback state={state} />
  </form>;
}

function RoleEditor({ role }: { role: RoleOption }) {
  const [state, action, pending] = useActionState(updateRole, initialState);
  const [permissions, setPermissions] = useState<PermissionKey[]>(
    role.permissions.filter((value): value is PermissionKey => permissionCatalog.some((permission) => permission.key === value)),
  );

  return (
    <form action={action} className="staff-form staff-role-edit-form">
      <input name="roleId" type="hidden" value={role.id} />
      <div className="staff-field-grid">
        <label htmlFor={`role-name-${role.id}`}><span>บทบาท</span><input readOnly={role.isSystem} defaultValue={role.name} id={`role-name-${role.id}`} maxLength={60} name="name" required /></label>
        <label htmlFor={`role-description-${role.id}`}><span>คำอธิบาย</span><input defaultValue={role.description ?? ""} id={`role-description-${role.id}`} maxLength={240} name="description" /></label>
      </div>
      {role.permissions.includes("payment.manage") ? <p className="staff-scope-note">บทบาทนี้ยังมีสิทธิ์การเงินแบบเดิมที่ครอบคลุมหลายการทำงาน เมื่อบันทึกสิทธิ์ที่เลือก ระบบจะเปลี่ยนเป็นรายการสิทธิ์ใหม่ที่แสดงด้านล่าง</p> : null}
      <PermissionFields idPrefix={`role-${role.id}`} onChange={setPermissions} selected={permissions} />
      <Feedback state={state} />
      <button className="primary-button" disabled={pending || !permissions.length} type="submit"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7" /></svg>{pending ? "กำลังบันทึก…" : "บันทึก"}</button>
    </form>
  );
}

function RoleStatusForm({ role }: { role: RoleOption }) {
  const [state, action, pending] = useActionState(toggleRoleStatus, initialState);

  return (
    <form action={action} className="staff-form staff-status-form">
      <input name="roleId" type="hidden" value={role.id} />
      <input name="activate" type="hidden" value={String(!role.isActive)} />
      <p className="staff-inline-note">
        {role.isActive
          ? role.assignmentCount
            ? `มีการมอบหมาย ${role.assignmentCount} รายการ หากยังมีบัญชีที่ใช้งานอยู่งาน ระบบจะแจ้งให้ย้ายบทบาทก่อน`
            : "บทบาทที่ปิดแล้วจะไม่แสดงในฟอร์มมอบหมายสิทธิ์"
          : "เปิดบทบาทนี้เพื่อให้เลือกมอบหมายแก่พนักงานได้อีกครั้ง"}
      </p>
      <Feedback state={state} />
      <ConfirmSubmitButton dialogClassName="staff-role-confirm-dialog" icon={role.isActive ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h.01" /></svg> : undefined} className={role.isActive ? "danger-button" : "secondary-button"} disabled={pending} tone={role.isActive ? "danger" : "success"} title="เปลี่ยนสถานะบทบาท" titleText={role.isActive ? "ยืนยันปิดใช้งานบทบาทและสิทธิ์" : "ยืนยันเปิดใช้งานบทบาทและสิทธิ์"} message={`ยืนยัน${role.isActive ? "ปิด" : "เปิด"}ใช้งานบทบาท “${role.name}” ใช่หรือไม่?`}>
        <PrinterIcon kind="power" />{pending ? "กำลังบันทึก…" : role.isActive ? "ปิดใช้งาน" : "เปิดใช้งาน"}
      </ConfirmSubmitButton>
    </form>
  );
}

function DeleteRoleForm({ role }: { role: RoleOption }) {
  const [state, action, pending] = useActionState(deleteStaffRole, initialState);
  return <form action={action}><input name="roleId" type="hidden" value={role.id} />
    <ConfirmSubmitButton className="danger-button compact" disabled={pending} dialogClassName="staff-role-confirm-dialog" icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h.01" /></svg>} title="ลบบทบาท" titleText="ยืนยันลบบทบาทและสิทธิ์" message={`ยืนยันลบบทบาท “${role.name}” ใช่หรือไม่?`}><PrinterIcon kind="delete" />ลบบทบาท</ConfirmSubmitButton>
    <Feedback state={state} />
  </form>;
}

function RoleCard({ role }: { role: RoleOption }) {
  const permissions = permissionCatalog.filter((permission) => role.permissions.includes(permission.key));
  return <tr className={role.isActive ? "" : "role-row-inactive"}>
    <td><strong>{role.name}</strong><small>{role.description || "ไม่มีคำอธิบาย"}</small></td>
    <td><div className="staff-permission-chips">{permissions.slice(0, 3).map((permission) => <span key={permission.key}>{permission.label}</span>)}{permissions.length > 3 ? <MenuDialog title={`สิทธิ์การใช้งาน · ${role.name}`} trigger={<>+ {permissions.length - 3} สิทธิ์</>}><ul className="role-permission-summary">{permissions.map(permission => <li key={permission.key}><strong>{permission.label}</strong><small>{permission.description}</small></li>)}</ul></MenuDialog> : null}{role.permissions.includes("payment.manage") ? <span className="legacy-permission-tag">สิทธิ์การเงินเดิม · กว้าง</span> : null}</div></td>
    <td><span className="role-user-count"><StaffIcon kind="user" />{role.userCount ?? role.assignmentCount} คน</span></td>
    <td><span className={`staff-status-badge ${role.isActive ? "active" : "inactive"}`}>{role.isActive ? "เปิดใช้งาน" : "ปิดใช้งาน"}</span></td>
    <td><details className="staff-role-menu"><summary aria-label={`จัดการบทบาท ${role.name}`}>⋯</summary><div className="staff-role-actions">
      <MenuDialog title="แก้ไขบทบาทและสิทธิ์" trigger={<><PrinterIcon kind="edit" />แก้ไขบทบาทและสิทธิ์</>}><RoleEditor role={role} /></MenuDialog>
      {!role.isSystem ? <><RoleStatusForm role={role} /><DeleteRoleForm role={role} /></> : null}
    </div></details></td>
  </tr>;
}
export function StaffManagement({
  organizationName,
  currentUserId,
  branches,
  roles,
  staff,
}: StaffManagementProps) {
  const [tab, setTab] = useState("staff");
  useEffect(() => { setTab(new URLSearchParams(window.location.search).get("tab") === "roles" ? "roles" : "staff"); }, []);
  const changeTab = (value: string) => { setTab(value); const url = new URL(window.location.href); url.searchParams.set("tab", value); window.history.replaceState(null, "", url); };
  useEffect(() => {
    const closeMenus = (event: PointerEvent) => {
      if (document.querySelector("dialog:modal")) return;
      document.querySelectorAll<HTMLDetailsElement>(".staff-card-menu[open], .staff-role-menu[open]").forEach(menu => {
        if (!menu.contains(event.target as Node)) menu.open = false;
      });
    };
    document.addEventListener("pointerdown", closeMenus);
    return () => document.removeEventListener("pointerdown", closeMenus);
  }, []);
  const [tabHost, setTabHost] = useState<HTMLElement | null>(null);
  const [staffQuery, setStaffQuery] = useState("");
  const visibleStaff = staff.filter(member => `${member.displayName} ${member.email}`.toLocaleLowerCase().includes(staffQuery.trim().toLocaleLowerCase()));
  useEffect(() => {
    const topbar = document.querySelector(".topbar");
    if (!topbar) return;
    const host = document.createElement("div");
    host.className = "staff-topbar-tabs";
    topbar.insertBefore(host, topbar.querySelector(".topbar-context"));
    setTabHost(host);
    return () => host.remove();
  }, []);
  const [roleQuery, setRoleQuery] = useState("");
  const visibleRoles = roles.filter(role => role.name.toLocaleLowerCase().includes(roleQuery.toLocaleLowerCase()));
  const activeStaffCount = staff.filter((member) => member.isActive).length;
  const inactiveStaffCount = staff.length - activeStaffCount;
  const activeRoleCount = roles.filter((role) => role.isActive).length;

  return (
    <div className="staff-management">{tabHost ? createPortal(<nav className="staff-view-tabs" aria-label="พนักงานและสิทธิ์"><button type="button" aria-pressed={tab === "staff"} onClick={() => changeTab("staff")}>รายชื่อพนักงาน</button><button type="button" aria-pressed={tab === "roles"} onClick={() => changeTab("roles")}>บทบาทและสิทธิ์</button></nav>, tabHost) : null}
      <section hidden={tab !== "staff"} aria-label="ภาพรวมพนักงาน" className="staff-metrics">
        <article><span className="staff-metric-icon active"><StaffIcon kind="active" /></span><span>บัญชีที่ใช้งานอยู่</span><strong>{activeStaffCount}</strong><small>สามารถเข้าสู่ระบบและทำงานได้</small></article>
        <article><span className="staff-metric-icon inactive"><StaffIcon kind="inactive" /></span><span>บัญชีที่ปิดใช้งาน</span><strong>{inactiveStaffCount}</strong><small>ประวัติการทำรายการยังคงอยู่</small></article>
        <article><span className="staff-metric-icon role"><StaffIcon kind="role" /></span><span>บทบาททั้งหมด</span><strong>{activeRoleCount}</strong><small>กำหนดสิทธิ์ตามตำแหน่งงาน</small></article>
      </section>

      <section hidden={tab !== "staff"} aria-labelledby="staff-list-heading" className="staff-section">
        <div className="staff-section-heading"><div className="staff-list-title"><h2 id="staff-list-heading">รายชื่อพนักงานทั้งหมด</h2><span className="staff-count-badge">{staff.length} คน</span></div><p>แก้ข้อมูล รีเซ็ต PIN และควบคุมสิทธิ์ของทีม {organizationName} ได้จากการ์ดเดียว</p></div>
        <div className="staff-create-toolbar staff-list-toolbar"><label className="staff-search"><StaffIcon kind="search" /><input aria-label="ค้นหาพนักงาน" placeholder="ค้นหาชื่อพนักงาน..." value={staffQuery} onChange={event => setStaffQuery(event.target.value)} /></label><MenuDialog title="เพิ่มพนักงานใหม่" primary trigger={<><StaffIcon kind="plus" /><b className="staff-add-trigger-label">เพิ่มพนักงาน</b></>}><CreateStaffForm branches={branches} roles={roles} /></MenuDialog></div>
        <div className="staff-admin-layout">
          <div className="staff-panel">
            {visibleStaff.length ? <div className="staff-list">{visibleStaff.map((member) => <StaffCard branches={branches} currentUserId={currentUserId} key={member.id} member={member} roles={roles} />)}</div> : <p className="empty-state">{staff.length ? "ไม่พบพนักงานตามคำค้นหา" : "ยังไม่มีพนักงาน เพิ่มบัญชีแรกด้วยปุ่ม “เพิ่มพนักงาน”"}</p>}
          </div>

        </div>
      </section>

      <section hidden={tab !== "roles"} aria-labelledby="role-list-heading" className="staff-section staff-roles-section">
        <div className="staff-section-heading"><div className="staff-list-title"><h2 id="role-list-heading">บทบาททั้งหมด</h2><span className="staff-count-badge">{roles.length} บทบาท</span></div><p>สร้างบทบาทตามตำแหน่งงาน แล้วนำไปมอบหมายแบบทุกสาขาหรือเฉพาะสาขา</p></div>
        <div className="staff-create-toolbar"><CreateDefaultRolesForm roles={roles} /><label className="staff-search"><StaffIcon kind="search" /><input className="staff-role-search" aria-label="ค้นหาบทบาท" placeholder="ค้นหาชื่อบทบาท..." value={roleQuery} onChange={(event) => setRoleQuery(event.target.value)} /></label><MenuDialog title="+ เพิ่มบทบาทใหม่" primary trigger={<><StaffIcon kind="plus" /><b className="staff-add-role-trigger-label">เพิ่มบทบาทใหม่</b></>}><CreateRoleForm /></MenuDialog></div>
        <div className="staff-role-layout">
          <div className="staff-role-table-wrap"><table className="staff-role-table"><thead><tr><th>บทบาท</th><th>สิทธิ์การใช้งาน</th><th>ผู้ใช้งาน</th><th>สถานะ</th><th><span className="sr-only">จัดการ</span></th></tr></thead><tbody>
            {visibleRoles.length ? visibleRoles.map((role) => <RoleCard key={role.id} role={role} />) : <tr><td colSpan={5}>ยังไม่มีบทบาท</td></tr>}
          </tbody></table></div>

        </div>
      </section>
    </div>
  );
}
