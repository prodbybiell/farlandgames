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
      achievements: {
        Row: {
          action: string
          created_at: string
          description: string
          id: string
          published: boolean
          rarity: string
          target_count: number
          title: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          description?: string
          id?: string
          published?: boolean
          rarity: string
          target_count?: number
          title: string
        }
        Update: {
          action?: string
          created_at?: string
          description?: string
          id?: string
          published?: boolean
          rarity?: string
          target_count?: number
          title?: string
        }
        Relationships: []
      }
      admin_ai_usage: {
        Row: {
          credits_used: number
          updated_at: string
          usage_month: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          credits_used?: number
          updated_at?: string
          usage_month?: string
          user_id: string
        }
        Update: {
          credits_used?: number
          updated_at?: string
          usage_month?: string
          user_id?: string
        }
        Relationships: []
      }
      challenge_entries: {
        Row: {
          activation_id: string
          challenge_id: string
          completed_at: string | null
          created_at: string
          evidence: string
          id: string
          reviewed_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activation_id: string
          challenge_id: string
          completed_at?: string | null
          created_at?: string
          evidence?: string
          id?: string
          reviewed_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          activation_id?: string
          challenge_id?: string
          completed_at?: string | null
          created_at?: string
          evidence?: string
          id?: string
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_entries_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "festival_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          author_name: string
          body: string
          created_at: string
          edited_at: string | null
          game_id: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name: string
          body: string
          created_at?: string
          edited_at?: string | null
          game_id?: string | null
          id?: string
          user_id?: string
        }
        Update: {
          author_name?: string
          body?: string
          created_at?: string
          edited_at?: string | null
          game_id?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      code_redemptions: {
        Row: {
          code_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          code_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "code_redemptions_code_id_fkey"
            columns: ["code_id"]
            isOneToOne: false
            referencedRelation: "reward_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      content_creators: {
        Row: {
          code: string
          id: string
          name: string
          published: boolean
        }
        ComputedFields: never
        Insert: {
          code: string
          id?: string
          name: string
          published?: boolean
        }
        Update: {
          code?: string
          id?: string
          name?: string
          published?: boolean
        }
        Relationships: []
      }
      creator_banner_claims: {
        Row: {
          banner_id: string
          claimed_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banner_id: string
          claimed_at?: string
          user_id: string
        }
        Update: {
          banner_id?: string
          claimed_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_banner_claims_banner_id_fkey"
            columns: ["banner_id"]
            isOneToOne: false
            referencedRelation: "site_backgrounds"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_support: {
        Row: {
          creator_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          creator_id: string
          user_id: string
        }
        Update: {
          creator_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_support_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "content_creators"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
        ComputedFields: never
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
      farcoin_earnings: {
        Row: {
          amount: number
          earned_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          amount?: number
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      farcoin_orders: {
        Row: {
          coins: number
          created_at: string
          creator_id: string | null
          id: string
          package_id: string | null
          price_cents: number
          provider_transaction_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coins: number
          created_at?: string
          creator_id?: string | null
          id?: string
          package_id?: string | null
          price_cents: number
          provider_transaction_id: string
          user_id: string
        }
        Update: {
          coins?: number
          created_at?: string
          creator_id?: string | null
          id?: string
          package_id?: string | null
          price_cents?: number
          provider_transaction_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "farcoin_orders_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "content_creators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farcoin_orders_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "farcoin_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      farcoin_packages: {
        Row: {
          coins: number
          festival_coins: number | null
          festival_price_cents: number | null
          id: string
          price_cents: number
          published: boolean
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          coins: number
          festival_coins?: number | null
          festival_price_cents?: number | null
          id: string
          price_cents: number
          published?: boolean
          sort_order?: number
        }
        Update: {
          coins?: number
          festival_coins?: number | null
          festival_price_cents?: number | null
          id?: string
          price_cents?: number
          published?: boolean
          sort_order?: number
        }
        Relationships: []
      }
      farpass_claims: {
        Row: {
          created_at: string
          reward_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          reward_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          reward_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "farpass_claims_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "farpass_rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      farpass_rewards: {
        Row: {
          banner_id: string | null
          coins: number
          game_id: string | null
          id: string
          kind: string
          level: number
          name: string
          premium: boolean
          published: boolean
          season_month: string
        }
        ComputedFields: never
        Insert: {
          banner_id?: string | null
          coins?: number
          game_id?: string | null
          id?: string
          kind: string
          level: number
          name: string
          premium?: boolean
          published?: boolean
          season_month?: string
        }
        Update: {
          banner_id?: string | null
          coins?: number
          game_id?: string | null
          id?: string
          kind?: string
          level?: number
          name?: string
          premium?: boolean
          published?: boolean
          season_month?: string
        }
        Relationships: [
          {
            foreignKeyName: "farpass_rewards_banner_id_fkey"
            columns: ["banner_id"]
            isOneToOne: false
            referencedRelation: "site_backgrounds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farpass_rewards_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      festival_challenges: {
        Row: {
          description: string
          game_id: string | null
          id: string
          slot: number
          title: string
        }
        ComputedFields: never
        Insert: {
          description?: string
          game_id?: string | null
          id?: string
          slot: number
          title: string
        }
        Update: {
          description?: string
          game_id?: string | null
          id?: string
          slot?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "festival_challenges_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      festival_polls: {
        Row: {
          created_at: string
          id: string
          options: string[]
          published: boolean
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          options: string[]
          published?: boolean
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          options?: string[]
          published?: boolean
          title?: string
        }
        Relationships: []
      }
      festival_votes: {
        Row: {
          created_at: string
          option_index: number
          poll_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          option_index: number
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          option_index?: number
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "festival_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "festival_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      festivals: {
        Row: {
          activation_id: string
          active: boolean
          ends_at: string
          id: string
          name: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          activation_id?: string
          active?: boolean
          ends_at?: string
          id: string
          name: string
          starts_at?: string
        }
        Update: {
          activation_id?: string
          active?: boolean
          ends_at?: string
          id?: string
          name?: string
          starts_at?: string
        }
        Relationships: []
      }
      friend_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id: string
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      friendships: {
        Row: {
          created_at: string
          id: string
          recipient_id: string
          requester_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          recipient_id: string
          requester_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          recipient_id?: string
          requester_id?: string
          status?: string
        }
        Relationships: []
      }
      game_activity: {
        Row: {
          dislikes_base: number
          game_id: string
          likes_base: number
          playing_base: number
          started_at: string
          visits_base: number
        }
        ComputedFields: never
        Insert: {
          dislikes_base?: number
          game_id: string
          likes_base?: number
          playing_base?: number
          started_at?: string
          visits_base?: number
        }
        Update: {
          dislikes_base?: number
          game_id?: string
          likes_base?: number
          playing_base?: number
          started_at?: string
          visits_base?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_activity_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: true
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      game_favorites: {
        Row: {
          created_at: string
          game_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          game_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_favorites_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      game_invites: {
        Row: {
          created_at: string
          game_id: string
          id: string
          note: string
          recipient_id: string
          responded_at: string | null
          sender_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_id: string
          id?: string
          note?: string
          recipient_id: string
          responded_at?: string | null
          sender_id: string
          status?: string
        }
        Update: {
          created_at?: string
          game_id?: string
          id?: string
          note?: string
          recipient_id?: string
          responded_at?: string | null
          sender_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_invites_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      game_players: {
        Row: {
          first_played_at: string
          game_id: string
          player_key: string
        }
        ComputedFields: never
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
          creator_id: string | null
          game_id: string
          price: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator_id?: string | null
          game_id: string
          price?: number
          user_id: string
        }
        Update: {
          created_at?: string
          creator_id?: string | null
          game_id?: string
          price?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_purchases_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "content_creators"
            referencedColumns: ["id"]
          },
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
          app_store_url: string
          author_name: string
          categories: string[]
          category: string
          controls: NonNullable<Json>
          created_at: string
          description: string
          developer: string
          difficulty: string
          engine: string | null
          folder_entry: string | null
          folder_path: string | null
          game_id: string | null
          game_modes: string
          how_to_play: string
          id: string
          mobile_support: boolean
          multiplayer: boolean
          orientation: string
          play_store_url: string
          pro_tips: string
          publisher: string
          release_year: number | null
          source_type: string
          source_url: string
          status: string
          thumbnail_url: string | null
          title: string
          update_version: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_store_url?: string
          author_name: string
          categories?: string[]
          category?: string
          controls?: NonNullable<Json>
          created_at?: string
          description?: string
          developer?: string
          difficulty?: string
          engine?: string | null
          folder_entry?: string | null
          folder_path?: string | null
          game_id?: string | null
          game_modes?: string
          how_to_play?: string
          id?: string
          mobile_support?: boolean
          multiplayer?: boolean
          orientation?: string
          play_store_url?: string
          pro_tips?: string
          publisher?: string
          release_year?: number | null
          source_type?: string
          source_url: string
          status?: string
          thumbnail_url?: string | null
          title: string
          update_version?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          app_store_url?: string
          author_name?: string
          categories?: string[]
          category?: string
          controls?: NonNullable<Json>
          created_at?: string
          description?: string
          developer?: string
          difficulty?: string
          engine?: string | null
          folder_entry?: string | null
          folder_path?: string | null
          game_id?: string | null
          game_modes?: string
          how_to_play?: string
          id?: string
          mobile_support?: boolean
          multiplayer?: boolean
          orientation?: string
          play_store_url?: string
          pro_tips?: string
          publisher?: string
          release_year?: number | null
          source_type?: string
          source_url?: string
          status?: string
          thumbnail_url?: string | null
          title?: string
          update_version?: string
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
      game_votes: {
        Row: {
          created_at: string
          game_id: string
          user_id: string
          vote: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_id: string
          user_id: string
          vote: number
        }
        Update: {
          created_at?: string
          game_id?: string
          user_id?: string
          vote?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_votes_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      games: {
        Row: {
          app_store_url: string
          author_name: string
          categories: string[]
          category: string
          compatible_devices: string[]
          controls: NonNullable<Json>
          created_at: string
          created_by: string | null
          description: string
          developer: string
          difficulty: string
          engine: string | null
          folder_entry: string | null
          folder_path: string | null
          game_modes: string
          how_to_play: string
          id: string
          intro_background_url: string | null
          is_paid: boolean
          mobile_support: boolean
          multiplayer: boolean
          orientation: string
          pending_update: boolean
          play_store_url: string
          player_count: number
          plays: number
          preview_video_url: string | null
          price: number | null
          pro_tips: string
          published: boolean
          publisher: string
          redirect_url: string | null
          release_year: number | null
          show_play_button: boolean
          slug: string
          source_type: string
          source_url: string
          tab_title: string | null
          thumbnail_url: string | null
          title: string
          update_version: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          app_store_url?: string
          author_name?: string
          categories?: string[]
          category?: string
          compatible_devices?: string[]
          controls?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          description?: string
          developer?: string
          difficulty?: string
          engine?: string | null
          folder_entry?: string | null
          folder_path?: string | null
          game_modes?: string
          how_to_play?: string
          id?: string
          intro_background_url?: string | null
          is_paid?: boolean
          mobile_support?: boolean
          multiplayer?: boolean
          orientation?: string
          pending_update?: boolean
          play_store_url?: string
          player_count?: number
          plays?: number
          preview_video_url?: string | null
          price?: number | null
          pro_tips?: string
          published?: boolean
          publisher?: string
          redirect_url?: string | null
          release_year?: number | null
          show_play_button?: boolean
          slug: string
          source_type?: string
          source_url: string
          tab_title?: string | null
          thumbnail_url?: string | null
          title: string
          update_version?: string
          updated_at?: string
        }
        Update: {
          app_store_url?: string
          author_name?: string
          categories?: string[]
          category?: string
          compatible_devices?: string[]
          controls?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          description?: string
          developer?: string
          difficulty?: string
          engine?: string | null
          folder_entry?: string | null
          folder_path?: string | null
          game_modes?: string
          how_to_play?: string
          id?: string
          intro_background_url?: string | null
          is_paid?: boolean
          mobile_support?: boolean
          multiplayer?: boolean
          orientation?: string
          pending_update?: boolean
          play_store_url?: string
          player_count?: number
          plays?: number
          preview_video_url?: string | null
          price?: number | null
          pro_tips?: string
          published?: boolean
          publisher?: string
          redirect_url?: string | null
          release_year?: number | null
          show_play_button?: boolean
          slug?: string
          source_type?: string
          source_url?: string
          tab_title?: string | null
          thumbnail_url?: string | null
          title?: string
          update_version?: string
          updated_at?: string
        }
        Relationships: []
      }
      membership_claims: {
        Row: {
          amount: number
          claim_month: string
          created_at: string
          plan: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          claim_month: string
          created_at?: string
          plan: string
          user_id: string
        }
        Update: {
          amount?: number
          claim_month?: string
          created_at?: string
          plan?: string
          user_id?: string
        }
        Relationships: []
      }
      memberships: {
        Row: {
          cancelled_at: string | null
          plan: string
          purchased_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          plan: string
          purchased_at?: string
          user_id: string
        }
        Update: {
          cancelled_at?: string | null
          plan?: string
          purchased_at?: string
          user_id?: string
        }
        Relationships: []
      }
      moderation_logs: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          details: NonNullable<Json>
          id: string
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_user_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_user_id?: string | null
        }
        Relationships: []
      }
      play_sessions: {
        Row: {
          game_id: string
          id: string
          last_seen_at: string
          seconds: number
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          game_id: string
          id?: string
          last_seen_at?: string
          seconds?: number
          started_at?: string
          user_id: string
        }
        Update: {
          game_id?: string
          id?: string
          last_seen_at?: string
          seconds?: number
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "play_sessions_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "play_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          country_code: string | null
          created_at: string
          updated_at: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          country_code?: string | null
          created_at?: string
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          avatar_path?: string | null
          country_code?: string | null
          created_at?: string
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      recently_played: {
        Row: {
          game_id: string
          played_at: string
          user_id: string
        }
        ComputedFields: never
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
      referral_codes: {
        Row: {
          code: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          confirmed_at: string | null
          created_at: string
          game_id: string | null
          invitee_id: string
          inviter_id: string
          rewarded_at: string | null
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          created_at?: string
          game_id?: string | null
          invitee_id: string
          inviter_id: string
          rewarded_at?: string | null
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string
          game_id?: string | null
          invitee_id?: string
          inviter_id?: string
          rewarded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referrals_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_codes: {
        Row: {
          active: boolean
          code: string
          coins: number
          expires_at: string | null
          game_id: string | null
          id: string
          max_uses: number
          uses: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          coins?: number
          expires_at?: string | null
          game_id?: string | null
          id?: string
          max_uses?: number
          uses?: number
        }
        Update: {
          active?: boolean
          code?: string
          coins?: number
          expires_at?: string | null
          game_id?: string | null
          id?: string
          max_uses?: number
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: "reward_codes_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      role_configs: {
        Row: {
          badge_bg: string
          color: string
          label: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge_bg: string
          color: string
          label: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          badge_bg?: string
          color?: string
          label?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      roulette_prizes: {
        Row: {
          banner_id: string | null
          coins: number
          created_at: string
          game_id: string | null
          id: string
          kind: string
          name: string
          published: boolean
          scope: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          banner_id?: string | null
          coins?: number
          created_at?: string
          game_id?: string | null
          id?: string
          kind: string
          name: string
          published?: boolean
          scope?: string
          weight?: number
        }
        Update: {
          banner_id?: string | null
          coins?: number
          created_at?: string
          game_id?: string | null
          id?: string
          kind?: string
          name?: string
          published?: boolean
          scope?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "roulette_prizes_banner_id_fkey"
            columns: ["banner_id"]
            isOneToOne: false
            referencedRelation: "site_backgrounds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roulette_prizes_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      roulette_spins: {
        Row: {
          cost: number
          created_at: string
          id: string
          kind: string
          prize_id: string | null
          prize_name: string
          spin_day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cost: number
          created_at?: string
          id?: string
          kind: string
          prize_id?: string | null
          prize_name: string
          spin_day?: string
          user_id: string
        }
        Update: {
          cost?: number
          created_at?: string
          id?: string
          kind?: string
          prize_id?: string | null
          prize_name?: string
          spin_day?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "roulette_spins_prize_id_fkey"
            columns: ["prize_id"]
            isOneToOne: false
            referencedRelation: "roulette_prizes"
            referencedColumns: ["id"]
          },
        ]
      }
      simulation_bots: {
        Row: {
          active: boolean
          game_id: string | null
          id: string
          name: string
          started_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          game_id?: string | null
          id?: string
          name: string
          started_at?: string
        }
        Update: {
          active?: boolean
          game_id?: string | null
          id?: string
          name?: string
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "simulation_bots_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      site_ads: {
        Row: {
          created_at: string
          created_by: string | null
          game_id: string | null
          id: string
          image_path: string | null
          image_url: string
          name: string
          placement: string
          published: boolean
          target_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          game_id?: string | null
          id?: string
          image_path?: string | null
          image_url: string
          name: string
          placement?: string
          published?: boolean
          target_url?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          game_id?: string | null
          id?: string
          image_path?: string | null
          image_url?: string
          name?: string
          placement?: string
          published?: boolean
          target_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "site_ads_game_id_fkey"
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
          creator_only: boolean
          id: string
          image_path: string
          name: string
          published: boolean
        }
        ComputedFields: never
        Insert: {
          admin_only?: boolean
          created_at?: string
          creator_only?: boolean
          id?: string
          image_path: string
          name: string
          published?: boolean
        }
        Update: {
          admin_only?: boolean
          created_at?: string
          creator_only?: boolean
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
        ComputedFields: never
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
      site_notices: {
        Row: {
          author_id: string
          background_color: string
          enabled: boolean
          id: boolean
          message: string
          text_color: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          background_color?: string
          enabled?: boolean
          id?: boolean
          message?: string
          text_color?: string
        }
        Update: {
          author_id?: string
          background_color?: string
          enabled?: boolean
          id?: boolean
          message?: string
          text_color?: string
        }
        Relationships: [
          {
            foreignKeyName: "site_notices_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      site_texts: {
        Row: {
          content: string
          lang: string
          text_key: string
        }
        ComputedFields: never
        Insert: {
          content: string
          lang: string
          text_key: string
        }
        Update: {
          content?: string
          lang?: string
          text_key?: string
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      trades: {
        Row: {
          created_at: string
          id: string
          note: string
          recipient_banner_ids: string[]
          recipient_farcoins: number
          recipient_game_ids: string[]
          recipient_id: string
          responded_at: string | null
          sender_banner_ids: string[]
          sender_farcoins: number
          sender_game_ids: string[]
          sender_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string
          recipient_banner_ids?: string[]
          recipient_farcoins?: number
          recipient_game_ids?: string[]
          recipient_id: string
          responded_at?: string | null
          sender_banner_ids?: string[]
          sender_farcoins?: number
          sender_game_ids?: string[]
          sender_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string
          recipient_banner_ids?: string[]
          recipient_farcoins?: number
          recipient_game_ids?: string[]
          recipient_id?: string
          responded_at?: string | null
          sender_banner_ids?: string[]
          sender_farcoins?: number
          sender_game_ids?: string[]
          sender_id?: string
          status?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_id: string
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      user_banners: {
        Row: {
          acquired_at: string
          banner_id: string
          quantity: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string
          banner_id: string
          quantity?: number
          user_id: string
        }
        Update: {
          acquired_at?: string
          banner_id?: string
          quantity?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_banners_banner_id_fkey"
            columns: ["banner_id"]
            isOneToOne: false
            referencedRelation: "site_backgrounds"
            referencedColumns: ["id"]
          },
        ]
      }
      user_bans: {
        Row: {
          banned_by: string
          created_at: string
          duration_key: string
          expires_at: string | null
          id: string
          reason: string
          revoke_reason: string | null
          revoked_at: string | null
          revoked_by: string | null
          starts_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banned_by: string
          created_at?: string
          duration_key: string
          expires_at?: string | null
          id?: string
          reason: string
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          starts_at?: string
          user_id: string
        }
        Update: {
          banned_by?: string
          created_at?: string
          duration_key?: string
          expires_at?: string | null
          id?: string
          reason?: string
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          starts_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      user_verifications: {
        Row: {
          assigned_at: string
          assigned_by: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_verifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      voice_calls: {
        Row: {
          answered_at: string | null
          caller_id: string
          created_at: string
          ended_at: string | null
          id: string
          recipient_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          caller_id: string
          created_at?: string
          ended_at?: string | null
          id?: string
          recipient_id: string
          status?: string
        }
        Update: {
          answered_at?: string | null
          caller_id?: string
          created_at?: string
          ended_at?: string | null
          id?: string
          recipient_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_calls_caller_id_fkey"
            columns: ["caller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "voice_calls_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      voice_signals: {
        Row: {
          call_id: string
          created_at: string
          id: string
          kind: string
          payload: NonNullable<Json>
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          call_id: string
          created_at?: string
          id?: string
          kind: string
          payload: NonNullable<Json>
          recipient_id: string
          sender_id: string
        }
        Update: {
          call_id?: string
          created_at?: string
          id?: string
          kind?: string
          payload?: NonNullable<Json>
          recipient_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_signals_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "voice_calls"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_trade: { Args: { _trade_id: string }; Returns: undefined }
      account_mfa_ready: { Args: Record<PropertyKey, never>; Returns: boolean }
      admin_adjust_farcoins: {
        Args: { _amount: number; _email: string; _set: boolean }
        Returns: number
      }
      admin_ban_user: {
        Args: {
          _duration_key: string
          _reason: string
          _target_user_id: string
        }
        Returns: string
      }
      admin_delete_chat_message: {
        Args: { _message_id: string; _reason?: string }
        Returns: undefined
      }
      admin_edit_chat_message: {
        Args: { _body: string; _message_id: string }
        Returns: undefined
      }
      admin_get_farcoins: {
        Args: { _email: string }
        Returns: {
          balance: number
          email: string
          user_id: string
        }[]
      }
      admin_grant_banner_copies: {
        Args: { _banner_id: string; _quantity: number; _username: string }
        Returns: undefined
      }
      admin_list_bans: {
        Args: { _only_active?: boolean }
        Returns: {
          banned_by: string
          banned_by_name: string
          duration_key: string
          email: string
          expires_at: string
          id: string
          reason: string
          revoke_reason: string
          revoked_at: string
          revoked_by: string
          revoked_by_name: string
          starts_at: string
          status: string
          user_id: string
          username: string
        }[]
      }
      admin_list_moderation_logs: {
        Args: { _limit?: number }
        Returns: {
          action: string
          actor_id: string
          actor_name: string
          created_at: string
          details: Json
          id: string
          target_name: string
          target_user_id: string
        }[]
      }
      admin_list_users: {
        Args: { _search?: string }
        Returns: {
          active_ban_id: string
          avatar_path: string
          ban_duration: string
          ban_expires_at: string
          ban_reason: string
          created_at: string
          email: string
          is_banned: boolean
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
          username: string
        }[]
      }
      admin_unban_user: {
        Args: { _ban_id: string; _note?: string }
        Returns: undefined
      }
      assert_users_not_blocked: {
        Args: { _first: string; _second: string }
        Returns: undefined
      }
      buy_membership: { Args: { _plan: string }; Returns: undefined }
      cancel_membership: { Args: { _plan: string }; Returns: undefined }
      cancel_or_decline_trade: {
        Args: { _trade_id: string }
        Returns: undefined
      }
      claim_farpass_reward: { Args: { _reward_id: string }; Returns: undefined }
      claim_membership_reward: { Args: { _plan: string }; Returns: number }
      claim_referral_rewards: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      claim_task_reward: { Args: { _task_id: string }; Returns: number }
      configure_site_notice: {
        Args: {
          _background_color: string
          _enabled: boolean
          _message: string
          _text_color: string
          _username: string
        }
        Returns: undefined
      }
      consume_admin_ai_credit: {
        Args: Record<PropertyKey, never>
        Returns: {
          allowed: boolean
          credit_limit: number
          credits_used: number
          is_owner: boolean
          remaining: number
        }[]
      }
      create_trade: {
        Args: {
          _note?: string
          _recipient_banner_ids?: string[]
          _recipient_farcoins?: number
          _recipient_game_ids?: string[]
          _recipient_username: string
          _sender_banner_ids?: string[]
          _sender_farcoins?: number
          _sender_game_ids?: string[]
        }
        Returns: string
      }
      current_roulette_scope: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      deliver_site_reward: {
        Args: {
          _banner: string
          _coins: number
          _game: string
          _kind: string
          _user: string
        }
        Returns: undefined
      }
      festival_poll_results: {
        Args: { _poll_id: string }
        Returns: {
          option_index: number
          votes: number
        }[]
      }
      get_current_farpass_rewards: {
        Args: Record<PropertyKey, never>
        Returns: {
          banner_id: string | null
          coins: number
          game_id: string | null
          id: string
          kind: string
          level: number
          name: string
          premium: boolean
          published: boolean
          season_month: string
        }[]
        SetofOptions: {
          from: "*"
          to: "farpass_rewards"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_game_activity: {
        Args: Record<PropertyKey, never>
        Returns: {
          dislikes: number
          game_id: string
          likes: number
          playing: number
          visits: number
        }[]
      }
      get_game_favorite_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          favorite_count: number
          game_id: string
        }[]
      }
      get_leaderboard: {
        Args: { _country?: string; _metric: string }
        Returns: {
          country_code: string
          rank: number
          score: number
          user_id: string
          username: string
        }[]
      }
      get_my_active_ban: {
        Args: Record<PropertyKey, never>
        Returns: {
          duration_key: string
          expires_at: string
          id: string
          reason: string
          starts_at: string
        }[]
      }
      get_my_admin_ai_credits: {
        Args: Record<PropertyKey, never>
        Returns: {
          credit_limit: number
          credits_used: number
          is_owner: boolean
          remaining: number
        }[]
      }
      get_my_farpass: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_my_roulette_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_period_leaderboard: {
        Args: { _country?: string; _metric: string; _period?: string }
        Returns: {
          country_code: string
          rank: number
          score: number
          user_id: string
          username: string
        }[]
      }
      get_profile_playtime: {
        Args: { _user_id: string }
        Returns: {
          game_id: string
          seconds: number
          slug: string
          title: string
        }[]
      }
      get_profile_recent_games: {
        Args: { _user_id: string }
        Returns: {
          app_store_url: string
          author_name: string
          categories: string[]
          category: string
          compatible_devices: string[]
          controls: NonNullable<Json>
          created_at: string
          created_by: string | null
          description: string
          developer: string
          difficulty: string
          engine: string | null
          folder_entry: string | null
          folder_path: string | null
          game_modes: string
          how_to_play: string
          id: string
          intro_background_url: string | null
          is_paid: boolean
          mobile_support: boolean
          multiplayer: boolean
          orientation: string
          pending_update: boolean
          play_store_url: string
          player_count: number
          plays: number
          preview_video_url: string | null
          price: number | null
          pro_tips: string
          published: boolean
          publisher: string
          redirect_url: string | null
          release_year: number | null
          show_play_button: boolean
          slug: string
          source_type: string
          source_url: string
          tab_title: string | null
          thumbnail_url: string | null
          title: string
          update_version: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "games"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_membership_badges: {
        Args: { _username: string }
        Returns: {
          plan: string
        }[]
      }
      get_public_roles: {
        Args: { _user_ids: string[] }
        Returns: {
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }[]
      }
      get_roulette_options: {
        Args: Record<PropertyKey, never>
        Returns: {
          banner_id: string | null
          coins: number
          created_at: string
          game_id: string | null
          id: string
          kind: string
          name: string
          published: boolean
          scope: string
          weight: number
        }[]
        SetofOptions: {
          from: "*"
          to: "roulette_prizes"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_trade_inventory: { Args: { _username: string }; Returns: Json }
      get_user_verification: { Args: { _username: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      heartbeat_play_session: {
        Args: { _session_id: string }
        Returns: undefined
      }
      increment_plays: { Args: { _game_id: string }; Returns: undefined }
      is_user_banned: { Args: { _user_id: string }; Returns: boolean }
      is_username_available: { Args: { _username: string }; Returns: boolean }
      join_festival_challenge: {
        Args: { _challenge_id: string }
        Returns: number
      }
      mark_friend_messages_read: {
        Args: { _friend_id: string }
        Returns: undefined
      }
      owner_set_user_role: {
        Args: {
          _new_role: Database["public"]["Enums"]["app_role"]
          _target_user_id: string
        }
        Returns: undefined
      }
      owner_set_verification: {
        Args: { _target_user_id: string; _verified: boolean }
        Returns: undefined
      }
      owner_update_role_style: {
        Args: {
          _badge_bg: string
          _color: string
          _label: string
          _role: Database["public"]["Enums"]["app_role"]
        }
        Returns: undefined
      }
      publish_pending_update: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      purchase_game: { Args: { _game_id: string }; Returns: number }
      record_game_visit: {
        Args: { _game_id: string; _player_key: string }
        Returns: undefined
      }
      redeem_reward_code: { Args: { _code: string }; Returns: number }
      refresh_user_achievements: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      refund_admin_ai_credit: { Args: { _user_id: string }; Returns: undefined }
      request_friendship: { Args: { _username: string }; Returns: undefined }
      require_event_user: { Args: Record<PropertyKey, never>; Returns: string }
      respond_friendship: {
        Args: { _accept: boolean; _friendship_id: string }
        Returns: undefined
      }
      respond_game_invite: {
        Args: { _accept: boolean; _invite_id: string }
        Returns: string
      }
      respond_voice_call: {
        Args: { _action: string; _call_id: string }
        Returns: undefined
      }
      review_festival_challenge: {
        Args: { _approve: boolean; _entry_id: string }
        Returns: undefined
      }
      review_game_submission: {
        Args: { _approve: boolean; _submission_id: string }
        Returns: string
      }
      role_rank: {
        Args: { _role: Database["public"]["Enums"]["app_role"] }
        Returns: number
      }
      send_friend_message: {
        Args: { _body: string; _friend_id: string }
        Returns: string
      }
      send_game_invite: {
        Args: { _friend_id: string; _game_id: string; _note?: string }
        Returns: string
      }
      send_voice_signal: {
        Args: { _call_id: string; _kind: string; _payload: Json }
        Returns: undefined
      }
      set_creator_support: { Args: { _creator_id: string }; Returns: undefined }
      set_user_block: {
        Args: { _blocked: boolean; _blocked_id: string }
        Returns: undefined
      }
      spin_roulette: { Args: Record<PropertyKey, never>; Returns: Json }
      start_play_session: { Args: { _game_id: string }; Returns: string }
      start_task_session: { Args: { _task_id: string }; Returns: string }
      start_voice_call: { Args: { _friend_id: string }; Returns: string }
      submit_festival_challenge: {
        Args: { _entry_id: string; _evidence: string }
        Returns: undefined
      }
      sync_creator_banners: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      transfer_banner_copies: {
        Args: { _from: string; _ids: string[]; _to: string }
        Returns: undefined
      }
      validate_banner_offer: {
        Args: { _ids: string[]; _user_id: string }
        Returns: undefined
      }
      vote_festival_poll: {
        Args: { _option_index: number; _poll_id: string }
        Returns: undefined
      }
      vote_game: { Args: { _game_id: string; _vote: number }; Returns: number }
    }
    Enums: {
      app_role: "admin" | "user" | "mod" | "owner" | "content_creator"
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
      app_role: ["admin", "user", "mod", "owner", "content_creator"],
    },
  },
} as const
