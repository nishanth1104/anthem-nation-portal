import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import type { SocialPlatform } from '@/types/features';

interface PlatformSelectorProps {
  selected: SocialPlatform[];
  onChange: (platforms: SocialPlatform[]) => void;
}

const PLATFORMS: Array<{ value: SocialPlatform; label: string; color: string }> = [
  { value: 'tiktok', label: 'TikTok', color: 'bg-black' },
  { value: 'instagram', label: 'Instagram', color: 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500' },
  { value: 'youtube', label: 'YouTube', color: 'bg-red-600' },
  { value: 'x', label: 'X (Twitter)', color: 'bg-black' },
  { value: 'facebook', label: 'Facebook', color: 'bg-blue-600' },
  { value: 'linkedin', label: 'LinkedIn', color: 'bg-blue-700' },
];

/**
 * Platform Selector component
 * Multi-select checkboxes for social media platforms
 */
export default function PlatformSelector({ selected, onChange }: PlatformSelectorProps) {
  const handleToggle = (platform: SocialPlatform) => {
    const isSelected = selected.includes(platform);
    if (isSelected) {
      onChange(selected.filter((p) => p !== platform));
    } else {
      onChange([...selected, platform]);
    }
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      {PLATFORMS.map((platform) => {
        const isSelected = selected.includes(platform.value);

        return (
          <Card
            key={platform.value}
            className={`cursor-pointer transition-all ${
              isSelected ? 'ring-2 ring-primary' : ''
            }`}
            onClick={() => handleToggle(platform.value)}
          >
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <Checkbox
                  id={platform.value}
                  checked={isSelected}
                  onCheckedChange={() => handleToggle(platform.value)}
                />
                <div className="flex items-center gap-2 flex-1">
                  <div className={`w-8 h-8 rounded-full ${platform.color}`} />
                  <Label
                    htmlFor={platform.value}
                    className="cursor-pointer font-semibold"
                  >
                    {platform.label}
                  </Label>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
