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
      admin_sessions: {
        Row: {
          expires_at: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          token_hash: string
        }
        Update: {
          expires_at?: string
          token_hash?: string
        }
        Relationships: []
      }
      admin_templates: {
        Row: {
          category: string
          created_at: string
          html: string
          id: string
          premium: boolean
          published: boolean
          slug: string
          thumbnail: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          html?: string
          id?: string
          premium?: boolean
          published?: boolean
          slug: string
          thumbnail?: string
          title: string
        }
        Update: {
          category?: string
          created_at?: string
          html?: string
          id?: string
          premium?: boolean
          published?: boolean
          slug?: string
          thumbnail?: string
          title?: string
        }
        Relationships: []
      }
      ai_template_drafts: {
        Row: {
          html: string
          id: string
          messages: NonNullable<Json>
          template_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          html?: string
          id?: string
          messages?: NonNullable<Json>
          template_id?: string | null
          title?: string
          updated_at?: string
        }
        Update: {
          html?: string
          id?: string
          messages?: NonNullable<Json>
          template_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_template_drafts_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "admin_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          avatar: string
          content: string
          created_at: string
          id: string
          image_path: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar?: string
          content?: string
          created_at?: string
          id?: string
          image_path?: string
          name: string
          user_id: string
        }
        Update: {
          avatar?: string
          content?: string
          created_at?: string
          id?: string
          image_path?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      media_library: {
        Row: {
          created_at: string
          id: string
          kind: string
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          title: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          title?: string
          url?: string
        }
        Relationships: []
      }
      message_replies: {
        Row: {
          content: string
          created_at: string
          id: string
          message_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          message_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          message_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_replies_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "personal_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_requests: {
        Row: {
          amount: number
          created_at: string
          email: string
          id: string
          method: string
          name: string
          proof_path: string
          status: string
          template_id: string
          user_id: string
          voucher_code: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          email?: string
          id?: string
          method?: string
          name?: string
          proof_path: string
          status?: string
          template_id?: string
          user_id: string
          voucher_code?: string
        }
        Update: {
          amount?: number
          created_at?: string
          email?: string
          id?: string
          method?: string
          name?: string
          proof_path?: string
          status?: string
          template_id?: string
          user_id?: string
          voucher_code?: string
        }
        Relationships: []
      }
      payment_settings: {
        Row: {
          id: number
          methods: NonNullable<Json>
          note: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          methods?: NonNullable<Json>
          note?: string
          updated_at?: string
        }
        Update: {
          id?: number
          methods?: NonNullable<Json>
          note?: string
          updated_at?: string
        }
        Relationships: []
      }
      personal_messages: {
        Row: {
          created_at: string
          id: string
          music: string
          music_path: string
          opened_at: string | null
          owner_hash: string
          photo_path: string
          recipient: string
          sender: string
          short_code: string | null
          slides: NonNullable<Json>
          template_id: string
          template_options: NonNullable<Json>
          wallpaper: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          music?: string
          music_path?: string
          opened_at?: string | null
          owner_hash: string
          photo_path?: string
          recipient: string
          sender: string
          short_code?: string | null
          slides: NonNullable<Json>
          template_id: string
          template_options?: NonNullable<Json>
          wallpaper?: string
          whatsapp?: string
        }
        Update: {
          created_at?: string
          id?: string
          music?: string
          music_path?: string
          opened_at?: string | null
          owner_hash?: string
          photo_path?: string
          recipient?: string
          sender?: string
          short_code?: string | null
          slides?: NonNullable<Json>
          template_id?: string
          template_options?: NonNullable<Json>
          wallpaper?: string
          whatsapp?: string
        }
        Relationships: []
      }
      premium_users: {
        Row: {
          email: string
          granted_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email?: string
          granted_at?: string
          user_id: string
        }
        Update: {
          email?: string
          granted_at?: string
          user_id?: string
        }
        Relationships: []
      }
      site_animation_settings: {
        Row: {
          enabled: boolean
          id: number
          style: string
          theme: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          id?: number
          style?: string
          theme?: string
        }
        Update: {
          enabled?: boolean
          id?: number
          style?: string
          theme?: string
        }
        Relationships: []
      }
      template_settings: {
        Row: {
          premium: boolean
          template_id: string
        }
        ComputedFields: never
        Insert: {
          premium?: boolean
          template_id: string
        }
        Update: {
          premium?: boolean
          template_id?: string
        }
        Relationships: []
      }
      vouchers: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          id: string
          percent: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          expires_at: string
          id?: string
          percent: number
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          percent?: number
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
