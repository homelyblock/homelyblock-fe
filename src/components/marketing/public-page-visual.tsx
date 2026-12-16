"use client";

import Image from "next/image";
import { useI18n } from "@/i18n/provider";
import {
  publicVisuals,
  type PublicVisualId,
} from "@/features/marketing/public-visuals";

type PublicPageVisualProps = {
  visual: PublicVisualId;
};

export function PublicPageVisual({ visual }: PublicPageVisualProps) {
  const { t } = useI18n();
  const asset = publicVisuals[visual];

  return (
    <figure className="relative m-0 aspect-[2.2/1] w-full overflow-hidden rounded-2xl border border-border/70 shadow-[var(--theme-shadow)] sm:aspect-[16/10] lg:aspect-[4/3]">
      <Image
        src={asset.src}
        alt={t(asset.altKey)}
        fill
        priority
        sizes="(min-width: 1024px) 17rem, 100vw"
        className="object-cover object-center"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-[rgba(15,23,42,0.58)] via-[rgba(15,23,42,0.12)] to-transparent"
      />
      <figcaption className="absolute inset-x-0 bottom-0 p-3 sm:p-3.5">
        <p className="m-0 text-[0.78rem] font-semibold leading-snug text-white sm:text-[0.82rem]">
          {t(asset.captionKey)}
        </p>
      </figcaption>
    </figure>
  );
}
