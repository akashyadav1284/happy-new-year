import type { UniverseDatabaseSchema } from "./types";

/**
 * Phase 2 Supabase Client Placeholder
 *
 * In Phase 1, no network calls or private credentials are initialised.
 * When Phase 2 begins, install `@supabase/supabase-js` and `@supabase/ssr`,
 * configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
 * and bind authenticated read/write helpers here.
 */

export interface UniverseRepository {
  isConfigured: boolean;
  getModuleStatus: () => Record<keyof UniverseDatabaseSchema, "pending-phase-2">;
}

export function createUniverseRepository(): UniverseRepository {
  return {
    isConfigured: false,
    getModuleStatus: () => ({
      memories: "pending-phase-2",
      love_letters: "pending-phase-2",
      couple_quiz: "pending-phase-2",
      partner_replies: "pending-phase-2",
      wishes_2027: "pending-phase-2",
    }),
  };
}
