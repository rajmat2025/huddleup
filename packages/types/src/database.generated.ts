export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor_user_id: string | null
          circle_id: string | null
          id: number
          metadata: Json
          occurred_at: string
          request_id: string | null
          resource_id: string | null
          resource_type: string
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          circle_id?: string | null
          id?: never
          metadata?: Json
          occurred_at?: string
          request_id?: string | null
          resource_id?: string | null
          resource_type: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          circle_id?: string | null
          id?: never
          metadata?: Json
          occurred_at?: string
          request_id?: string | null
          resource_id?: string | null
          resource_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          circle_id: string
          created_at: string
          expires_at: string
          id: string
          invited_by: string
          invited_email: string | null
          revoked_at: string | null
          revoked_by: string | null
          role: Database["public"]["Enums"]["circle_role"]
          status: Database["public"]["Enums"]["invitation_status"]
          token_hash: string
          updated_at: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          circle_id: string
          created_at?: string
          expires_at: string
          id?: string
          invited_by: string
          invited_email?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          role: Database["public"]["Enums"]["circle_role"]
          status?: Database["public"]["Enums"]["invitation_status"]
          token_hash: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          circle_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          invited_by?: string
          invited_email?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          role?: Database["public"]["Enums"]["circle_role"]
          status?: Database["public"]["Enums"]["invitation_status"]
          token_hash?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_invitations_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_members: {
        Row: {
          circle_id: string
          created_at: string
          id: string
          invited_by: string | null
          joined_at: string
          managed_display_name: string | null
          role: Database["public"]["Enums"]["circle_role"]
          status: Database["public"]["Enums"]["circle_member_status"]
          status_changed_at: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          circle_id: string
          created_at?: string
          id?: string
          invited_by?: string | null
          joined_at?: string
          managed_display_name?: string | null
          role: Database["public"]["Enums"]["circle_role"]
          status?: Database["public"]["Enums"]["circle_member_status"]
          status_changed_at?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          circle_id?: string
          created_at?: string
          id?: string
          invited_by?: string | null
          joined_at?: string
          managed_display_name?: string | null
          role?: Database["public"]["Enums"]["circle_role"]
          status?: Database["public"]["Enums"]["circle_member_status"]
          status_changed_at?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "circle_members_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      circles: {
        Row: {
          created_at: string
          created_by: string
          id: string
          member_limit: number
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          member_limit?: number
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          member_limit?: number
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          display_name: string
          id: string
          locale: string
          timezone: string
          updated_at: string
        }
        Insert: {
          avatar_path?: string | null
          created_at?: string
          display_name: string
          id: string
          locale?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          display_name?: string
          id?: string
          locale?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      resource_access: {
        Row: {
          circle_id: string
          created_at: string
          granted_by: string | null
          id: string
          member_id: string
          resource_id: string
          resource_type: Database["public"]["Enums"]["access_resource_type"]
        }
        Insert: {
          circle_id: string
          created_at?: string
          granted_by?: string | null
          id?: string
          member_id: string
          resource_id: string
          resource_type: Database["public"]["Enums"]["access_resource_type"]
        }
        Update: {
          circle_id?: string
          created_at?: string
          granted_by?: string | null
          id?: string
          member_id?: string
          resource_id?: string
          resource_type?: Database["public"]["Enums"]["access_resource_type"]
        }
        Relationships: [
          {
            foreignKeyName: "resource_access_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_access_member_in_circle"
            columns: ["member_id", "circle_id"]
            isOneToOne: false
            referencedRelation: "circle_members"
            referencedColumns: ["id", "circle_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: {
        Args: {
          p_request_id?: string
          p_token_hash: string
          p_user_email: string
          p_user_id: string
        }
        Returns: string
      }
      change_member_role: {
        Args: {
          p_actor_user_id: string
          p_member_id: string
          p_new_role: Database["public"]["Enums"]["circle_role"]
          p_request_id?: string
        }
        Returns: undefined
      }
      create_circle: {
        Args: { p_name: string; p_owner_user_id: string; p_request_id?: string }
        Returns: string
      }
      create_invitation: {
        Args: {
          p_actor_user_id: string
          p_circle_id: string
          p_expires_at: string
          p_invited_email?: string
          p_request_id?: string
          p_role: Database["public"]["Enums"]["circle_role"]
          p_token_hash: string
        }
        Returns: string
      }
      create_managed_child: {
        Args: {
          p_actor_user_id: string
          p_circle_id: string
          p_display_name: string
          p_request_id?: string
        }
        Returns: string
      }
      remove_circle_member: {
        Args: {
          p_actor_user_id: string
          p_member_id: string
          p_request_id?: string
        }
        Returns: undefined
      }
      revoke_invitation: {
        Args: {
          p_actor_user_id: string
          p_invitation_id: string
          p_request_id?: string
        }
        Returns: undefined
      }
    }
    Enums: {
      access_resource_type:
        | "event"
        | "task"
        | "list"
        | "post"
        | "album"
        | "media_asset"
        | "knowledge_card"
      circle_member_status: "active" | "suspended" | "removed"
      circle_role: "owner" | "admin" | "adult" | "teen" | "child" | "guest"
      content_visibility:
        | "circle"
        | "adults"
        | "selected_members"
        | "creator_only"
      invitation_status: "pending" | "accepted" | "revoked"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      access_resource_type: [
        "event",
        "task",
        "list",
        "post",
        "album",
        "media_asset",
        "knowledge_card",
      ],
      circle_member_status: ["active", "suspended", "removed"],
      circle_role: ["owner", "admin", "adult", "teen", "child", "guest"],
      content_visibility: [
        "circle",
        "adults",
        "selected_members",
        "creator_only",
      ],
      invitation_status: ["pending", "accepted", "revoked"],
    },
  },
} as const

