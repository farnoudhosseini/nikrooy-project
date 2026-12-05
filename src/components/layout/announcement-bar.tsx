import { SubscribeButton } from "./subscribe-button";

// farnoudhosseini */ Full-bleed announcement strip; height 52px per reference measurement. The pitch sits
// on the start edge and the subscription CTA answers it from the opposite edge.
export function AnnouncementBar() {
  return (
    <div
      className="relative text-white backdrop-blur-xl"
      style={{
        background:
          "linear-gradient(135deg, #0a0a0b 0%, #1c1c1f 18%, #3a3a3f 38%, #17171a 55%, #26262b 72%, #0c0c0e 100%)",
      }}
    >
      <div className="mx-auto flex h-13 w-full max-w-panel items-center justify-between gap-3 px-4">
        <p className="min-w-0 truncate text-xs font-medium sm:text-sm">
          کارِ تیمت را نصف کن؛ ۱۰ ابزار پیشرفته و دستیار هوش مصنوعی در یک اشتراک
        </p>
        <SubscribeButton />
      </div>
    </div>
  );
}
