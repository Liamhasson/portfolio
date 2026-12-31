import Image from "next/image";
import type { CSSProperties } from "react";
import "./in-use.css";

type Props = {
  src: string; alt: string; width?: number; height?: number; className?: string;
  /** Where to look when the frame crops the picture: percent from the left, on a wide page and on a phone. */
  at?: number; atPhone?: number;
  /** The frame's shape on a wide page (the picture's own unless said) and on a phone. */
  shape?: string; shapePhone?: string;
  /** Its width on a wide page. */
  wide?: string;
  first?: boolean;
};

/** Someone using the product, in every study (Liam, 31 Dec 2026: "I want to humanize the case studies ... showing the products in
 *  real life scenarios"). The scenes are generated in Figma; the screens are the products' own, put on afterwards
 *  (scripts/capture/screen-on-photo.mjs). On a phone the frame closes in on the device. */
export function InUse({ src, alt, width = 2560, height = 1429, className = "", at = 50, atPhone = at, shape, shapePhone = "4 / 5", wide = "92vw", first = false }: Props) {
  const [w, h] = shapePhone.split("/").map(Number);
  const style = { "--shape": shape ?? `${width} / ${height}`, "--shape-m": shapePhone, "--at": `${at}%`, "--at-m": `${atPhone}%` } as CSSProperties;
  return (
    <div className={`in-use ${className}`.trim()} style={style}>
      <Image src={src} alt={alt} width={width} height={height} preload={first} sizes={`(min-width: 1100px) ${wide}, (min-width: 700px) 100vw, ${Math.ceil((h / w) * (width / height) * 92)}vw`} />
    </div>
  );
}
