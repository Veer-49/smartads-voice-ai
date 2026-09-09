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
      admins: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          notifications_enabled: boolean
          phone: string | null
          timezone: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          notifications_enabled?: boolean
          phone?: string | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          notifications_enabled?: boolean
          phone?: string | null
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_settings: {
        Row: {
          ai_name: string
          callback_enabled: boolean
          enabled: boolean
          greeting: string
          human_transfer_enabled: boolean
          human_transfer_number: string | null
          id: string
          lead_collection_enabled: boolean
          llm_model: string
          max_call_duration: number
          personality: string
          primary_language: string
          recording_enabled: boolean
          response_length: string
          supported_languages: string[]
          transcript_enabled: boolean
          updated_at: string
        }
        Insert: {
          ai_name?: string
          callback_enabled?: boolean
          enabled?: boolean
          greeting?: string
          human_transfer_enabled?: boolean
          human_transfer_number?: string | null
          id?: string
          lead_collection_enabled?: boolean
          llm_model?: string
          max_call_duration?: number
          personality?: string
          primary_language?: string
          recording_enabled?: boolean
          response_length?: string
          supported_languages?: string[]
          transcript_enabled?: boolean
          updated_at?: string
        }
        Update: {
          ai_name?: string
          callback_enabled?: boolean
          enabled?: boolean
          greeting?: string
          human_transfer_enabled?: boolean
          human_transfer_number?: string | null
          id?: string
          lead_collection_enabled?: boolean
          llm_model?: string
          max_call_duration?: number
          personality?: string
          primary_language?: string
          recording_enabled?: boolean
          response_length?: string
          supported_languages?: string[]
          transcript_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      business_information: {
        Row: {
          advertising_solutions: string
          company_description: string
          contact_information: string
          faqs: string
          id: string
          important_instructions: string
          packages: string
          policies: string
          pricing: string
          services: string
          updated_at: string
          working_process: string
        }
        Insert: {
          advertising_solutions?: string
          company_description?: string
          contact_information?: string
          faqs?: string
          id?: string
          important_instructions?: string
          packages?: string
          policies?: string
          pricing?: string
          services?: string
          updated_at?: string
          working_process?: string
        }
        Update: {
          advertising_solutions?: string
          company_description?: string
          contact_information?: string
          faqs?: string
          id?: string
          important_instructions?: string
          packages?: string
          policies?: string
          pricing?: string
          services?: string
          updated_at?: string
          working_process?: string
        }
        Relationships: []
      }
      call_outcomes: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          label: string
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          label: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          label?: string
        }
        Relationships: []
      }
      call_transcripts: {
        Row: {
          call_id: string
          created_at: string
          id: string
          language: string
          speaker: string
          text: string
          timestamp: string
        }
        Insert: {
          call_id: string
          created_at?: string
          id?: string
          language?: string
          speaker: string
          text: string
          timestamp?: string
        }
        Update: {
          call_id?: string
          created_at?: string
          id?: string
          language?: string
          speaker?: string
          text?: string
          timestamp?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_transcripts_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "calls"
            referencedColumns: ["id"]
          },
        ]
      }
      calls: {
        Row: {
          caller_name: string | null
          caller_phone: string
          created_at: string
          duration: number
          end_time: string | null
          error_message: string | null
          follow_up_required: boolean
          id: string
          language: string
          lead_captured: boolean
          outcome: string | null
          provider: string | null
          provider_call_id: string | null
          recording_url: string | null
          routing_type: string
          start_time: string
          status: string
          summary: string | null
          to_number: string | null
          updated_at: string
        }
        Insert: {
          caller_name?: string | null
          caller_phone: string
          created_at?: string
          duration?: number
          end_time?: string | null
          error_message?: string | null
          follow_up_required?: boolean
          id?: string
          language?: string
          lead_captured?: boolean
          outcome?: string | null
          provider?: string | null
          provider_call_id?: string | null
          recording_url?: string | null
          routing_type?: string
          start_time?: string
          status?: string
          summary?: string | null
          to_number?: string | null
          updated_at?: string
        }
        Update: {
          caller_name?: string | null
          caller_phone?: string
          created_at?: string
          duration?: number
          end_time?: string | null
          error_message?: string | null
          follow_up_required?: boolean
          id?: string
          language?: string
          lead_captured?: boolean
          outcome?: string | null
          provider?: string | null
          provider_call_id?: string | null
          recording_url?: string | null
          routing_type?: string
          start_time?: string
          status?: string
          summary?: string | null
          to_number?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      follow_ups: {
        Row: {
          assigned_to: string | null
          business_name: string | null
          call_id: string | null
          callback_date: string | null
          callback_time: string | null
          created_at: string
          customer_name: string | null
          id: string
          lead_id: string | null
          notes: string | null
          phone: string
          status: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          business_name?: string | null
          call_id?: string | null
          callback_date?: string | null
          callback_time?: string | null
          created_at?: string
          customer_name?: string | null
          id?: string
          lead_id?: string | null
          notes?: string | null
          phone: string
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          business_name?: string | null
          call_id?: string | null
          callback_date?: string | null
          callback_time?: string | null
          created_at?: string
          customer_name?: string | null
          id?: string
          lead_id?: string | null
          notes?: string | null
          phone?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_ups_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "calls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      holidays: {
        Row: {
          ai_enabled: boolean
          created_at: string
          holiday_date: string
          human_unavailable: boolean
          id: string
          name: string
          notes: string | null
        }
        Insert: {
          ai_enabled?: boolean
          created_at?: string
          holiday_date: string
          human_unavailable?: boolean
          id?: string
          name: string
          notes?: string | null
        }
        Update: {
          ai_enabled?: boolean
          created_at?: string
          holiday_date?: string
          human_unavailable?: boolean
          id?: string
          name?: string
          notes?: string | null
        }
        Relationships: []
      }
      leads: {
        Row: {
          advertising_requirement: string | null
          assigned_to: string | null
          budget: string | null
          business_category: string | null
          business_name: string | null
          call_id: string | null
          created_at: string
          id: string
          location: string | null
          name: string | null
          notes: string | null
          phone: string
          preferred_callback_time: string | null
          source: string
          status: string
          updated_at: string
        }
        Insert: {
          advertising_requirement?: string | null
          assigned_to?: string | null
          budget?: string | null
          business_category?: string | null
          business_name?: string | null
          call_id?: string | null
          created_at?: string
          id?: string
          location?: string | null
          name?: string | null
          notes?: string | null
          phone: string
          preferred_callback_time?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          advertising_requirement?: string | null
          assigned_to?: string | null
          budget?: string | null
          business_category?: string | null
          business_name?: string | null
          call_id?: string | null
          created_at?: string
          id?: string
          location?: string | null
          name?: string | null
          notes?: string | null
          phone?: string
          preferred_callback_time?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "calls"
            referencedColumns: ["id"]
          },
        ]
      }
      phone_numbers: {
        Row: {
          ai_routing_enabled: boolean
          connection_status: string
          created_at: string
          id: string
          is_active: boolean
          label: string | null
          last_call_at: string | null
          last_error: string | null
          last_webhook_at: string | null
          phone_number: string
          provider: string
          updated_at: string
          webhook_status: string
          webhook_url: string | null
        }
        Insert: {
          ai_routing_enabled?: boolean
          connection_status?: string
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string | null
          last_call_at?: string | null
          last_error?: string | null
          last_webhook_at?: string | null
          phone_number: string
          provider?: string
          updated_at?: string
          webhook_status?: string
          webhook_url?: string | null
        }
        Update: {
          ai_routing_enabled?: boolean
          connection_status?: string
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string | null
          last_call_at?: string | null
          last_error?: string | null
          last_webhook_at?: string | null
          phone_number?: string
          provider?: string
          updated_at?: string
          webhook_status?: string
          webhook_url?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      working_hours: {
        Row: {
          ai_after_hours_enabled: boolean
          close_time: string
          day_of_week: number
          id: string
          is_open: boolean
          open_time: string
          timezone: string
          updated_at: string
        }
        Insert: {
          ai_after_hours_enabled?: boolean
          close_time?: string
          day_of_week: number
          id?: string
          is_open?: boolean
          open_time?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          ai_after_hours_enabled?: boolean
          close_time?: string
          day_of_week?: number
          id?: string
          is_open?: boolean
          open_time?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "agent"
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
    Enums: {
      app_role: ["admin", "agent"],
    },
  },
} as const
