import type { VideoSlot } from "@/lib/howItWorks/media";

/** One of our own short videos. Nothing but the cover is downloaded until play is pressed. */
export function VideoPlayer({ video, label }: { video: VideoSlot; label: string }) {
  return (
    <video controls playsInline preload="none" poster={video.poster ?? undefined} className="aspect-video w-full bg-ink" aria-label={label}>
      <source src={video.src ?? undefined} type="video/mp4" />
    </video>
  );
}

/** "1:27" */
export function videoLength({ seconds }: VideoSlot): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
