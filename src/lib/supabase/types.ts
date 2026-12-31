/**
 * Future Supabase Database & Storage Schema Contracts (Phase 2)
 *
 * These interfaces mirror the planned PostgreSQL tables and Storage buckets
 * so Phase 1 UI architecture aligns cleanly without exposing private data.
 */

export interface SupabaseMemoryRow {
  id: string;
  title: string;
  caption: string;
  captured_at: string;
  storage_path: string;
  chapter_order: number;
  is_published: boolean;
  created_at: string;
}

export interface SupabaseLoveLetterRow {
  id: string;
  title: string;
  body_markdown: string;
  unlock_condition: string | null;
  opened_at: string | null;
  created_at: string;
}

export interface SupabaseQuizQuestionRow {
  id: string;
  prompt: string;
  options: string[];
  /** Stored & verified server-side / via authenticated RLS only */
  correct_option_index?: number;
  sweet_note: string;
  sort_order: number;
}

export interface SupabasePartnerReplyRow {
  id: string;
  prompt_id: string;
  reply_text: string;
  mood: string | null;
  created_at: string;
}

export interface SupabaseWish2027Row {
  id: string;
  wish_number: number; // 1..27
  title: string;
  description: string;
  is_fulfilled: boolean;
  fulfilled_at: string | null;
}

export interface UniverseDatabaseSchema {
  memories: SupabaseMemoryRow;
  love_letters: SupabaseLoveLetterRow;
  couple_quiz: SupabaseQuizQuestionRow;
  partner_replies: SupabasePartnerReplyRow;
  wishes_2027: SupabaseWish2027Row;
}
