"use client";

/** Nền "dãy ngân hà" động — blue nhạt gradient trắng (Higgsfield):
 *  ảnh gpt_image_2 high-key → video ambient loop seedance_2_0 (start_image).
 *  High-key trắng nên blend thẳng lên card sáng, không dính lesson hộp đen §4.
 *  LUÔN chạy video (không gate reduced-motion — Windows user tắt Animation effects);
 *  poster = khung đầu nên trước khi video load vẫn thấy galaxy tĩnh. */
export default function GalaxyBackdrop() {
  return (
    <>
      <video
        className="galaxy-video"
        src="/media/galaxy-loop.mp4"
        poster="/media/galaxy-bg.jpg"
        autoPlay
        muted
        loop
        playsInline
      />
      {/* Voan trắng giữ tương phản chữ/chart phía trên */}
      <div className="galaxy-veil" />
    </>
  );
}
