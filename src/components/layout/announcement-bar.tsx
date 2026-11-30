import Link from "next/link";

// farnoudhosseini */ Full-bleed announcement strip; height 52px per reference measurement.
export function AnnouncementBar() {
  return (
    <div
      className="relative text-white backdrop-blur-xl"
      style={{
        background:
          "linear-gradient(135deg, #0a0a0b 0%, #1c1c1f 18%, #3a3a3f 38%, #17171a 55%, #26262b 72%, #0c0c0e 100%)",
      }}
    >
      <div className="mx-auto flex h-13 w-full max-w-panel items-center justify-center px-4 text-center">
        <Link href="/panel/shop" className="text-sm font-medium hover:underline decoration-white/60 underline-offset-4">
          خرید اشتراک 🔥 دسترسی به +10 ابزار پیشرفته
        </Link>
      </div>
    </div>
  );
}
