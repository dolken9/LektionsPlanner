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
        Row: {id: string; user_id: string; subject_id: string; name: string; created_at: string }
        Insert: {id?: string; user_id?: string; subject_id: string; name: string; created_at?: string }
        Update: {id?: string; user_id?: string; subject_id?: string; name?: string; created_at?: string }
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
        Row: {id: string; user_id: string; block_id: string | null; area_plan_id: string | null; lesson_id: string | null; storage_path: string; name: string; mime_type: string | null; size_bytes: number; created_at: string }
        Insert: {id?: string; user_id?: string; block_id?: string | null; area_plan_id?: string | null; lesson_id?: string | null; storage_path: string; name: string; mime_type?: string | null; size_bytes?: number; created_at?: string }
        Update: {id?: string; user_id?: string; block_id?: string | null; area_plan_id?: string | null; lesson_id?: string | null; storage_path?: string; name?: string; mime_type?: string | null; size_bytes?: number; created_at?: string }
        Relationships: [{ foreignKeyName: "attachments_block_id_fkey"; columns: ["block_id"]; isOneToOne: false; referencedRelation: "blocks"; referencedColumns: ["id"] }, { foreignKeyName: "attachments_area_plan_id_fkey"; columns: ["area_plan_id"]; isOneToOne: false; referencedRelation: "area_plans"; referencedColumns: ["id"] }, { foreignKeyName: "attachments_lesson_id_fkey"; columns: ["lesson_id"]; isOneToOne: false; referencedRelation: "lessons"; referencedColumns: ["id"] }]
      }
      achievements: {
        Row: {user_id: string; key: string; earned_at: string; seen_at: string | null }
        Insert: {user_id?: string; key: string; earned_at?: string; seen_at?: string | null }
        Update: {user_id?: string; key?: string; earned_at?: string; seen_at?: string | null }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      sync_achievements: { Args: Record<PropertyKey, never>; Returns: { key: string; earned_at: string }[] }
      mark_achievements_seen: { Args: Record<PropertyKey, never>; Returns: undefined }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"]
export type TablesInsert<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Insert"]
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Update"]
