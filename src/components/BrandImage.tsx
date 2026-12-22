import { useId, type ImgHTMLAttributes } from 'react';
import { validBrandColor } from '@/lib/site-branding';

export function BrandImage({ color, ...props }: ImgHTMLAttributes<HTMLImageElement> & { color?: string | undefined }) {
  const id = `brand-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const tint = validBrandColor(color ?? '');
  const channel = (offset: number) => parseInt(tint.slice(offset, offset + 2), 16) / 255;
  return <>
    {tint && <svg width="0" height="0" aria-hidden="true" className="absolute"><defs><filter id={id} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={`${channel(1)*.2126} ${channel(1)*.7152} ${channel(1)*.0722} 0 0 ${channel(3)*.2126} ${channel(3)*.7152} ${channel(3)*.0722} 0 0 ${channel(5)*.2126} ${channel(5)*.7152} ${channel(5)*.0722} 0 0 0 0 0 1 0`} /></filter></defs></svg>}
    <img {...props} style={{ ...props.style, ...(tint ? { filter: `url(#${id})` } : {}) }} />
  </>;
}
