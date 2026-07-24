"use client";
import { useState } from "react";

import BentoCard from "./BentoCard";

/** MEDIA-1 — 3 thành phẩm Higgsfield trong public/media/ hiển thị với motion
 *  CSS thuần kiểu After Effects (Ken Burns, light sweep, float — tắt theo
 *  prefers-reduced-motion). File nào 404 thì ẩn khung tương ứng. */
export default function MediaShowcase() {
  const [heroOk, setHeroOk] = useState(true);
  const [mapOk, setMapOk] = useState(true);
  const [videoOk, setVideoOk] = useState(true);

  if (!heroOk && !mapOk && !videoOk) return null;

  return (
    <BentoCard
      tag="MEDIA GALLERY"
      title="Thành phẩm AI từ số liệu thật"
      insight="Ảnh & video sinh từ Media Studio — Ken Burns, flash sweep, float motion ngay trên web."
      accent="blue"
      id="media-gallery"
      className="col-span-12"
    >
      <div className="grid grid-cols-12 gap-4">
        {heroOk && (
          <figure className="media-frame media-sweep media-parallax group col-span-12 lg:col-span-7 aspect-video">
            {/* eslint-disable-next-line @next/next/no-img-element -- asset tĩnh public/, giữ pipeline media đơn giản */}
            <img
              src="/media/hero-visual.png"
              alt="Poster data-art bản đồ Việt Nam — cụm dự án Bắc/Nam"
              onError={() => setHeroOk(false)}
              className="media-kenburns h-full w-full object-cover"
            />
            <figcaption className="media-caption text-xs">
              <span className="font-head font-semibold">Poster data-art</span>
              <span className="ml-2 font-mono-num opacity-80">GPT Image 2 · 2K</span>
            </figcaption>
          </figure>
        )}

        {mapOk && (
          <figure className="media-frame media-float group col-span-12 lg:col-span-5 lg:row-span-2 bg-white min-h-72">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/media/vn-map.png"
              alt="Heatmap bố trí 5 dự án trên bản đồ Việt Nam"
              onError={() => setMapOk(false)}
              className="h-full w-full object-contain p-3 transition-transform duration-700 group-hover:scale-105"
            />
            <figcaption className="media-caption text-xs">
              <span className="font-head font-semibold">Heatmap 5 dự án — Bắc 2 · Nam 3</span>
              <span className="ml-2 font-mono-num opacity-80">GPT Image 2 · 3:4</span>
            </figcaption>
          </figure>
        )}

        {videoOk && (
          <figure className="media-frame media-sweep media-parallax col-span-12 lg:col-span-7 aspect-video">
            <video
              autoPlay
              muted
              loop
              playsInline
              onError={() => setVideoOk(false)}
              className="h-full w-full object-cover"
              src="/media/ambient-loop.mp4"
            />
            <figcaption className="media-caption text-xs">
              <span className="font-head font-semibold">
                Ambient loop — CC Ball, tag 2/0/3 fade-in
              </span>
              <span className="ml-2 font-mono-num opacity-80">Seedance 2.0 · 10s</span>
            </figcaption>
          </figure>
        )}
      </div>
    </BentoCard>
  );
}
