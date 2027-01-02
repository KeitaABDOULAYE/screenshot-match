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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      agenda_events: {
        Row: {
          created_at: string
          description: string
          ends_at: string
          id: string
          kind: string
          project_id: string | null
          revision: number
          starts_at: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          ends_at: string
          id?: string
          kind: string
          project_id?: string | null
          revision?: number
          starts_at: string
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          description?: string
          ends_at?: string
          id?: string
          kind?: string
          project_id?: string | null
          revision?: number
          starts_at?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agenda_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      architectural_plans: {
        Row: {
          created_at: string
          document: NonNullable<Json>
          id: string
          name: string
          project_id: string
          revision: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document: NonNullable<Json>
          id?: string
          name: string
          project_id: string
          revision?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          document?: NonNullable<Json>
          id?: string
          name?: string
          project_id?: string
          revision?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "architectural_plans_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      calculations: {
        Row: {
          created_at: string
          id: string
          inputs: NonNullable<Json>
          kind: string
          project_id: string
          report: NonNullable<Json>
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          inputs?: NonNullable<Json>
          kind: string
          project_id: string
          report?: NonNullable<Json>
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          inputs?: NonNullable<Json>
          kind?: string
          project_id?: string
          report?: NonNullable<Json>
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calculations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      course_content_pro: {
        Row: {
          content: NonNullable<Json>
          slug: string
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          slug: string
        }
        Update: {
          content?: NonNullable<Json>
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_content_pro_slug_fkey"
            columns: ["slug"]
            isOneToOne: true
            referencedRelation: "course_library"
            referencedColumns: ["slug"]
          },
        ]
      }
      course_library: {
        Row: {
          access: string
          category: string
          content: NonNullable<Json>
          level: string
          minutes: number
          published: boolean
          search_document: unknown
          slug: string
          summary: string
          title: string
        }
        ComputedFields: never
        Insert: {
          access?: string
          category: string
          content: NonNullable<Json>
          level: string
          minutes: number
          published?: boolean
          search_document?: never
          slug: string
          summary: string
          title: string
        }
        Update: {
          access?: string
          category?: string
          content?: NonNullable<Json>
          level?: string
          minutes?: number
          published?: boolean
          search_document?: never
          slug?: string
          summary?: string
          title?: string
        }
        Relationships: []
      }
      material_content_pro: {
        Row: {
          content: NonNullable<Json>
          slug: string
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          slug: string
        }
        Update: {
          content?: NonNullable<Json>
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "material_content_pro_slug_fkey"
            columns: ["slug"]
            isOneToOne: true
            referencedRelation: "material_library"
            referencedColumns: ["slug"]
          },
        ]
      }
      material_library: {
        Row: {
          access: string
          category: string
          name: string
          published: boolean
          scope: string
          search_document: unknown
          slug: string
          sources: NonNullable<Json>
          specs: string[]
          technical_search: string
          usage: string
        }
        ComputedFields: never
        Insert: {
          access?: string
          category: string
          name: string
          published?: boolean
          scope?: string
          search_document?: never
          slug: string
          sources?: NonNullable<Json>
          specs: string[]
          technical_search?: string
          usage: string
        }
        Update: {
          access?: string
          category?: string
          name?: string
          published?: boolean
          scope?: string
          search_document?: never
          slug?: string
          sources?: NonNullable<Json>
          specs?: string[]
          technical_search?: string
          usage?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          experience_level: string
          full_name: string
          id: string
          profession: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          experience_level?: string
          full_name?: string
          id: string
          profession?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          experience_level?: string
          full_name?: string
          id?: string
          profession?: string
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          created_at: string
          description: string
          id: string
          installation: NonNullable<Json>
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          installation?: NonNullable<Json>
          name: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          installation?: NonNullable<Json>
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      quiz_attempts: {
        Row: {
          answers: number[]
          corrections: NonNullable<Json>
          created_at: string
          id: string
          question_ids: string[]
          score: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers: number[]
          corrections?: NonNullable<Json>
          created_at?: string
          id: string
          question_ids: string[]
          score?: number
          user_id?: string
        }
        Update: {
          answers?: number[]
          corrections?: NonNullable<Json>
          created_at?: string
          id?: string
          question_ids?: string[]
          score?: number
          user_id?: string
        }
        Relationships: []
      }
      quiz_questions: {
        Row: {
          answer: number
          answer_mask: number | null
          choices: NonNullable<Json>
          diagram: Json | null
          id: string
          kind: string
          level: string
          published: boolean
          question: string
          resource: string
          theme: string
          why: string
        }
        ComputedFields: never
        Insert: {
          answer: number
          answer_mask?: number | null
          choices: NonNullable<Json>
          diagram?: Json | null
          id: string
          kind: string
          level: string
          published?: boolean
          question: string
          resource: string
          theme?: string
          why: string
        }
        Update: {
          answer?: number
          answer_mask?: number | null
          choices?: NonNullable<Json>
          diagram?: Json | null
          id?: string
          kind?: string
          level?: string
          published?: boolean
          question?: string
          resource?: string
          theme?: string
          why?: string
        }
        Relationships: []
      }
      standards_library: {
        Row: {
          access: string
          category: string
          checked_on: string
          designation: string
          edition: string
          limits: string
          notions: string[]
          objective: string
          published: boolean
          scope: string
          search_document: unknown
          slug: string
          source_name: string
          source_url: string
          title: string
        }
        ComputedFields: never
        Insert: {
          access?: string
          category: string
          checked_on?: string
          designation: string
          edition: string
          limits: string
          notions: string[]
          objective: string
          published?: boolean
          scope: string
          search_document?: never
          slug: string
          source_name: string
          source_url: string
          title: string
        }
        Update: {
          access?: string
          category?: string
          checked_on?: string
          designation?: string
          edition?: string
          limits?: string
          notions?: string[]
          objective?: string
          published?: boolean
          scope?: string
          search_document?: never
          slug?: string
          source_name?: string
          source_url?: string
          title?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string
          pro_until: string | null
          trial_ends_at: string | null
          trial_started_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          pro_until?: string | null
          trial_ends_at?: string | null
          trial_started_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          pro_until?: string | null
          trial_ends_at?: string | null
          trial_started_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_pro: { Args: { _user_id: string }; Returns: boolean }
      quiz_pick: {
        Args: { _excluded?: string[]; _level?: string }
        Returns: {
          answer: number
          answer_mask: number | null
          choices: NonNullable<Json>
          diagram: Json | null
          id: string
          kind: string
          level: string
          published: boolean
          question: string
          resource: string
          theme: string
          why: string
        }[]
        SetofOptions: {
          from: "*"
          to: "quiz_questions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      quiz_pick_theme: {
        Args: { _excluded?: string[]; _level?: string; _theme?: string }
        Returns: {
          answer: number
          answer_mask: number | null
          choices: NonNullable<Json>
          diagram: Json | null
          id: string
          kind: string
          level: string
          published: boolean
          question: string
          resource: string
          theme: string
          why: string
        }[]
        SetofOptions: {
          from: "*"
          to: "quiz_questions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      quiz_theme_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          level: string
          question_count: number
          theme: string
        }[]
      }
      start_trial: { Args: Record<PropertyKey, never>; Returns: string }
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
