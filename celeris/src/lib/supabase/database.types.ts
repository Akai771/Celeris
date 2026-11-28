// Generated from the Supabase schema (project: celeris). Regenerate after schema changes.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      share_files: {
        Row: {
          completed: boolean
          encrypted_meta: string
          id: string
          object_key: string
          position: number
          share_id: string
          size: number
          upload_id: string | null
        }
        Insert: {
          completed?: boolean
          encrypted_meta: string
          id?: string
          object_key: string
          position: number
          share_id: string
          size: number
          upload_id?: string | null
        }
        Update: {
          completed?: boolean
          encrypted_meta?: string
          id?: string
          object_key?: string
          position?: number
          share_id?: string
          size?: number
          upload_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "share_files_share_id_fkey"
            columns: ["share_id"]
            isOneToOne: false
            referencedRelation: "shares"
            referencedColumns: ["id"]
          },
        ]
      }
      share_reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          owner_id: string | null
          reason: string
          reporter_hash: string
          share_id: string | null
        }
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          owner_id?: string | null
          reason: string
          reporter_hash: string
          share_id?: string | null
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          owner_id?: string | null
          reason?: string
          reporter_hash?: string
          share_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "share_reports_share_id_fkey"
            columns: ["share_id"]
            isOneToOne: false
            referencedRelation: "shares"
            referencedColumns: ["id"]
          },
        ]
      }
      shares: {
        Row: {
          completed_at: string | null
          created_at: string
          download_count: number
          duration_seconds: number
          expires_at: string
          file_count: number
          id: string
          status: string
          total_size: number
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          download_count?: number
          duration_seconds: number
          expires_at: string
          file_count: number
          id?: string
          status?: string
          total_size: number
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          download_count?: number
          duration_seconds?: number
          expires_at?: string
          file_count?: number
          id?: string
          status?: string
          total_size?: number
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_share: {
        Args: { p_duration: number; p_files: Json }
        Returns: {
          file_id: string
          file_position: number
          object_key: string
          share_id: string
        }[]
      }
      rate_limit_hit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
