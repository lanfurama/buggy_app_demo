import React from 'react';
import type { LucideIcon } from 'lucide-react';
import type { GuestAssetConfig } from '../config/guestUi.types';
import { resolveLucideIcon } from '../config/lucideRegistry';

interface GuestAssetIconProps {
  asset?: GuestAssetConfig;
  /** Tên icon trong LUCIDE_ICON_REGISTRY khi không override trong config */
  defaultIconName: string;
  FallbackIcon: LucideIcon;
  size?: number;
  className?: string;
  strokeWidth?: number;
}

/**
 * Icon/ảnh guest: ưu tiên `imageUrl` trong config, không thì Lucide theo `iconName` hoặc mặc định.
 */
export const GuestAssetIcon: React.FC<GuestAssetIconProps> = ({
  asset,
  defaultIconName,
  FallbackIcon,
  size = 22,
  className = '',
  strokeWidth = 2.5,
}) => {
  const iconName = asset?.iconName ?? defaultIconName;
  const Icon = resolveLucideIcon(iconName, FallbackIcon);
  if (asset?.imageUrl) {
    return (
      <img
        src={asset.imageUrl}
        alt={asset.imageAlt ?? ''}
        width={size}
        height={size}
        className={`object-contain ${className}`}
        loading="lazy"
        decoding="async"
      />
    );
  }
  return <Icon size={size} className={className} strokeWidth={strokeWidth} />;
};
