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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_config: {
        Row: {
          id: boolean
          user_id: string
        }
        Insert: {
          id?: boolean
          user_id: string
        }
        Update: {
          id?: boolean
          user_id?: string
        }
        Relationships: []
      }
      contact_methods: {
        Row: {
          created_at: string
          icon_key: string
          id: string
          label: string
          method_type: string
          sort_order: number
          updated_at: string
          value: string
        }
        Insert: {
          created_at?: string
          icon_key?: string
          id?: string
          label: string
          method_type: string
          sort_order?: number
          updated_at?: string
          value: string
        }
        Update: {
          created_at?: string
          icon_key?: string
          id?: string
          label?: string
          method_type?: string
          sort_order?: number
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      education_entries: {
        Row: {
          created_at: string
          date_range: string | null
          description: string | null
          id: string
          institution: string
          profile_id: boolean
          qualification_or_course: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          date_range?: string | null
          description?: string | null
          id?: string
          institution: string
          profile_id?: boolean
          qualification_or_course: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          date_range?: string | null
          description?: string | null
          id?: string
          institution?: string
          profile_id?: boolean
          qualification_or_course?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "education_entries_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile_content"
            referencedColumns: ["id"]
          },
        ]
      }
      experience_entries: {
        Row: {
          created_at: string
          date_range: string | null
          description: string | null
          id: string
          organization: string
          profile_id: boolean
          role: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          date_range?: string | null
          description?: string | null
          id?: string
          organization: string
          profile_id?: boolean
          role: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          date_range?: string | null
          description?: string | null
          id?: string
          organization?: string
          profile_id?: boolean
          role?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "experience_entries_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile_content"
            referencedColumns: ["id"]
          },
        ]
      }
      homepage_content: {
        Row: {
          id: boolean
          intro_text: string
          primary_cta_href: string
          primary_cta_label: string
          role_text: string
          secondary_cta_href: string | null
          secondary_cta_label: string
          updated_at: string
        }
        Insert: {
          id?: boolean
          intro_text: string
          primary_cta_href?: string
          primary_cta_label?: string
          role_text?: string
          secondary_cta_href?: string | null
          secondary_cta_label?: string
          updated_at?: string
        }
        Update: {
          id?: boolean
          intro_text?: string
          primary_cta_href?: string
          primary_cta_label?: string
          role_text?: string
          secondary_cta_href?: string | null
          secondary_cta_label?: string
          updated_at?: string
        }
        Relationships: []
      }
      profile_content: {
        Row: {
          cv_storage_path: string | null
          id: boolean
          intro: string | null
          photo_storage_path: string | null
          updated_at: string
        }
        Insert: {
          cv_storage_path?: string | null
          id?: boolean
          intro?: string | null
          photo_storage_path?: string | null
          updated_at?: string
        }
        Update: {
          cv_storage_path?: string | null
          id?: boolean
          intro?: string | null
          photo_storage_path?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      profile_media_cleanup: {
        Row: {
          bucket_id: string
          created_at: string
          id: string
          storage_path: string
        }
        Insert: {
          bucket_id: string
          created_at?: string
          id?: string
          storage_path: string
        }
        Update: {
          bucket_id?: string
          created_at?: string
          id?: string
          storage_path?: string
        }
        Relationships: []
      }
      project_media: {
        Row: {
          alt_text: string
          created_at: string
          id: string
          is_main: boolean
          media_type: string
          mime_type: string
          project_id: string
          size_bytes: number
          sort_order: number
          storage_path: string
        }
        Insert: {
          alt_text: string
          created_at?: string
          id?: string
          is_main?: boolean
          media_type: string
          mime_type: string
          project_id: string
          size_bytes: number
          sort_order?: number
          storage_path: string
        }
        Update: {
          alt_text?: string
          created_at?: string
          id?: string
          is_main?: boolean
          media_type?: string
          mime_type?: string
          project_id?: string
          size_bytes?: number
          sort_order?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_media_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_media_cleanup: {
        Row: {
          created_at: string
          id: string
          project_id: string
          storage_path: string
        }
        Insert: {
          created_at?: string
          id?: string
          project_id: string
          storage_path: string
        }
        Update: {
          created_at?: string
          id?: string
          project_id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_media_cleanup_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_slugs: {
        Row: {
          created_at: string
          id: string
          is_current: boolean
          project_id: string
          slug: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_current?: boolean
          project_id: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          is_current?: boolean
          project_id?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_slugs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_technologies: {
        Row: {
          project_id: string
          sort_order: number
          technology_id: string
        }
        Insert: {
          project_id: string
          sort_order?: number
          technology_id: string
        }
        Update: {
          project_id?: string
          sort_order?: number
          technology_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_technologies_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_technologies_technology_id_fkey"
            columns: ["technology_id"]
            isOneToOne: false
            referencedRelation: "technologies"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          challenges_and_solutions: string | null
          created_at: string
          id: string
          key_features: string | null
          live_demo_url: string | null
          long_description: string | null
          name: string
          repository_url: string | null
          short_description: string
          sort_order: number
          status: string
          technical_details: string | null
          updated_at: string
          what_i_learned: string | null
        }
        Insert: {
          challenges_and_solutions?: string | null
          created_at?: string
          id?: string
          key_features?: string | null
          live_demo_url?: string | null
          long_description?: string | null
          name: string
          repository_url?: string | null
          short_description: string
          sort_order?: number
          status: string
          technical_details?: string | null
          updated_at?: string
          what_i_learned?: string | null
        }
        Update: {
          challenges_and_solutions?: string | null
          created_at?: string
          id?: string
          key_features?: string | null
          live_demo_url?: string | null
          long_description?: string | null
          name?: string
          repository_url?: string | null
          short_description?: string
          sort_order?: number
          status?: string
          technical_details?: string | null
          updated_at?: string
          what_i_learned?: string | null
        }
        Relationships: []
      }
      skill_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      skills: {
        Row: {
          category_id: string
          created_at: string
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "skills_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "skill_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      technologies: {
        Row: {
          id: string
          name: string
        }
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      visitor_messages: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message_body: string
          notification_attempted_at: string | null
          notification_status: string
          visitor_email: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message_body: string
          notification_attempted_at?: string | null
          notification_status?: string
          visitor_email: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message_body?: string
          notification_attempted_at?: string | null
          notification_status?: string
          visitor_email?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      consume_contact_submission_limit: {
        Args: { p_client_ip: string }
        Returns: number
      }
      delete_admin_technology: {
        Args: { p_confirmed_project_count?: number | null; p_technology_id: string }
        Returns: Json
      }
      is_designated_admin: { Args: never; Returns: boolean }
      save_admin_contact_methods: {
        Args: { p_methods: Json }
        Returns: {
          created_at: string
          icon_key: string
          id: string
          label: string
          method_type: string
          sort_order: number
          updated_at: string
          value: string
        }[]
        SetofOptions: {
          from: "*"
          to: "contact_methods"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      save_admin_project: {
        Args: {
          p_new_technology_names?: string[]
          p_project: Json
          p_project_id: string | null
          p_technology_ids?: string[]
        }
        Returns: string
      }
      save_admin_project_media_order: {
        Args: { p_media_ids: string[]; p_project_id: string }
        Returns: undefined
      }
      set_admin_project_media_main: {
        Args: { p_media_id: string }
        Returns: undefined
      }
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
