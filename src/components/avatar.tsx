/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { cn, initials } from "@/lib/utils";

export function Avatar({
  src,
  name,
  size = "md",
  className,
}: {
  src?: string | null;
  name: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === (src ?? "");
  const currentSrc = failed ? null : src;

  const sizeClasses = {
    xs: "size-8 text-[0.68rem]",
    sm: "size-10 text-xs",
    md: "size-12 text-sm",
    lg: "size-20 text-xl",
    xl: "size-28 text-3xl",
  }[size];

  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-primary-soft font-extrabold text-primary",
        sizeClasses,
        className,
      )}
      aria-label={name}
    >
      {currentSrc ? (
        <img
          src={currentSrc}
          alt=""
          className="size-full object-cover"
          onError={() => setFailedSrc(src ?? "")}
          loading="lazy"
        />
      ) : (
        <span aria-hidden="true">{initials(name)}</span>
      )}
    </span>
  );
}
