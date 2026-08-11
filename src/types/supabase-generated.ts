/**
 * Hand-typed Supabase database shape.
 *
 * TODO(regen): replace with `npx supabase gen types typescript --linked > src/types/supabase-generated.ts`
 * once a developer with DB access runs the generator. Until then this is the manual source
 * of truth, kept in sync with `/supabase/migrations/*.sql`.
 */

export interface TelemetryMetricRow {
  id: number;
  at: string;
  rps: number;
  latency: number;
  cpu: number;
  mem: number;
  net: number;
  error_rate: number;
}

export type TelemetryLogLevel = "info" | "warn" | "error" | "debug";

export interface TelemetryLogRow {
  id: string;
  level: TelemetryLogLevel;
  service: string;
  message: string;
  at: string;
}

export type TelemetryDeployStatus = "success" | "failed" | "running";
export type EnvKind = "prod" | "staging" | "dev";

export interface TelemetryDeployRow {
  id: string;
  service: string;
  sha: string;
  author: string;
  status: TelemetryDeployStatus;
  env: EnvKind;
  duration: number;
  at: string;
}

export type IncidentSeverity = "sev1" | "sev2" | "sev3";
export type IncidentStatus = "open" | "ack" | "resolved";

export interface TelemetryIncidentRow {
  id: string;
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  service: string;
  at: string;
}

export type TeamMemberDbRole = "admin" | "developer" | "viewer";
export type TeamMemberDbStatus = "active" | "pending" | "suspended";

export interface TelemetryTeamMemberRow {
  id: string;
  email: string;
  full_name: string;
  role: TeamMemberDbRole;
  status: TeamMemberDbStatus;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      telemetry_metrics: {
        Row: TelemetryMetricRow;
        Insert: Omit<TelemetryMetricRow, "id">;
        Update: Partial<TelemetryMetricRow>;
      };
      telemetry_logs: {
        Row: TelemetryLogRow;
        Insert: Omit<TelemetryLogRow, "id" | "at">;
        Update: Partial<TelemetryLogRow>;
      };
      telemetry_deploys: {
        Row: TelemetryDeployRow;
        Insert: Omit<TelemetryDeployRow, "id" | "at">;
        Update: Partial<TelemetryDeployRow>;
      };
      telemetry_incidents: {
        Row: TelemetryIncidentRow;
        Insert: Omit<TelemetryIncidentRow, "id" | "at">;
        Update: Partial<TelemetryIncidentRow>;
      };
      team_members: {
        Row: TelemetryTeamMemberRow;
        Insert: Omit<TelemetryTeamMemberRow, "id" | "created_at">;
        Update: Partial<TelemetryTeamMemberRow>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
