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
      appointment_details: {
        Row: {
          circle_id: string
          confirmation_number: string | null
          contact_address: string | null
          contact_phone: string | null
          created_at: string
          documents_to_bring: string | null
          event_id: string
          follow_up_at: string | null
          preparation_notes: string | null
          provider_name: string | null
          transport_notes: string | null
          updated_at: string
        }
        Insert: {
          circle_id: string
          confirmation_number?: string | null
          contact_address?: string | null
          contact_phone?: string | null
          created_at?: string
          documents_to_bring?: string | null
          event_id: string
          follow_up_at?: string | null
          preparation_notes?: string | null
          provider_name?: string | null
          transport_notes?: string | null
          updated_at?: string
        }
        Update: {
          circle_id?: string
          confirmation_number?: string | null
          contact_address?: string | null
          contact_phone?: string | null
          created_at?: string
          documents_to_bring?: string | null
          event_id?: string
          follow_up_at?: string | null
          preparation_notes?: string | null
          provider_name?: string | null
          transport_notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_details_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_details_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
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
      event_participants: {
        Row: {
          circle_id: string
          created_at: string
          event_id: string
          id: string
          invited_by: string | null
          member_id: string
          rsvp_status: Database["public"]["Enums"]["rsvp_status"]
          updated_at: string
        }
        Insert: {
          circle_id: string
          created_at?: string
          event_id: string
          id?: string
          invited_by?: string | null
          member_id: string
          rsvp_status?: Database["public"]["Enums"]["rsvp_status"]
          updated_at?: string
        }
        Update: {
          circle_id?: string
          created_at?: string
          event_id?: string
          id?: string
          invited_by?: string | null
          member_id?: string
          rsvp_status?: Database["public"]["Enums"]["rsvp_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_participants_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_participants_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_participants_member_in_circle"
            columns: ["member_id", "circle_id"]
            isOneToOne: false
            referencedRelation: "circle_members"
            referencedColumns: ["id", "circle_id"]
          },
        ]
      }
      event_reminders: {
        Row: {
          circle_id: string
          created_at: string
          event_id: string
          id: string
          member_id: string
          offset_minutes: number
        }
        Insert: {
          circle_id: string
          created_at?: string
          event_id: string
          id?: string
          member_id: string
          offset_minutes: number
        }
        Update: {
          circle_id?: string
          created_at?: string
          event_id?: string
          id?: string
          member_id?: string
          offset_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "event_reminders_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_reminders_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_reminders_member_in_circle"
            columns: ["member_id", "circle_id"]
            isOneToOne: false
            referencedRelation: "circle_members"
            referencedColumns: ["id", "circle_id"]
          },
        ]
      }
      events: {
        Row: {
          all_day: boolean
          cancelled_at: string | null
          cancelled_by: string | null
          circle_id: string
          created_at: string
          created_by: string
          description: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          id: string
          location: string | null
          recurrence_rule: string | null
          recurrence_timezone: string | null
          series_parent_id: string | null
          starts_at: string
          status: Database["public"]["Enums"]["event_status"]
          timezone: string
          title: string
          updated_at: string
          visibility: Database["public"]["Enums"]["content_visibility"]
        }
        Insert: {
          all_day?: boolean
          cancelled_at?: string | null
          cancelled_by?: string | null
          circle_id: string
          created_at?: string
          created_by: string
          description?: string | null
          ends_at: string
          event_type?: Database["public"]["Enums"]["event_type"]
          id?: string
          location?: string | null
          recurrence_rule?: string | null
          recurrence_timezone?: string | null
          series_parent_id?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["event_status"]
          timezone: string
          title: string
          updated_at?: string
          visibility?: Database["public"]["Enums"]["content_visibility"]
        }
        Update: {
          all_day?: boolean
          cancelled_at?: string | null
          cancelled_by?: string | null
          circle_id?: string
          created_at?: string
          created_by?: string
          description?: string | null
          ends_at?: string
          event_type?: Database["public"]["Enums"]["event_type"]
          id?: string
          location?: string | null
          recurrence_rule?: string | null
          recurrence_timezone?: string | null
          series_parent_id?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["event_status"]
          timezone?: string
          title?: string
          updated_at?: string
          visibility?: Database["public"]["Enums"]["content_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "events_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_series_parent_id_fkey"
            columns: ["series_parent_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      list_items: {
        Row: {
          assignee_member_id: string | null
          category: string | null
          circle_id: string
          completed_at: string | null
          completed_by: string | null
          created_at: string
          due_at: string | null
          id: string
          list_id: string
          note: string | null
          priority: Database["public"]["Enums"]["task_priority"] | null
          quantity: number | null
          sort_order: number
          title: string
          unit: string | null
          updated_at: string
          version: number
        }
        Insert: {
          assignee_member_id?: string | null
          category?: string | null
          circle_id: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          due_at?: string | null
          id?: string
          list_id: string
          note?: string | null
          priority?: Database["public"]["Enums"]["task_priority"] | null
          quantity?: number | null
          sort_order?: number
          title: string
          unit?: string | null
          updated_at?: string
          version?: number
        }
        Update: {
          assignee_member_id?: string | null
          category?: string | null
          circle_id?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          due_at?: string | null
          id?: string
          list_id?: string
          note?: string | null
          priority?: Database["public"]["Enums"]["task_priority"] | null
          quantity?: number | null
          sort_order?: number
          title?: string
          unit?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "list_items_assignee_in_circle"
            columns: ["assignee_member_id", "circle_id"]
            isOneToOne: false
            referencedRelation: "circle_members"
            referencedColumns: ["id", "circle_id"]
          },
          {
            foreignKeyName: "list_items_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "list_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["id"]
          },
        ]
      }
      lists: {
        Row: {
          circle_id: string
          created_at: string
          created_by: string
          id: string
          list_type: Database["public"]["Enums"]["list_type"]
          name: string
          pinned: boolean
          shopping_now_active: boolean
          shopping_now_started_at: string | null
          shopping_now_started_by: string | null
          updated_at: string
          visibility: Database["public"]["Enums"]["content_visibility"]
        }
        Insert: {
          circle_id: string
          created_at?: string
          created_by: string
          id?: string
          list_type?: Database["public"]["Enums"]["list_type"]
          name: string
          pinned?: boolean
          shopping_now_active?: boolean
          shopping_now_started_at?: string | null
          shopping_now_started_by?: string | null
          updated_at?: string
          visibility?: Database["public"]["Enums"]["content_visibility"]
        }
        Update: {
          circle_id?: string
          created_at?: string
          created_by?: string
          id?: string
          list_type?: Database["public"]["Enums"]["list_type"]
          name?: string
          pinned?: boolean
          shopping_now_active?: boolean
          shopping_now_started_at?: string | null
          shopping_now_started_by?: string | null
          updated_at?: string
          visibility?: Database["public"]["Enums"]["content_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "lists_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          display_name: string
          id: string
          last_seen_at: string | null
          locale: string
          timezone: string
          updated_at: string
        }
        Insert: {
          avatar_path?: string | null
          created_at?: string
          display_name: string
          id: string
          last_seen_at?: string | null
          locale?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          display_name?: string
          id?: string
          last_seen_at?: string | null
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
      task_activity: {
        Row: {
          action: string
          actor_user_id: string | null
          circle_id: string
          created_at: string
          id: string
          metadata: Json
          task_id: string
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          circle_id: string
          created_at?: string
          id?: string
          metadata?: Json
          task_id: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          circle_id?: string
          created_at?: string
          id?: string
          metadata?: Json
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_activity_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_activity_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_assignees: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          circle_id: string
          id: string
          member_id: string
          task_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          circle_id: string
          id?: string
          member_id: string
          task_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          circle_id?: string
          id?: string
          member_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_assignees_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_assignees_member_in_circle"
            columns: ["member_id", "circle_id"]
            isOneToOne: false
            referencedRelation: "circle_members"
            referencedColumns: ["id", "circle_id"]
          },
          {
            foreignKeyName: "task_assignees_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          cancelled_at: string | null
          cancelled_by: string | null
          circle_id: string
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string
          description: string | null
          due_at: string | null
          id: string
          priority: Database["public"]["Enums"]["task_priority"]
          recurrence_rule: string | null
          rotation_index: number
          rotation_member_ids: string[]
          skipped_at: string | null
          skipped_by: string | null
          status: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at: string
          version: number
          visibility: Database["public"]["Enums"]["content_visibility"]
        }
        Insert: {
          cancelled_at?: string | null
          cancelled_by?: string | null
          circle_id: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          due_at?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["task_priority"]
          recurrence_rule?: string | null
          rotation_index?: number
          rotation_member_ids?: string[]
          skipped_at?: string | null
          skipped_by?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at?: string
          version?: number
          visibility?: Database["public"]["Enums"]["content_visibility"]
        }
        Update: {
          cancelled_at?: string | null
          cancelled_by?: string | null
          circle_id?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          due_at?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["task_priority"]
          recurrence_rule?: string | null
          rotation_index?: number
          rotation_member_ids?: string[]
          skipped_at?: string | null
          skipped_by?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          title?: string
          updated_at?: string
          version?: number
          visibility?: Database["public"]["Enums"]["content_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "tasks_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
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
      cancel_event: {
        Args: {
          p_actor_user_id: string
          p_event_id: string
          p_request_id?: string
        }
        Returns: undefined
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
      complete_task: {
        Args: {
          p_actor_user_id: string
          p_request_id?: string
          p_task_id: string
        }
        Returns: boolean
      }
      create_circle: {
        Args: { p_name: string; p_owner_user_id: string; p_request_id?: string }
        Returns: string
      }
      create_event: {
        Args: {
          p_actor_user_id: string
          p_all_day: boolean
          p_circle_id: string
          p_confirmation_number?: string
          p_contact_address?: string
          p_contact_phone?: string
          p_description: string
          p_documents_to_bring?: string
          p_ends_at: string
          p_event_type: Database["public"]["Enums"]["event_type"]
          p_follow_up_at?: string
          p_location: string
          p_participant_member_ids?: string[]
          p_preparation_notes?: string
          p_provider_name?: string
          p_reminder_offsets_minutes?: number[]
          p_request_id?: string
          p_starts_at: string
          p_timezone: string
          p_title: string
          p_transport_notes?: string
          p_visibility: Database["public"]["Enums"]["content_visibility"]
          p_visibility_member_ids?: string[]
        }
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
      create_list: {
        Args: {
          p_actor_user_id: string
          p_circle_id: string
          p_list_type?: Database["public"]["Enums"]["list_type"]
          p_name: string
          p_pinned?: boolean
          p_request_id?: string
          p_visibility?: Database["public"]["Enums"]["content_visibility"]
          p_visibility_member_ids?: string[]
        }
        Returns: string
      }
      create_list_item: {
        Args: {
          p_actor_user_id: string
          p_assignee_member_id?: string
          p_category?: string
          p_list_id: string
          p_note?: string
          p_priority?: Database["public"]["Enums"]["task_priority"]
          p_quantity?: number
          p_request_id?: string
          p_title: string
          p_unit?: string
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
      create_task: {
        Args: {
          p_actor_user_id: string
          p_assignee_member_ids?: string[]
          p_circle_id: string
          p_description?: string
          p_due_at?: string
          p_priority?: Database["public"]["Enums"]["task_priority"]
          p_recurrence_rule?: string
          p_request_id?: string
          p_rotation_member_ids?: string[]
          p_title: string
          p_visibility?: Database["public"]["Enums"]["content_visibility"]
          p_visibility_member_ids?: string[]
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
      respond_to_event: {
        Args: {
          p_actor_user_id: string
          p_event_id: string
          p_request_id?: string
          p_rsvp_status: Database["public"]["Enums"]["rsvp_status"]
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
      set_shopping_now: {
        Args: {
          p_active: boolean
          p_actor_user_id: string
          p_list_id: string
          p_request_id?: string
        }
        Returns: undefined
      }
      toggle_list_item: {
        Args: {
          p_actor_user_id: string
          p_completed: boolean
          p_expected_version?: number
          p_item_id: string
          p_request_id?: string
        }
        Returns: boolean
      }
      update_event: {
        Args: {
          p_actor_user_id: string
          p_all_day?: boolean
          p_confirmation_number?: string
          p_contact_address?: string
          p_contact_phone?: string
          p_description?: string
          p_documents_to_bring?: string
          p_ends_at?: string
          p_event_id: string
          p_follow_up_at?: string
          p_location?: string
          p_preparation_notes?: string
          p_provider_name?: string
          p_request_id?: string
          p_starts_at?: string
          p_timezone?: string
          p_title?: string
          p_transport_notes?: string
          p_visibility?: Database["public"]["Enums"]["content_visibility"]
          p_visibility_member_ids?: string[]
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
      event_status: "scheduled" | "cancelled"
      event_type: "event" | "appointment"
      invitation_status: "pending" | "accepted" | "revoked"
      list_type:
        | "shopping"
        | "grocery"
        | "packing"
        | "school"
        | "maintenance"
        | "gift"
        | "checklist"
      rsvp_status: "pending" | "accepted" | "declined" | "tentative"
      task_priority: "low" | "normal" | "high"
      task_status:
        | "open"
        | "in_progress"
        | "completed"
        | "skipped"
        | "cancelled"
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
      event_status: ["scheduled", "cancelled"],
      event_type: ["event", "appointment"],
      invitation_status: ["pending", "accepted", "revoked"],
      list_type: [
        "shopping",
        "grocery",
        "packing",
        "school",
        "maintenance",
        "gift",
        "checklist",
      ],
      rsvp_status: ["pending", "accepted", "declined", "tentative"],
      task_priority: ["low", "normal", "high"],
      task_status: ["open", "in_progress", "completed", "skipped", "cancelled"],
    },
  },
} as const

