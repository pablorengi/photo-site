import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url';

import { client } from '@/sanity/client';
import type { SanityImage } from '@/sanity/queries';

const builder = createImageUrlBuilder(client);

export function urlFor(source: SanityImageSource) {
  return builder.image(source);
}

/** The image's size in pixels after the Studio crop, or undefined if the asset has no metadata. */
export function croppedSize(image: SanityImage): { width: number; height: number } | undefined {
  const dimensions = image.asset.metadata?.dimensions;
  if (!dimensions) return undefined;
  const crop = image.crop ?? { top: 0, bottom: 0, left: 0, right: 0 };
  return {
    width: Math.round(dimensions.width * (1 - crop.left - crop.right)),
    height: Math.round(dimensions.height * (1 - crop.top - crop.bottom)),
  };
}
