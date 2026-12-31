import type { MusicTrackContent } from "@/types/content";

export const MUSIC_DATA: MusicTrackContent = {
  id: "track-primary",
  title: "Our Song",
  artist: "Akash ❤️ Guddu",
  /**
   * Optional custom music managed via `assets/music/` and Admin Music Manager.
   * Left empty by default so music controls hide gracefully until a file exists.
   */
  audioSrc: "",
  coverArtSrc: "",
  pageTurnSfxSrc: "",
  defaultVolume: 0.6,
  storageBucketPath: "",
};
