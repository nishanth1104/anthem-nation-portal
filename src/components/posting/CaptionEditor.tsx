import React from 'react';
import { Hash, X } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { SocialPlatform } from '@/types/features';

interface CaptionEditorProps {
  platform?: SocialPlatform;
  caption: string;
  hashtags: string[];
  onCaptionChange: (caption: string) => void;
  onHashtagsChange: (hashtags: string[]) => void;
}

const CHARACTER_LIMITS: Record<SocialPlatform, number> = {
  tiktok: 2200,
  instagram: 2200,
  youtube: 5000,
  x: 280,
  facebook: 63206,
  linkedin: 3000,
};

/**
 * Caption Editor component
 * Caption input with character limits and hashtag management
 */
export default function CaptionEditor({
  platform,
  caption,
  hashtags,
  onCaptionChange,
  onHashtagsChange,
}: CaptionEditorProps) {
  const [hashtagInput, setHashtagInput] = React.useState('');

  const characterLimit = platform ? CHARACTER_LIMITS[platform] : 2200;
  const remainingChars = characterLimit - caption.length;
  const isOverLimit = remainingChars < 0;

  const handleAddHashtag = () => {
    const tag = hashtagInput.trim().replace('#', '');
    if (tag && !hashtags.includes(tag)) {
      onHashtagsChange([...hashtags, tag]);
      setHashtagInput('');
    }
  };

  const handleRemoveHashtag = (tag: string) => {
    onHashtagsChange(hashtags.filter((t) => t !== tag));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddHashtag();
    }
  };

  return (
    <div className="space-y-4">
      {/* Caption Input */}
      <div className="space-y-2">
        <Textarea
          placeholder="Write your caption..."
          value={caption}
          onChange={(e) => onCaptionChange(e.target.value)}
          className="min-h-[120px] resize-none"
        />
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">
            {platform && `${CHARACTER_LIMITS[platform].toLocaleString()} character limit`}
          </span>
          <span className={isOverLimit ? 'text-destructive font-semibold' : 'text-muted-foreground'}>
            {remainingChars.toLocaleString()} characters remaining
          </span>
        </div>
      </div>

      {/* Hashtags */}
      <div className="space-y-2">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Add hashtags"
              value={hashtagInput}
              onChange={(e) => setHashtagInput(e.target.value)}
              onKeyPress={handleKeyPress}
              className="pl-9"
            />
          </div>
          <Button type="button" onClick={handleAddHashtag} variant="outline">
            Add
          </Button>
        </div>

        {hashtags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {hashtags.map((tag) => (
              <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                #{tag}
                <X
                  className="h-3 w-3 cursor-pointer hover:text-destructive"
                  onClick={() => handleRemoveHashtag(tag)}
                />
              </Badge>
            ))}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          {hashtags.length} hashtag{hashtags.length !== 1 ? 's' : ''} added
        </p>
      </div>
    </div>
  );
}
