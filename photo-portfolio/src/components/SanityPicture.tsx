import Image from 'next/image';

import { urlFor } from '@/sanity/image';
import type { SanityImage } from '@/sanity/queries';

type Props = {
  image: SanityImage;
  alt: string;
  /** Width of the generated source image, in pixels. */
  width: number;
  sizes: string;
  className?: string;
  priority?: boolean;
  /**
   * Crop to this width / height ratio (centred on the Studio hotspot). Leave
   * unset to show the image at its natural aspect ratio.
   */
  aspectRatio?: number;
};

/** A Sanity image with a blurred placeholder, at its natural or a fixed aspect ratio. */
export function SanityPicture({
  image,
  alt,
  width,
  sizes,
  className,
  priority,
  aspectRatio: fixedRatio,
}: Props) {
  const dimensions = image.asset.metadata?.dimensions;
  // The URL builder applies the Studio crop, so size the box to the cropped area.
  const crop = image.crop ?? { top: 0, bottom: 0, left: 0, right: 0 };
  const naturalRatio = dimensions
    ? (dimensions.width * (1 - crop.left - crop.right)) /
      (dimensions.height * (1 - crop.top - crop.bottom))
    : 3 / 2;
  const height = Math.round(width / (fixedRatio ?? naturalRatio));
  const lqip = image.asset.metadata?.lqip;

  const builder = urlFor(image).width(width).auto('format');
  const src = fixedRatio ? builder.height(height).fit('crop').url() : builder.fit('max').url();

  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      className={className}
      priority={priority}
      placeholder={lqip ? 'blur' : 'empty'}
      blurDataURL={lqip}
    />
  );
}
