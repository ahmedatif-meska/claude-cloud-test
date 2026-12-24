import type { Database } from "@/lib/database.types";

type Tables = Database["public"]["Tables"];
export type Profile = Tables["profiles"]["Row"];
export type Lead = Tables["leads"]["Row"];
export type Deal = Tables["deals"]["Row"];
export type LeadStatus = Database["public"]["Enums"]["lead_status"];
export type DealStage = Database["public"]["Enums"]["deal_stage"];

/** "mine" is the user panel, "all" is the admin panel. */
export type Scope = "mine" | "all";
export type Person = Pick<Profile, "id" | "full_name" | "email">;

export const LEAD_STATUSES = ["new", "contacted", "qualified", "converted", "lost"] as const;
export const DEAL_STAGES = ["new", "proposal", "negotiation", "won", "lost"] as const;
export const OPEN_STAGES: readonly DealStage[] = ["new", "proposal", "negotiation"];

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  converted: "Converted",
  lost: "Lost",
};

export const DEAL_STAGE_LABEL: Record<DealStage, string> = {
  new: "New",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

export const LEAD_SOURCES = ["Website", "Referral", "LinkedIn", "Event", "Cold outreach", "Other"];

export const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || "EGP";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: CURRENCY,
  trailingZeroDisplay: "stripIfInteger",
});
const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export const formatMoney = (value: number) => money.format(value);
export const formatDate = (value: string) => day.format(new Date(value));
export const personName = (person: Person) => person.full_name || person.email;
