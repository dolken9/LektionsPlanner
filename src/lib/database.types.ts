// Genererad från Supabase-schemat (supabase gen types). Uppdatera vid schemaändringar.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.1" }
  public: {
    Tables: {
      profiles: {
        Row: {id: string; full_name: string | null; school: string | null; grade_spans: string[]; onboarded: boolean; theme: string; skola24_host: string | null; skola24_unit_guid: string | null; skola24_unit_name: string | null; skola24_signature: string | null; schedule_color_by: string; created_at: string; updated_at: string }
        Insert: {id: string; full_name?: string | null; school?: string | null; grade_spans?: string[]; onboarded?: boolean; theme?: string; skola24_host?: string | null; skola24_unit_guid?: string | null; skola24_unit_name?: string | null; skola24_signature?: string | null; schedule_color_by?: string; created_at?: string; updated_at?: string }
        Update: {id?: string; full_name?: string | null; school?: string | null; grade_spans?: string[]; onboarded?: boolean; theme?: string; skola24_host?: string | null; skola24_unit_guid?: string | null; skola24_unit_name?: string | null; skola24_signature?: string | null; schedule_color_by?: string; created_at?: string; updated_at?: string }
        Relationships: []
      }
      subjects: {
        Row: {id: string; user_id: string; skolverket_code: string | null; name: string; grade_span: string; color: string; created_at: string }
        Insert: {id?: string; user_id?: string; skolverket_code?: string | null; name: string; grade_span: string; color?: string; created_at?: string }
        Update: {id?: string; user_id?: string; skolverket_code?: string | null; name?: string; grade_span?: string; color?: string; created_at?: string }
        Relationships: []
      }
      blocks: {
        Row: {id: string; user_id: string; subject_id: string | null; title: string; description: string | null; grade: number | null; start_date: string; end_date: string; color: string; created_at: string; updated_at: string }
        Insert: {id?: string; user_id?: string; subject_id?: string | null; title: string; description?: string | null; grade?: number | null; start_date: string; end_date: string; color?: string; created_at?: string; updated_at?: string }
        Update: {id?: string; user_id?: string; subject_id?: string | null; title?: string; description?: string | null; grade?: number | null; start_date?: string; end_date?: string; color?: string; created_at?: string; updated_at?: string }
        Relationships: [{ foreignKeyName: "blocks_subject_id_fkey"; columns: ["subject_id"]; isOneToOne: false; referencedRelation: "subjects"; referencedColumns: ["id"] }]
      }
      area_plans: {
        Row: {id: string; user_id: string; block_id: string | null; subject_id: string | null; title: string; description: string | null; grade: number | null; start_date: string; end_date: string; goals: string | null; assessment: string | null; central_content: Json; grading_criteria: Json; status: string; created_at: string; updated_at: string }
        Insert: {id?: string; user_id?: string; block_id?: string | null; subject_id?: string | null; title: string; description?: string | null; grade?: number | null; start_date: string; end_date: string; goals?: string | null; assessment?: string | null; central_content?: Json; grading_criteria?: Json; status?: string; created_at?: string; updated_at?: string }
        Update: {id?: string; user_id?: string; block_id?: string | null; subject_id?: string | null; title?: string; description?: string | null; grade?: number | null; start_date?: string; end_date?: string; goals?: string | null; assessment?: string | null; central_content?: Json; grading_criteria?: Json; status?: string; created_at?: string; updated_at?: string }
        Relationships: [{ foreignKeyName: "area_plans_block_id_fkey"; columns: ["block_id"]; isOneToOne: false; referencedRelation: "blocks"; referencedColumns: ["id"] }, { foreignKeyName: "area_plans_subject_id_fkey"; columns: ["subject_id"]; isOneToOne: false; referencedRelation: "subjects"; referencedColumns: ["id"] }]
      }
      lessons: {
        Row: {id: string; user_id: string; area_plan_id: string | null; subject_id: string | null; title: string; lesson_date: string; start_time: string | null; duration_minutes: number | null; goals: string | null; content: string | null; materials: string | null; homework: string | null; notes: string | null; reflection: string | null; central_content: Json; grading_criteria: Json; status: string; created_at: string; updated_at: string }
        Insert: {id?: string; user_id?: string; area_plan_id?: string | null; subject_id?: string | null; title: string; lesson_date: string; start_time?: string | null; duration_minutes?: number | null; goals?: string | null; content?: string | null; materials?: string | null; homework?: string | null; notes?: string | null; reflection?: string | null; central_content?: Json; grading_criteria?: Json; status?: string; created_at?: string; updated_at?: string }
        Update: {id?: string; user_id?: string; area_plan_id?: string | null; subject_id?: string | null; title?: string; lesson_date?: string; start_time?: string | null; duration_minutes?: number | null; goals?: string | null; content?: string | null; materials?: string | null; homework?: string | null; notes?: string | null; reflection?: string | null; central_content?: Json; grading_criteria?: Json; status?: string; created_at?: string; updated_at?: string }
        Relationships: [{ foreignKeyName: "lessons_area_plan_id_fkey"; columns: ["area_plan_id"]; isOneToOne: false; referencedRelation: "area_plans"; referencedColumns: ["id"] }, { foreignKeyName: "lessons_subject_id_fkey"; columns: ["subject_id"]; isOneToOne: false; referencedRelation: "subjects"; referencedColumns: ["id"] }]
      }
      classes: {
        Row: {id: string; user_id: string; subject_id: string | null; name: string; created_at: string }
        Insert: {id?: string; user_id?: string; subject_id?: string | null; name: string; created_at?: string }
        Update: {id?: string; user_id?: string; subject_id?: string | null; name?: string; created_at?: string }
        Relationships: [{ foreignKeyName: "classes_subject_id_fkey"; columns: ["subject_id"]; isOneToOne: false; referencedRelation: "subjects"; referencedColumns: ["id"] }]
      }
      schedule_slots: {
        Row: {id: string; user_id: string; weekday: number; start_time: string; end_time: string; title: string; class_name: string; room: string | null; details: string | null; subject_id: string | null; class_id: string | null; created_at: string }
        Insert: {id?: string; user_id?: string; weekday: number; start_time: string; end_time: string; title: string; class_name?: string; room?: string | null; details?: string | null; subject_id?: string | null; class_id?: string | null; created_at?: string }
        Update: {id?: string; user_id?: string; weekday?: number; start_time?: string; end_time?: string; title?: string; class_name?: string; room?: string | null; details?: string | null; subject_id?: string | null; class_id?: string | null; created_at?: string }
        Relationships: [{ foreignKeyName: "schedule_slots_subject_id_fkey"; columns: ["subject_id"]; isOneToOne: false; referencedRelation: "subjects"; referencedColumns: ["id"] }, { foreignKeyName: "schedule_slots_class_id_fkey"; columns: ["class_id"]; isOneToOne: false; referencedRelation: "classes"; referencedColumns: ["id"] }]
      }
      lesson_classes: {
        Row: {lesson_id: string; class_id: string; user_id: string }
        Insert: {lesson_id: string; class_id: string; user_id?: string }
        Update: {lesson_id?: string; class_id?: string; user_id?: string }
        Relationships: [{ foreignKeyName: "lesson_classes_lesson_id_fkey"; columns: ["lesson_id"]; isOneToOne: false; referencedRelation: "lessons"; referencedColumns: ["id"] }, { foreignKeyName: "lesson_classes_class_id_fkey"; columns: ["class_id"]; isOneToOne: false; referencedRelation: "classes"; referencedColumns: ["id"] }]
      }
      area_plan_classes: {
        Row: {area_plan_id: string; class_id: string; user_id: string }
        Insert: {area_plan_id: string; class_id: string; user_id?: string }
        Update: {area_plan_id?: string; class_id?: string; user_id?: string }
        Relationships: [{ foreignKeyName: "area_plan_classes_area_plan_id_fkey"; columns: ["area_plan_id"]; isOneToOne: false; referencedRelation: "area_plans"; referencedColumns: ["id"] }, { foreignKeyName: "area_plan_classes_class_id_fkey"; columns: ["class_id"]; isOneToOne: false; referencedRelation: "classes"; referencedColumns: ["id"] }]
      }
      class_colors: {
        Row: {user_id: string; class_key: string; color: string; updated_at: string }
        Insert: {user_id?: string; class_key: string; color: string; updated_at?: string }
        Update: {user_id?: string; class_key?: string; color?: string; updated_at?: string }
        Relationships: []
      }
      attachments: {
        Row: {id: string; user_id: string; block_id: string | null; area_plan_id: string | null; lesson_id: string | null; storage_path: string; name: string; mime_type: string | null; size_bytes: number; created_at: string; section: string | null }
        Insert: {id?: string; user_id?: string; block_id?: string | null; area_plan_id?: string | null; lesson_id?: string | null; storage_path: string; name: string; mime_type?: string | null; size_bytes?: number; created_at?: string; section?: string | null }
        Update: {id?: string; user_id?: string; block_id?: string | null; area_plan_id?: string | null; lesson_id?: string | null; storage_path?: string; name?: string; mime_type?: string | null; size_bytes?: number; created_at?: string; section?: string | null }
        Relationships: [{ foreignKeyName: "attachments_block_id_fkey"; columns: ["block_id"]; isOneToOne: false; referencedRelation: "blocks"; referencedColumns: ["id"] }, { foreignKeyName: "attachments_area_plan_id_fkey"; columns: ["area_plan_id"]; isOneToOne: false; referencedRelation: "area_plans"; referencedColumns: ["id"] }, { foreignKeyName: "attachments_lesson_id_fkey"; columns: ["lesson_id"]; isOneToOne: false; referencedRelation: "lessons"; referencedColumns: ["id"] }]
      }
      achievements: {
        Row: {user_id: string; key: string; earned_at: string; seen_at: string | null }
        Insert: {user_id?: string; key: string; earned_at?: string; seen_at?: string | null }
        Update: {user_id?: string; key?: string; earned_at?: string; seen_at?: string | null }
        Relationships: []
      }
      friendships: {
        Row: {id: string; requester_id: string; addressee_id: string; status: string; created_at: string; responded_at: string | null }
        Insert: {id?: string; requester_id: string; addressee_id: string; status?: string; created_at?: string; responded_at?: string | null }
        Update: {id?: string; requester_id?: string; addressee_id?: string; status?: string; created_at?: string; responded_at?: string | null }
        Relationships: []
      }
      chats: {
        Row: {id: string; is_group: boolean; name: string | null; description: string | null; created_by: string | null; created_at: string; last_message_at: string }
        Insert: {id?: string; is_group?: boolean; name?: string | null; description?: string | null; created_by?: string | null; created_at?: string; last_message_at?: string }
        Update: {id?: string; is_group?: boolean; name?: string | null; description?: string | null; created_by?: string | null; created_at?: string; last_message_at?: string }
        Relationships: []
      }
      chat_members: {
        Row: {chat_id: string; user_id: string; role: string; joined_at: string; last_read_at: string }
        Insert: {chat_id: string; user_id: string; role?: string; joined_at?: string; last_read_at?: string }
        Update: {chat_id?: string; user_id?: string; role?: string; joined_at?: string; last_read_at?: string }
        Relationships: [{ foreignKeyName: "chat_members_chat_id_fkey"; columns: ["chat_id"]; isOneToOne: false; referencedRelation: "chats"; referencedColumns: ["id"] }]
      }
      chat_messages: {
        Row: {id: string; chat_id: string; sender_id: string | null; body: string; created_at: string }
        Insert: {id?: string; chat_id: string; sender_id?: string | null; body: string; created_at?: string }
        Update: {id?: string; chat_id?: string; sender_id?: string | null; body?: string; created_at?: string }
        Relationships: [{ foreignKeyName: "chat_messages_chat_id_fkey"; columns: ["chat_id"]; isOneToOne: false; referencedRelation: "chats"; referencedColumns: ["id"] }]
      }
      chat_shares: {
        Row: {id: string; chat_id: string; item_type: string; item_id: string; shared_by: string; can_edit: boolean; created_at: string }
        Insert: {id?: string; chat_id: string; item_type: string; item_id: string; shared_by?: string; can_edit?: boolean; created_at?: string }
        Update: {id?: string; chat_id?: string; item_type?: string; item_id?: string; shared_by?: string; can_edit?: boolean; created_at?: string }
        Relationships: [{ foreignKeyName: "chat_shares_chat_id_fkey"; columns: ["chat_id"]; isOneToOne: false; referencedRelation: "chats"; referencedColumns: ["id"] }]
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      sync_achievements: { Args: Record<PropertyKey, never>; Returns: { key: string; earned_at: string }[] }
      mark_achievements_seen: { Args: Record<PropertyKey, never>; Returns: undefined }
      send_friend_request: { Args: { p_email: string }; Returns: string }
      respond_friend_request: { Args: { p_id: string; p_accept: boolean }; Returns: undefined }
      list_friends: { Args: Record<PropertyKey, never>; Returns: { friendship_id: string; user_id: string; name: string; email: string; status: string; incoming: boolean; created_at: string }[] }
      is_chat_member: { Args: { p_chat: string }; Returns: boolean }
      open_direct_chat: { Args: { p_friend: string }; Returns: string }
      create_group: { Args: { p_name: string; p_description: string; p_members: string[] }; Returns: string }
      add_group_members: { Args: { p_chat: string; p_members: string[] }; Returns: undefined }
      update_group: { Args: { p_chat: string; p_name: string; p_description: string }; Returns: undefined }
      leave_group: { Args: { p_chat: string }; Returns: undefined }
      remove_group_member: { Args: { p_chat: string; p_user: string }; Returns: undefined }
      list_chats: { Args: Record<PropertyKey, never>; Returns: { id: string; is_group: boolean; title: string; description: string | null; other_user_id: string | null; member_count: number; last_message: string | null; last_sender: string | null; last_message_at: string; unread: number; role: string }[] }
      chat_people: { Args: { p_chat: string }; Returns: { user_id: string; name: string; email: string; role: string; joined_at: string }[] }
      unread_count: { Args: Record<PropertyKey, never>; Returns: number }
      planning_access: { Args: { p_type: string; p_id: string }; Returns: string | null }
      share_planning: { Args: { p_chat: string; p_type: string; p_id: string; p_can_edit: boolean }; Returns: undefined }
      chat_shared_plannings: { Args: { p_chat: string }; Returns: { share_id: string; item_type: string; item_id: string; title: string; start_date: string; end_date: string; owner_id: string; owner_name: string; shared_by: string; shared_by_name: string; can_edit: boolean; created_at: string; updated_at: string }[] }
      shared_with_me: { Args: Record<PropertyKey, never>; Returns: { share_id: string; chat_id: string; chat_title: string; item_type: string; item_id: string; title: string; start_date: string; end_date: string; owner_name: string; can_edit: boolean; created_at: string }[] }
      planning_shares: { Args: { p_type: string; p_id: string }; Returns: { share_id: string; chat_id: string; chat_title: string; is_group: boolean; can_edit: boolean }[] }
      get_planning: { Args: { p_type: string; p_id: string }; Returns: Json }
      update_planning: { Args: { p_type: string; p_id: string; p_fields: Json }; Returns: undefined }
      add_shared_lesson: { Args: { p_area: string; p_title: string; p_date: string }; Returns: string }
      copy_planning: { Args: { p_type: string; p_id: string }; Returns: string }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"]
export type TablesInsert<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Insert"]
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Update"]
