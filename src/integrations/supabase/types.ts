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
      blocked_profiles: {
        Row: {
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          profile_id: string
        }
        Update: {
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocked_profiles_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          attended: boolean
          comment: string
          id: string
          organize: boolean
          profile_id: string
          repeat: boolean
          request_id: string
        }
        ComputedFields: never
        Insert: {
          attended: boolean
          comment?: string
          id?: string
          organize: boolean
          profile_id: string
          repeat: boolean
          request_id: string
        }
        Update: {
          attended?: boolean
          comment?: string
          id?: string
          organize?: boolean
          profile_id?: string
          repeat?: boolean
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedback_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          id: string
          invitee_id: string
          inviter_id: string
          meetup_id: string
          responded_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invitee_id: string
          inviter_id: string
          meetup_id: string
          responded_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          invitee_id?: string
          inviter_id?: string
          meetup_id?: string
          responded_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_invitee_id_fkey"
            columns: ["invitee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_inviter_id_fkey"
            columns: ["inviter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_meetup_id_fkey"
            columns: ["meetup_id"]
            isOneToOne: false
            referencedRelation: "meetups"
            referencedColumns: ["id"]
          },
        ]
      }
      meetup_links: {
        Row: {
          meetup_id: string
          whatsapp_url: string
        }
        ComputedFields: never
        Insert: {
          meetup_id: string
          whatsapp_url: string
        }
        Update: {
          meetup_id?: string
          whatsapp_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "meetup_links_meetup_id_fkey"
            columns: ["meetup_id"]
            isOneToOne: true
            referencedRelation: "meetups"
            referencedColumns: ["id"]
          },
        ]
      }
      meetup_memories: {
        Row: {
          created_at: string
          id: string
          is_story: boolean
          meetup_id: string
          path: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_story?: boolean
          meetup_id: string
          path: string
          profile_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_story?: boolean
          meetup_id?: string
          path?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meetup_memories_meetup_id_fkey"
            columns: ["meetup_id"]
            isOneToOne: false
            referencedRelation: "meetups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meetup_memories_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meetups: {
        Row: {
          car_spots: number
          demo: boolean
          description: string
          distance: number
          duration_min: number | null
          elevation: number
          gear: string[]
          hidden: boolean
          id: string
          image_key: string
          image_path: string | null
          lat: number | null
          lng: number | null
          location: string
          no_children: boolean
          organizer_archived_at: string | null
          organizer_id: string | null
          organizer_name: string
          pace: number
          route_url: string
          safety: string
          sport: string
          spots: number
          starts_at: string
          status: string
          terrain: string | null
          title: string
          trek_pace: string | null
          women_only: boolean
          zone: string | null
        }
        ComputedFields: never
        Insert: {
          car_spots?: number
          demo?: boolean
          description?: string
          distance: number
          duration_min?: number | null
          elevation?: number
          gear?: string[]
          hidden?: boolean
          id?: string
          image_key?: string
          image_path?: string | null
          lat?: number | null
          lng?: number | null
          location: string
          no_children?: boolean
          organizer_archived_at?: string | null
          organizer_id?: string | null
          organizer_name?: string
          pace?: number
          route_url?: string
          safety?: string
          sport: string
          spots: number
          starts_at: string
          status?: string
          terrain?: string | null
          title: string
          trek_pace?: string | null
          women_only?: boolean
          zone?: string | null
        }
        Update: {
          car_spots?: number
          demo?: boolean
          description?: string
          distance?: number
          duration_min?: number | null
          elevation?: number
          gear?: string[]
          hidden?: boolean
          id?: string
          image_key?: string
          image_path?: string | null
          lat?: number | null
          lng?: number | null
          location?: string
          no_children?: boolean
          organizer_archived_at?: string | null
          organizer_id?: string | null
          organizer_name?: string
          pace?: number
          route_url?: string
          safety?: string
          sport?: string
          spots?: number
          starts_at?: string
          status?: string
          terrain?: string | null
          title?: string
          trek_pace?: string | null
          women_only?: boolean
          zone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meetups_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_suggestion_dismissals: {
        Row: {
          profile_id: string
          suggested_profile_id: string
        }
        ComputedFields: never
        Insert: {
          profile_id: string
          suggested_profile_id: string
        }
        Update: {
          profile_id?: string
          suggested_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_suggestion_dismissals_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_suggestion_dismissals_suggested_profile_id_fkey"
            columns: ["suggested_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          adult: boolean
          age: number | null
          avatar_path: string | null
          bio: string
          gender: string
          id: string
          last_elevation: number | null
          last_km: number | null
          name: string
          pace: number | null
          terms_at: string | null
          trek_pace: string | null
          zone: string
        }
        ComputedFields: never
        Insert: {
          adult?: boolean
          age?: number | null
          avatar_path?: string | null
          bio?: string
          gender?: string
          id: string
          last_elevation?: number | null
          last_km?: number | null
          name?: string
          pace?: number | null
          terms_at?: string | null
          trek_pace?: string | null
          zone?: string
        }
        Update: {
          adult?: boolean
          age?: number | null
          avatar_path?: string | null
          bio?: string
          gender?: string
          id?: string
          last_elevation?: number | null
          last_km?: number | null
          name?: string
          pace?: number | null
          terms_at?: string | null
          trek_pace?: string | null
          zone?: string
        }
        Relationships: []
      }
      published_stories: {
        Row: {
          id: string
          meetup_id: string
          memory_id: string
          photo_path: string
          profile_id: string
          published_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          meetup_id: string
          memory_id: string
          photo_path: string
          profile_id: string
          published_at?: string
        }
        Update: {
          id?: string
          meetup_id?: string
          memory_id?: string
          photo_path?: string
          profile_id?: string
          published_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "published_stories_meetup_id_fkey"
            columns: ["meetup_id"]
            isOneToOne: false
            referencedRelation: "meetups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "published_stories_memory_id_fkey"
            columns: ["memory_id"]
            isOneToOne: true
            referencedRelation: "meetup_memories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "published_stories_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          id: string
          kind: string
          object_id: string
          profile_id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: string
          object_id: string
          profile_id: string
          reason: string
        }
        Update: {
          id?: string
          kind?: string
          object_id?: string
          profile_id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      requests: {
        Row: {
          contact: string
          created_at: string
          dismissed_at: string | null
          id: string
          level: string
          meetup_id: string
          profile_id: string
          status: string
          transport: string
          wants_car: boolean
        }
        ComputedFields: never
        Insert: {
          contact: string
          created_at?: string
          dismissed_at?: string | null
          id?: string
          level: string
          meetup_id: string
          profile_id: string
          status?: string
          transport: string
          wants_car?: boolean
        }
        Update: {
          contact?: string
          created_at?: string
          dismissed_at?: string | null
          id?: string
          level?: string
          meetup_id?: string
          profile_id?: string
          status?: string
          transport?: string
          wants_car?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "requests_meetup_id_fkey"
            columns: ["meetup_id"]
            isOneToOne: false
            referencedRelation: "meetups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          from_profile_id: string
          id: string
          meetup_id: string
          review: string
          stars: number
          to_profile_id: string
        }
        ComputedFields: never
        Insert: {
          from_profile_id: string
          id?: string
          meetup_id: string
          review: string
          stars: number
          to_profile_id: string
        }
        Update: {
          from_profile_id?: string
          id?: string
          meetup_id?: string
          review?: string
          stars?: number
          to_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_from_profile_id_fkey"
            columns: ["from_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_meetup_id_fkey"
            columns: ["meetup_id"]
            isOneToOne: false
            referencedRelation: "meetups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_to_profile_id_fkey"
            columns: ["to_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      route_reviews: {
        Row: {
          comment: string
          created_at: string
          id: string
          meetup_id: string
          profile_id: string
          stars: number
        }
        ComputedFields: never
        Insert: {
          comment?: string
          created_at?: string
          id?: string
          meetup_id: string
          profile_id: string
          stars: number
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          meetup_id?: string
          profile_id?: string
          stars?: number
        }
        Relationships: [
          {
            foreignKeyName: "route_reviews_meetup_id_fkey"
            columns: ["meetup_id"]
            isOneToOne: false
            referencedRelation: "meetups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "route_reviews_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_stories: {
        Row: {
          created_at: string
          meetup_id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          meetup_id: string
          profile_id: string
        }
        Update: {
          created_at?: string
          meetup_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_stories_meetup_id_fkey"
            columns: ["meetup_id"]
            isOneToOne: false
            referencedRelation: "meetups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_stories_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sport_votes: {
        Row: {
          profile_id: string
          sport: string
        }
        ComputedFields: never
        Insert: {
          profile_id: string
          sport: string
        }
        Update: {
          profile_id?: string
          sport?: string
        }
        Relationships: [
          {
            foreignKeyName: "sport_votes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: string
          user_id?: string | null
        }
        Update: {
          id?: string
          role?: string
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      archive_my_meetup: { Args: { meetup_id: string }; Returns: undefined }
      can_add_meetup_memory: { Args: { p_meetup: string }; Returns: boolean }
      can_invite_to_meetup: {
        Args: { p_invitee: string; p_meetup: string }
        Returns: boolean
      }
      can_review: {
        Args: { m_id: string; target_id: string }
        Returns: boolean
      }
      decide_request: {
        Args: { accept_request: boolean; request_id: string }
        Returns: undefined
      }
      dismiss_request: { Args: { request_id: string }; Returns: undefined }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      leave_meetup: { Args: { request_id: string }; Returns: undefined }
      meetup_attendees: {
        Args: { p_meetup: string }
        Returns: {
          avatar_path: string
          is_organizer: boolean
          name: string
          profile_id: string
          request_status: string
        }[]
      }
      meetup_going_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          going: number
          meetup_id: string
        }[]
      }
      moderate_meetup: {
        Args: { hide: boolean; meetup_id: string }
        Returns: undefined
      }
      profile_visible: { Args: { p_id: string }; Returns: boolean }
      rejoin_meetup: {
        Args: {
          p_contact: string
          p_level: string
          p_meetup_id: string
          p_transport: string
          p_wants_car: boolean
        }
        Returns: string
      }
      respond_invitation: {
        Args: { p_accept: boolean; p_invitation: string }
        Returns: boolean
      }
      set_meetup_memory_story: { Args: { p_photo: string }; Returns: undefined }
      waitlist_position: { Args: { p_meetup: string }; Returns: number }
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
