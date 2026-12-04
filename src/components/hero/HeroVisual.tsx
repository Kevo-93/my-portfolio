"use client";

import dynamic from "next/dynamic";

/*
 * Loads the WebGL code as a separate, lazily loaded JavaScript file.
 * ssr: false → it never runs on the server and is not part of the HTML,
 * so the headline and text render first without waiting for it.
 */
const HeroCanvas = dynamic(() => import("./HeroCanvas"), {
  ssr: false,
  loading: () => null,
});

export function HeroVisual({ anchorId }: { anchorId: string }) {
  return <HeroCanvas anchorId={anchorId} />;
}
