"use client";

import { clsx } from "clsx";
import { Grid2x2, ImageOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";

// Listing photos. Desktop: one large photo + up to four small ones in a grid
// with rounded outer corners (the grid adapts to 1–4 photos). Mobile: an
// edge-to-edge swipe strip with a position counter. More than five photos →
// "show all" opens every photo in a scrolling dialog.
export function PhotoGallery({
  photos,
  title,
}: {
  photos: string[];
  title: string;
}) {
  const t = useTranslations("listingsDetail");
  const tCommon = useTranslations("common");
  const [index, setIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const alt = (i: number) =>
    t("photoAlt", { title, n: i + 1, total: photos.length });

  if (photos.length === 0) {
    return (
      <div className="flex aspect-[2/1] max-h-80 w-full flex-col items-center justify-center gap-2 rounded-2xl bg-surface-muted text-sm text-muted-foreground">
        <ImageOff size={28} strokeWidth={1.5} aria-hidden />
        {t("noPhotos")}
      </div>
    );
  }

  const shown = photos.slice(0, 5);
  const n = shown.length;

  return (
    <>
      {/* Mobile strip */}
      <div className="relative -mx-6 md:-mx-10 lg:hidden">
        <ul
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onScroll={(e) => {
            const el = e.currentTarget;
            setIndex(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
          }}
        >
          {photos.map((url, i) => (
            <li
              key={`${i}-${url}`}
              className="aspect-[4/3] w-full shrink-0 snap-center bg-surface-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- public storage URL, arbitrary host */}
              <img
                src={url}
                alt={alt(i)}
                loading={i === 0 ? "eager" : "lazy"}
                className="h-full w-full object-cover"
              />
            </li>
          ))}
        </ul>
        {photos.length > 1 && (
          <span
            aria-hidden
            className="absolute bottom-3 end-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium tabular-nums text-white"
          >
            {index + 1} / {photos.length}
          </span>
        )}
      </div>

      {/* Desktop grid */}
      <div className="relative hidden lg:block">
        <div
          className={clsx(
            "grid h-[min(60vh,30rem)] gap-2 overflow-hidden rounded-2xl",
            n === 1 && "grid-cols-1",
            n === 2 && "grid-cols-2",
            n === 3 && "grid-cols-[2fr_1fr] grid-rows-2",
            n >= 4 && "grid-cols-4 grid-rows-2",
          )}
        >
          {shown.map((url, i) => (
            <div
              key={`${i}-${url}`}
              className={clsx(
                "relative overflow-hidden bg-surface-muted",
                i === 0 && n === 3 && "row-span-2",
                i === 0 && n >= 4 && "col-span-2 row-span-2",
                i === 1 && n === 4 && "col-span-2",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- public storage URL, arbitrary host */}
              <img
                src={url}
                alt={alt(i)}
                loading={i === 0 ? "eager" : "lazy"}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          ))}
        </div>
        {photos.length > 5 && (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            aria-haspopup="dialog"
            className="absolute bottom-4 end-4 inline-flex h-9 items-center gap-2 rounded-lg border border-foreground bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
          >
            <Grid2x2 size={16} strokeWidth={1.75} aria-hidden />
            {t("showAllPhotos", { count: photos.length })}
          </button>
        )}
      </div>

      {photos.length > 5 && (
        <Dialog
          open={showAll}
          onClose={() => setShowAll(false)}
          title={t("photosTitle")}
          closeLabel={tCommon("close")}
          variant="center"
          className="sm:max-w-3xl!"
        >
          <ul className="flex flex-col gap-3">
            {photos.map((url, i) => (
              <li key={`${i}-${url}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- public storage URL, arbitrary host */}
                <img
                  src={url}
                  alt={alt(i)}
                  loading="lazy"
                  className="w-full rounded-xl bg-surface-muted object-cover"
                />
              </li>
            ))}
          </ul>
        </Dialog>
      )}
    </>
  );
}
