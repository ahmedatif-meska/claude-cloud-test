"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { DEAL_STAGES, LEAD_STATUSES, type DealStage, type LeadStatus } from "@/lib/crm";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/components/action-form";

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} is too long.`)
    .transform((value) => value || null);

const ownerField = z.union([z.uuid(), z.literal("").transform(() => null)]).optional();
const amount = z.coerce
  .number("Enter the value as a number.")
  .min(0, "The value can't be negative.")
  .max(999_999_999_999, "That value is too large.");

const leadFields = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(160, "That name is too long."),
  company: optionalText(160, "Company"),
  email: z.union([z.literal("").transform(() => null), z.email("Enter a valid email address.")]),
  phone: optionalText(40, "Phone"),
  source: optionalText(80, "Source"),
  status: z.enum(LEAD_STATUSES),
  notes: optionalText(4000, "Notes"),
  owner_id: ownerField,
});

const dealFields = z.object({
  title: z.string().trim().min(1, "Enter a title.").max(160, "That title is too long."),
  company: optionalText(160, "Company"),
  value: amount,
  stage: z.enum(DEAL_STAGES),
  expected_close: z.union([z.literal("").transform(() => null), z.iso.date("Enter a valid date.")]),
  notes: optionalText(4000, "Notes"),
  owner_id: ownerField,
});

const id = z.uuid();
const GONE = "This record no longer exists, or you no longer have access to it.";

function done(message: string): FormState {
  revalidatePath("/", "layout");
  return { ok: true, message };
}

export async function saveLead(
  leadId: string | null,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const viewer = await requireUser();
  const parsed = leadFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { owner_id, ...fields } = parsed.data;
  // Only admins assign records. Everyone else's stay with their owner.
  const values =
    viewer.role === "admin" && owner_id !== undefined ? { ...fields, owner_id } : fields;

  const supabase = await createClient();
  if (leadId) {
    const { data, error } = await supabase
      .from("leads")
      .update(values)
      .eq("id", id.parse(leadId))
      .select("id");
    if (error) return { error: error.message };
    if (!data.length) return { error: GONE };
    return done("Lead saved");
  }
  const { error } = await supabase.from("leads").insert(values);
  if (error) return { error: error.message };
  return done("Lead added");
}

export async function setLeadStatus(leadId: string, status: LeadStatus): Promise<FormState> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .update({ status: z.enum(LEAD_STATUSES).parse(status) })
    .eq("id", id.parse(leadId))
    .select("id");
  if (error) return { error: error.message };
  if (!data.length) return { error: GONE };
  return done("Status updated");
}

export async function convertLead(
  leadId: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  await requireUser();
  const parsed = dealFields.pick({ title: true, value: true }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.rpc("convert_lead", {
    p_lead_id: id.parse(leadId),
    p_title: parsed.data.title,
    p_value: parsed.data.value,
  });
  if (error?.code === "P0002") return { error: GONE };
  if (error) return { error: error.message };
  return done("Deal created");
}

export async function saveDeal(
  dealId: string | null,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const viewer = await requireUser();
  const parsed = dealFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { owner_id, ...fields } = parsed.data;
  const values =
    viewer.role === "admin" && owner_id !== undefined ? { ...fields, owner_id } : fields;

  const supabase = await createClient();
  if (dealId) {
    const { data, error } = await supabase
      .from("deals")
      .update(values)
      .eq("id", id.parse(dealId))
      .select("id");
    if (error) return { error: error.message };
    if (!data.length) return { error: GONE };
    return done("Deal saved");
  }
  const { error } = await supabase.from("deals").insert(values);
  if (error) return { error: error.message };
  return done("Deal added");
}

export async function moveDeal(dealId: string, stage: DealStage): Promise<FormState> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("deals")
    .update({ stage: z.enum(DEAL_STAGES).parse(stage) })
    .eq("id", id.parse(dealId))
    .select("id");
  if (error) return { error: error.message };
  if (!data.length) return { error: GONE };
  return done("Deal moved");
}

export async function deleteRecord(table: "leads" | "deals", recordId: string): Promise<FormState> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(z.enum(["leads", "deals"]).parse(table))
    .delete()
    .eq("id", id.parse(recordId))
    .select("id");
  if (error) return { error: error.message };
  if (!data.length) return { error: GONE };
  return done(table === "leads" ? "Lead deleted" : "Deal deleted");
}
