import "server-only";
import { createClient } from "@/lib/supabase/server";
import {
  DEAL_STAGES,
  type Deal,
  type DealStage,
  type Lead,
  type LeadStatus,
  type Person,
  type Profile,
  type Scope,
} from "@/lib/crm";

export const LEADS_PER_PAGE = 25;
export const DEALS_PER_STAGE = 50;

// Characters with a meaning in PostgREST filters or LIKE patterns.
const searchTerm = (q: string) => q.replace(/[\\"%*]/g, " ").trim().slice(0, 100);

export async function getPeople(): Promise<Person[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .order("full_name");
  if (error) throw new Error(`Could not load people: ${error.message}`);
  return data;
}

export async function getProfiles(): Promise<Profile[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("is_active")
    .order("created_at");
  if (error) throw new Error(`Could not load users: ${error.message}`);
  return data;
}

export async function getLeads(
  viewer: Profile,
  scope: Scope,
  filters: { q: string; status?: LeadStatus; page: number },
): Promise<{ leads: Lead[]; total: number }> {
  const supabase = await createClient();
  let query = supabase.from("leads").select("*", { count: "exact" });
  if (scope === "mine") query = query.eq("owner_id", viewer.id);
  if (filters.status) query = query.eq("status", filters.status);
  const q = searchTerm(filters.q);
  if (q) {
    query = query.or(
      ["name", "company", "email", "phone"].map((c) => `${c}.ilike."%${q}%"`).join(","),
    );
  }
  const from = (filters.page - 1) * LEADS_PER_PAGE;
  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, from + LEADS_PER_PAGE - 1);
  // The requested page is past the last one.
  if (error?.code === "PGRST103") return { leads: [], total: 0 };
  if (error) throw new Error(`Could not load leads: ${error.message}`);
  return { leads: data, total: count ?? 0 };
}

export type StageColumn = { stage: DealStage; deals: Deal[]; count: number; value: number };

export async function getDealBoard(
  viewer: Profile,
  scope: Scope,
  q: string,
): Promise<StageColumn[]> {
  const supabase = await createClient();
  const term = searchTerm(q);
  const totals = await getDealTotals(viewer, scope);

  return Promise.all(
    DEAL_STAGES.map(async (stage) => {
      let query = supabase.from("deals").select("*", { count: "exact" }).eq("stage", stage);
      if (scope === "mine") query = query.eq("owner_id", viewer.id);
      if (term) query = query.or(`title.ilike."%${term}%",company.ilike."%${term}%"`);
      const { data, count, error } = await query
        .order("updated_at", { ascending: false })
        .limit(DEALS_PER_STAGE);
      if (error) throw new Error(`Could not load deals: ${error.message}`);
      return {
        stage,
        deals: data,
        count: count ?? 0,
        value: term
          ? data.reduce((sum, deal) => sum + deal.value, 0)
          : totals.filter((t) => t.stage === stage).reduce((sum, t) => sum + t.value, 0),
      };
    }),
  );
}

export type LeadTotal = { owner_id: string | null; status: LeadStatus; count: number };
export type DealTotal = {
  owner_id: string | null;
  stage: DealStage;
  count: number;
  value: number;
};

export async function getLeadTotals(viewer: Profile, scope: Scope): Promise<LeadTotal[]> {
  const supabase = await createClient();
  let query = supabase.from("lead_totals").select("*");
  if (scope === "mine") query = query.eq("owner_id", viewer.id);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load lead totals: ${error.message}`);
  return data.map((row) => ({
    owner_id: row.owner_id,
    status: row.status!,
    count: row.count ?? 0,
  }));
}

export async function getDealTotals(viewer: Profile, scope: Scope): Promise<DealTotal[]> {
  const supabase = await createClient();
  let query = supabase.from("deal_totals").select("*");
  if (scope === "mine") query = query.eq("owner_id", viewer.id);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load deal totals: ${error.message}`);
  return data.map((row) => ({
    owner_id: row.owner_id,
    stage: row.stage!,
    count: row.count ?? 0,
    value: Number(row.value ?? 0),
  }));
}
