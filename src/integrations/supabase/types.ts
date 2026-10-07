export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      agent_activity: {
        Row: {
          agent: string
          at: string
          duration_ms: number
          id: string
          service: string | null
          severity: string
          status: string
          summary: string | null
          tool: string
          user_id: string | null
        }
        Insert: {
          agent?: string
          at?: string
          duration_ms?: number
          id?: string
          service?: string | null
          severity?: string
          status?: string
          summary?: string | null
          tool: string
          user_id?: string | null
        }
        Update: {
          agent?: string
          at?: string
          duration_ms?: number
          id?: string
          service?: string | null
          severity?: string
          status?: string
          summary?: string | null
          tool?: string
          user_id?: string | null
        }
        Relationships: []
      }
      alert_rules: {
        Row: {
          comparator: string
          cooldown_minutes: number
          created_at: string
          enabled: boolean
          id: string
          kind: string
          last_fired_at: string | null
          mute_days: string[]
          mute_end: string | null
          mute_start: string | null
          mute_until: string | null
          name: string
          notify_email: boolean
          notify_in_app: boolean
          notify_webhook: string | null
          service: string
          severity: string
          threshold: number
          updated_at: string
          user_id: string
          window_minutes: number
        }
        Insert: {
          comparator?: string
          cooldown_minutes?: number
          created_at?: string
          enabled?: boolean
          id?: string
          kind: string
          last_fired_at?: string | null
          mute_days?: string[]
          mute_end?: string | null
          mute_start?: string | null
          mute_until?: string | null
          name: string
          notify_email?: boolean
          notify_in_app?: boolean
          notify_webhook?: string | null
          service?: string
          severity?: string
          threshold?: number
          updated_at?: string
          user_id?: string
          window_minutes?: number
        }
        Update: {
          comparator?: string
          cooldown_minutes?: number
          created_at?: string
          enabled?: boolean
          id?: string
          kind?: string
          last_fired_at?: string | null
          mute_days?: string[]
          mute_end?: string | null
          mute_start?: string | null
          mute_until?: string | null
          name?: string
          notify_email?: boolean
          notify_in_app?: boolean
          notify_webhook?: string | null
          service?: string
          severity?: string
          threshold?: number
          updated_at?: string
          user_id?: string
          window_minutes?: number
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          channels: Json
          created_at: string
          id: string
          read: boolean
          rule_id: string | null
          service: string | null
          severity: string
          title: string
          user_id: string
        }
        Insert: {
          body?: string
          channels?: Json
          created_at?: string
          id?: string
          read?: boolean
          rule_id?: string | null
          service?: string | null
          severity?: string
          title: string
          user_id: string
        }
        Update: {
          body?: string
          channels?: Json
          created_at?: string
          id?: string
          read?: boolean
          rule_id?: string | null
          service?: string | null
          severity?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "alert_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      rca_followups: {
        Row: {
          answer: string
          created_at: string
          id: string
          question: string
          report_id: string
          user_id: string
        }
        Insert: {
          answer: string
          created_at?: string
          id?: string
          question: string
          report_id: string
          user_id: string
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          question?: string
          report_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rca_followups_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "rca_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      rca_reports: {
        Row: {
          analysis: string
          created_at: string
          id: string
          inputs: Json
          service: string
          time_range: string
          title: string
          user_id: string
        }
        Insert: {
          analysis: string
          created_at?: string
          id?: string
          inputs?: Json
          service?: string
          time_range?: string
          title: string
          user_id?: string
        }
        Update: {
          analysis?: string
          created_at?: string
          id?: string
          inputs?: Json
          service?: string
          time_range?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      telemetry_deploys: {
        Row: {
          at: string
          author: string
          duration: number
          env: string
          id: string
          service: string
          sha: string
          status: string
        }
        Insert: {
          at?: string
          author: string
          duration: number
          env: string
          id?: string
          service: string
          sha: string
          status: string
        }
        Update: {
          at?: string
          author?: string
          duration?: number
          env?: string
          id?: string
          service?: string
          sha?: string
          status?: string
        }
        Relationships: []
      }
      telemetry_incidents: {
        Row: {
          at: string
          id: string
          service: string
          severity: string
          status: string
          title: string
        }
        Insert: {
          at?: string
          id?: string
          service: string
          severity: string
          status: string
          title: string
        }
        Update: {
          at?: string
          id?: string
          service?: string
          severity?: string
          status?: string
          title?: string
        }
        Relationships: []
      }
      telemetry_integrations: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          ingest_token: string
          kind: string
          label: string
          last_seen_at: string | null
          service: string
          user_id: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          ingest_token?: string
          kind: string
          label?: string
          last_seen_at?: string | null
          service: string
          user_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          ingest_token?: string
          kind?: string
          label?: string
          last_seen_at?: string | null
          service?: string
          user_id?: string
        }
        Relationships: []
      }
      telemetry_logs: {
        Row: {
          at: string
          id: string
          level: string
          message: string
          service: string
        }
        Insert: {
          at?: string
          id?: string
          level: string
          message: string
          service: string
        }
        Update: {
          at?: string
          id?: string
          level?: string
          message?: string
          service?: string
        }
        Relationships: []
      }
      telemetry_metrics: {
        Row: {
          at: string
          cpu: number
          error_rate: number
          id: number
          latency: number
          mem: number
          net: number
          p95: number | null
          rps: number
          service: string | null
        }
        Insert: {
          at?: string
          cpu: number
          error_rate: number
          id?: number
          latency: number
          mem: number
          net: number
          p95?: number | null
          rps: number
          service?: string | null
        }
        Update: {
          at?: string
          cpu?: number
          error_rate?: number
          id?: number
          latency?: number
          mem?: number
          net?: number
          p95?: number | null
          rps?: number
          service?: string | null
        }
        Relationships: []
      }
      telemetry_traces: {
        Row: {
          at: string
          duration_ms: number
          error: boolean
          id: string
          service: string
          spans: Json
          trace_id: string
        }
        Insert: {
          at?: string
          duration_ms: number
          error?: boolean
          id?: string
          service: string
          spans?: Json
          trace_id: string
        }
        Update: {
          at?: string
          duration_ms?: number
          error?: boolean
          id?: string
          service?: string
          spans?: Json
          trace_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
