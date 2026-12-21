import { z } from "zod";

const label = z.string().trim().min(1).max(60);
export const optionGroupsSchema = z.array(z.object({
  name: label,
  required: z.boolean(),
  choices: z.array(label).min(1).max(12),
})).max(6).refine(
  (groups) => new Set(groups.map((group) => group.name)).size === groups.length &&
    groups.every((group) => new Set(group.choices).size === group.choices.length),
  "ชื่อตัวเลือกต้องไม่ซ้ำกัน",
);

export type OptionGroup = z.infer<typeof optionGroupsSchema>[number];
export type OptionSelections = Record<string, string>;

export function readOptionGroups(value: unknown): OptionGroup[] {
  const result = optionGroupsSchema.safeParse(value);
  return result.success ? result.data : [];
}

export function formatOrderNote(groups: OptionGroup[], selections: unknown, note: unknown): string | null {
  if (typeof note !== "undefined" && (typeof note !== "string" || note.length > 200)) throw new Error("โน้ตไม่ถูกต้อง");
  if (!selections || typeof selections !== "object" || Array.isArray(selections)) throw new Error("ตัวเลือกไม่ถูกต้อง");
  const selected = selections as Record<string, unknown>;
  if (Object.keys(selected).some((name) => !groups.some((group) => group.name === name))) throw new Error("ตัวเลือกเปลี่ยนแล้ว กรุณาเลือกใหม่");
  const parts: string[] = [];
  for (const group of groups) {
    const choice = selected[group.name];
    if (choice === undefined || choice === "") {
      if (group.required) throw new Error(`กรุณาเลือก${group.name}`);
      continue;
    }
    if (typeof choice !== "string" || !group.choices.includes(choice)) throw new Error("ตัวเลือกเปลี่ยนแล้ว กรุณาเลือกใหม่");
    parts.push(`${group.name}: ${choice}`);
  }
  if (typeof note === "string" && note.trim()) parts.push(`หมายเหตุ: ${note.trim()}`);
  return parts.join(" · ") || null;
}
