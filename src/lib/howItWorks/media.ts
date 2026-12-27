/**
 * The media for the «كيف تعمل المنصة» page in the dashboard; the public guides
 * show the same videos (lib/guides/guides.ts). Each slot stays `null` until the
 * file is placed under `public/how-it-works/` and its path set here; a null
 * slot renders a labelled placeholder instead of a broken player.
 *
 * Compress before adding (these came down by half with no visible change):
 * ffmpeg -i in.mp4 -c:v libx264 -preset slow -crf 27 -tune animation -g 150
 *   -c:a aac -b:a 96k -ac 1 -movflags +faststart -map_metadata -1 out.mp4
 * The poster is a frame of the video's title, 960px wide WebP. The files are
 * cached for a week, so a changed video needs a new file name.
 */
export type VideoSlot = { id: "addPatient" | "designPlan" | "followUp"; src: string | null; poster: string | null; seconds: number; added: string };

export const VIDEOS: VideoSlot[] = [
  { id: "addPatient", src: "/how-it-works/add-patient.mp4", poster: "/how-it-works/add-patient.webp", seconds: 71, added: "2026-12-22" },
  { id: "designPlan", src: "/how-it-works/design-plan.mp4", poster: "/how-it-works/design-plan.webp", seconds: 87, added: "2026-12-22" },
  { id: "followUp", src: "/how-it-works/follow-up.mp4", poster: "/how-it-works/follow-up.webp", seconds: 72, added: "2026-12-22" },
];

/** The one flow diagram (an image); the numbered steps below it always show. */
export const DIAGRAM: { src: string | null } = { src: null };
