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
      chat_messages: {
        Row: {
          author_name: string
          body: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          author_name: string
          body: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Update: {
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_tasks: {
        Row: {
          created_at: string
          description: string
          game_id: string
          id: string
          min_seconds: number
          pending_update: boolean
          reward_coins: number
          task_date: string
          title: string
        }
        Insert: {
          created_at?: string
          description?: string
          game_id: string
          id?: string
          min_seconds?: number
          pending_update?: boolean
          reward_coins?: number
          task_date: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          game_id?: string
          id?: string
          min_seconds?: number
          pending_update?: boolean
          reward_coins?: number
          task_date?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_tasks_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      farcoin_balances: {
        Row: {
          balance: number
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      game_players: {
        Row: {
          first_played_at: string
          game_id: string
          player_key: string
        }
        Insert: {
          first_played_at?: string
          game_id: string
          player_key: string
        }
        Update: {
          first_played_at?: string
          game_id?: string
          player_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_players_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      game_purchases: {
        Row: {
          created_at: string
          game_id: string
          price: number
          user_id: string
        }
        Insert: {
          created_at?: string
          game_id: string
          price?: number
          user_id: string
        }
        Update: {
          created_at?: string
          game_id?: string
          price?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_purchases_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      game_submissions: {
        Row: {
          author_name: string
          category: string
          created_at: string
          description: string
          game_id: string | null
          id: string
          source_type: string
          source_url: string
          status: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          author_name: string
          category?: string
          created_at?: string
          description?: string
          game_id?: string | null
          id?: string
          source_type?: string
          source_url: string
          status?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          author_name?: string
          category?: string
          created_at?: string
          description?: string
          game_id?: string | null
          id?: string
          source_type?: string
          source_url?: string
          status?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_submissions_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      games: {
        Row: {
          author_name: string
          category: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          is_paid: boolean
          pending_update: boolean
          player_count: number
          plays: number
          price: number | null
          published: boolean
          redirect_url: string | null
          slug: string
          source_type: string
          source_url: string
          thumbnail_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          author_name?: string
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          is_paid?: boolean
          pending_update?: boolean
          player_count?: number
          plays?: number
          price?: number | null
          published?: boolean
          redirect_url?: string | null
          slug: string
          source_type?: string
          source_url: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author_name?: string
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          is_paid?: boolean
          pending_update?: boolean
          player_count?: number
          plays?: number
          price?: number | null
          published?: boolean
          redirect_url?: string | null
          slug?: string
          source_type?: string
          source_url?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      recently_played: {
        Row: {
          game_id: string
          played_at: string
          user_id: string
        }
        Insert: {
          game_id: string
          played_at?: string
          user_id: string
        }
        Update: {
          game_id?: string
          played_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recently_played_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      site_backgrounds: {
        Row: {
          admin_only: boolean
          created_at: string
          id: string
          image_path: string
          name: string
          published: boolean
        }
        Insert: {
          admin_only?: boolean
          created_at?: string
          id?: string
          image_path: string
          name: string
          published?: boolean
        }
        Update: {
          admin_only?: boolean
          created_at?: string
          id?: string
          image_path?: string
          name?: string
          published?: boolean
        }
        Relationships: []
      }
      site_news: {
        Row: {
          body: string
          created_at: string
          id: string
          pending_update: boolean
          published: boolean
          title: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          pending_update?: boolean
          published?: boolean
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          pending_update?: boolean
          published?: boolean
          title?: string
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          body: string
          created_at: string
          from_admin: boolean
          id: string
          sender_id: string
          thread_user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          from_admin?: boolean
          id?: string
          sender_id: string
          thread_user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          from_admin?: boolean
          id?: string
          sender_id?: string
          thread_user_id?: string
        }
        Relationships: []
      }
      task_completions: {
        Row: {
          completed_at: string
          task_id: string
          user_id: string
        }
        Insert: {
          completed_at?: string
          task_id: string
          user_id?: string
        }
        Update: {
          completed_at?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_completions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "daily_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_sessions: {
        Row: {
          started_at: string
          task_id: string
          user_id: string
        }
        Insert: {
          started_at?: string
          task_id: string
          user_id: string
        }
        Update: {
          started_at?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_sessions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "daily_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_adjust_farcoins: {
        Args: { _amount: number; _email: string; _set: boolean }
        Returns: number
      }
      admin_get_farcoins: {
        Args: { _email: string }
        Returns: {
          balance: number
          email: string
          user_id: string
        }[]
      }
      claim_task_reward: { Args: { _task_id: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_plays: { Args: { _game_id: string }; Returns: undefined }
      publish_pending_update: { Args: never; Returns: number }
      purchase_game: { Args: { _game_id: string }; Returns: number }
      record_game_visit: {
        Args: { _game_id: string; _player_key: string }
        Returns: undefined
      }
      review_game_submission: {
        Args: { _approve: boolean; _submission_id: string }
        Returns: string
      }
      start_task_session: { Args: { _task_id: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
