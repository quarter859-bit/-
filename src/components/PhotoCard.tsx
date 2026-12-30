import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { PHOTO_ASSETS, PhotoKey } from '../types/school';

interface PhotoCardProps {
  photoKey: PhotoKey;
  aspectClass?: string;
  className?: string;
  children?: React.ReactNode;
  overlayScrim?: boolean;
}

export function PhotoCard({
  photoKey,
  aspectClass = 'aspect-[4/3]',
  className = '',
  children,
  overlayScrim = false,
}: PhotoCardProps) {
  const [failed, setFailed] = useState(false);
  const asset = PHOTO_ASSETS[photoKey];

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#EFE4D4] to-[#D9C5AD] dark:from-[#30241C] dark:to-[#1F1712] ${aspectClass} ${className}`}
    >
      {!failed ? (
        <img
          src={asset.url}
          alt={asset.alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-out"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#6B5444] dark:text-[#BEA896]">
          <BookOpen className="w-8 h-8 opacity-60" />
          <span className="text-xs font-medium px-4 text-center">{asset.alt}</span>
        </div>
      )}

      {overlayScrim && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#1A120C]/85 via-[#1A120C]/35 to-transparent"
        />
      )}

      {children}
    </div>
  );
}
