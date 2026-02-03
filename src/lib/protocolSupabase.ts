import { supabase } from "@/integrations/supabase/client";
import type { ProtocolDefinition, ProtocolRequirementResponse } from "./types";

function mapProtocolRow(row: any): ProtocolDefinition {
  return {
    stepId: row.step_id,
    name: row.name,
    owner: row.owner,
    formType: row.form_type,
    formConfig: row.form_config ?? {},
    sortOrder: row.sort_order ?? 0,
  };
}

function mapResponseRow(row: any): ProtocolRequirementResponse {
  return {
    id: row.id,
    projectId: row.project_id,
    stepId: row.step_id,
    payload: row.payload ?? {},
    completedAt: row.completed_at,
    updatedAt: row.updated_at,
  };
}

export async function listProtocolDefinitions(): Promise<ProtocolDefinition[]> {
  const { data, error } = await (supabase as any)
    .from("protocol_definitions")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) {
    console.error("listProtocolDefinitions", error);
    return [];
  }
  return (data ?? []).map(mapProtocolRow);
}

export async function getProtocolResponse(
  projectId: string,
  stepId: number
): Promise<ProtocolRequirementResponse | null> {
  const { data, error } = await (supabase as any)
    .from("protocol_requirement_responses")
    .select("*")
    .eq("project_id", projectId)
    .eq("step_id", stepId)
    .maybeSingle();
  if (error) {
    console.error("getProtocolResponse", error);
    return null;
  }
  return data ? mapResponseRow(data) : null;
}

export async function upsertProtocolResponse(
  projectId: string,
  stepId: number,
  payload: Record<string, unknown>
): Promise<ProtocolRequirementResponse | null> {
  const { data, error } = await (supabase as any)
    .from("protocol_requirement_responses")
    .upsert(
      {
        project_id: projectId,
        step_id: stepId,
        payload,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "project_id,step_id" }
    )
    .select()
    .single();
  if (error) {
    console.error("upsertProtocolResponse", error);
    return null;
  }
  return data ? mapResponseRow(data) : null;
}
