/**
 * The media for the «كيف تعمل المنصة» page. Each slot stays `null` until the
 * file is placed under `public/how-it-works/` and its path set here; a null
 * slot renders a labelled placeholder instead of a broken player.
 */
export type VideoSlot = { id: "addPatient" | "designPlan" | "followUp"; src: string | null; poster: string | null };

export const VIDEOS: VideoSlot[] = [
  { id: "addPatient", src: null, poster: null },
  { id: "designPlan", src: null, poster: null },
  { id: "followUp", src: null, poster: null },
];

/** The one flow diagram (an image); the numbered steps below it always show. */
export const DIAGRAM: { src: string | null } = { src: null };
