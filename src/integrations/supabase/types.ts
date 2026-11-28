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
      activity_logs: {
        Row: {
          activity_type: string
          ayah_count: number
          created_at: string
          duration_sec: number
          id: string
          lesson_id: string | null
          score: number | null
          user_id: string
        }
        Insert: {
          activity_type: string
          ayah_count?: number
          created_at?: string
          duration_sec?: number
          id?: string
          lesson_id?: string | null
          score?: number | null
          user_id?: string
        }
        Update: {
          activity_type?: string
          ayah_count?: number
          created_at?: string
          duration_sec?: number
          id?: string
          lesson_id?: string | null
          score?: number | null
          user_id?: string
        }
        Relationships: []
      }
      mushaf_bookmarks: {
        Row: {
          ayah_number: number
          created_at: string
          highlight_color: string | null
          id: string
          note: string | null
          page_number: number
          surah_id: number
          user_id: string
        }
        Insert: {
          ayah_number: number
          created_at?: string
          highlight_color?: string | null
          id?: string
          note?: string | null
          page_number: number
          surah_id: number
          user_id?: string
        }
        Update: {
          ayah_number?: number
          created_at?: string
          highlight_color?: string | null
          id?: string
          note?: string | null
          page_number?: number
          surah_id?: number
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          daily_streak: number
          id: string
          last_active_date: string | null
          name: string
          pro_ends_at: string | null
          pro_plan: string | null
          trial_ends_at: string
        }
        Insert: {
          created_at?: string
          daily_streak?: number
          id: string
          last_active_date?: string | null
          name?: string
          pro_ends_at?: string | null
          pro_plan?: string | null
          trial_ends_at?: string
        }
        Update: {
          created_at?: string
          daily_streak?: number
          id?: string
          last_active_date?: string | null
          name?: string
          pro_ends_at?: string | null
          pro_plan?: string | null
          trial_ends_at?: string
        }
        Relationships: []
      }
      user_hafalan_progress: {
        Row: {
          ayah_end: number
          ayah_start: number
          created_at: string
          id: string
          last_reviewed_at: string | null
          mastery_level: number
          next_review_at: string | null
          notes: string | null
          surah_id: number
          user_id: string
        }
        Insert: {
          ayah_end: number
          ayah_start: number
          created_at?: string
          id?: string
          last_reviewed_at?: string | null
          mastery_level?: number
          next_review_at?: string | null
          notes?: string | null
          surah_id: number
          user_id?: string
        }
        Update: {
          ayah_end?: number
          ayah_start?: number
          created_at?: string
          id?: string
          last_reviewed_at?: string | null
          mastery_level?: number
          next_review_at?: string | null
          notes?: string | null
          surah_id?: number
          user_id?: string
        }
        Relationships: []
      }
      user_tahsin_progress: {
        Row: {
          attempts_count: number
          best_ai_score: number | null
          lesson_id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          attempts_count?: number
          best_ai_score?: number | null
          lesson_id: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          attempts_count?: number
          best_ai_score?: number | null
          lesson_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_video_progress: {
        Row: {
          is_completed: boolean
          updated_at: string
          user_id: string
          video_lesson_id: string
          watched_seconds: number
        }
        Insert: {
          is_completed?: boolean
          updated_at?: string
          user_id?: string
          video_lesson_id: string
          watched_seconds?: number
        }
        Update: {
          is_completed?: boolean
          updated_at?: string
          user_id?: string
          video_lesson_id?: string
          watched_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_video_progress_video_lesson_id_fkey"
            columns: ["video_lesson_id"]
            isOneToOne: false
            referencedRelation: "video_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      video_courses: {
        Row: {
          category: string
          description: string
          id: string
          order_index: number
          title: string
        }
        Insert: {
          category: string
          description?: string
          id?: string
          order_index?: number
          title: string
        }
        Update: {
          category?: string
          description?: string
          id?: string
          order_index?: number
          title?: string
        }
        Relationships: []
      }
      video_lesson_media: {
        Row: {
          lesson_id: string
          video_url: string
        }
        Insert: {
          lesson_id: string
          video_url: string
        }
        Update: {
          lesson_id?: string
          video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_lesson_media_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: true
            referencedRelation: "video_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      video_lessons: {
        Row: {
          chapters: Json
          course_id: string
          duration_sec: number
          id: string
          is_pro_only: boolean
          notes: string
          order_index: number
          title: string
        }
        Insert: {
          chapters?: Json
          course_id: string
          duration_sec?: number
          id?: string
          is_pro_only?: boolean
          notes?: string
          order_index?: number
          title: string
        }
        Update: {
          chapters?: Json
          course_id?: string
          duration_sec?: number
          id?: string
          is_pro_only?: boolean
          notes?: string
          order_index?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "video_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      voucher_redemptions: {
        Row: {
          code: string
          created_at: string
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voucher_redemptions_code_fkey"
            columns: ["code"]
            isOneToOne: false
            referencedRelation: "vouchers"
            referencedColumns: ["code"]
          },
        ]
      }
      vouchers: {
        Row: {
          code: string
          days: number
          max_uses: number
          used_count: number
        }
        Insert: {
          code: string
          days: number
          max_uses?: number
          used_count?: number
        }
        Update: {
          code?: string
          days?: number
          max_uses?: number
          used_count?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_pro: {
        Args: { _plan: string; _voucher?: string }
        Returns: string
      }
      has_access: { Args: never; Returns: boolean }
      is_pro: { Args: never; Returns: boolean }
      log_activity: {
        Args: {
          _ayah?: number
          _duration?: number
          _lesson?: string
          _score?: number
          _type: string
        }
        Returns: undefined
      }
      membership_status: { Args: { _uid: string }; Returns: string }
      simulate_membership: { Args: { _state: string }; Returns: string }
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
