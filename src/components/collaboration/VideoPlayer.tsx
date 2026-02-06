import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { updateViewerStatus, removeViewer } from '@/lib/videoComments';
import type { VideoComment } from '@/types/features';

interface VideoPlayerProps {
  deliverableId: string;
  videoUrl: string;
  comments: VideoComment[];
  onSeek?: (timestamp: number) => void;
  onAddComment?: (timestamp: number) => void;
}

/**
 * Video Player component
 * Custom video player with timeline comments and collaboration features
 */
export default function VideoPlayer({
  deliverableId,
  videoUrl,
  comments,
  onSeek,
  onAddComment,
}: VideoPlayerProps) {
  const { profile } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);

      // Update viewer status every 5 seconds
      if (profile?.id && Math.floor(video.currentTime) % 5 === 0) {
        updateViewerStatus(deliverableId, profile.id, video.currentTime);
      }
    };

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('loadedmetadata', handleLoadedMetadata);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);

      // Remove viewer status on unmount
      if (profile?.id) {
        removeViewer(deliverableId, profile.id);
      }
    };
  }, [deliverableId, profile?.id]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (playing) {
      video.pause();
    } else {
      video.play();
    }
    setPlaying(!playing);
  };

  const handleSeek = (value: number[]) => {
    const video = videoRef.current;
    if (!video) return;

    const newTime = value[0];
    video.currentTime = newTime;
    setCurrentTime(newTime);

    if (onSeek) {
      onSeek(newTime);
    }
  };

  const handleVolumeChange = (value: number[]) => {
    const video = videoRef.current;
    if (!video) return;

    const newVolume = value[0];
    video.volume = newVolume;
    setVolume(newVolume);
    setMuted(newVolume === 0);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = !muted;
    setMuted(!muted);
  };

  const toggleFullscreen = () => {
    const video = videoRef.current;
    if (!video) return;

    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      video.requestFullscreen();
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getCommentsAtTime = (time: number, range = 2) => {
    return comments.filter(
      (comment) =>
        Math.abs(comment.timestamp_seconds - time) <= range &&
        !comment.is_resolved
    );
  };

  const nearbyComments = getCommentsAtTime(currentTime);

  return (
    <Card className="overflow-hidden">
      <div className="relative bg-black aspect-video">
        {/* Video Element */}
        <video
          ref={videoRef}
          src={videoUrl}
          className="w-full h-full"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />

        {/* Comment Indicators on Timeline */}
        <div className="absolute bottom-16 left-0 right-0 px-4">
          <div className="relative h-1">
            {comments.map((comment) => {
              const position = (comment.timestamp_seconds / duration) * 100;
              return (
                <div
                  key={comment.id}
                  className="absolute w-2 h-2 bg-yellow-500 rounded-full -translate-y-1/2 cursor-pointer hover:scale-125 transition-transform"
                  style={{ left: `${position}%` }}
                  onClick={() => handleSeek([comment.timestamp_seconds])}
                  title={`Comment at ${formatTime(comment.timestamp_seconds)}`}
                />
              );
            })}
          </div>
        </div>

        {/* Controls */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
          <div className="space-y-2">
            {/* Progress Bar */}
            <Slider
              value={[currentTime]}
              max={duration}
              step={0.1}
              onValueChange={handleSeek}
              className="cursor-pointer"
            />

            {/* Control Buttons */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={togglePlay}
                  className="text-white hover:text-white hover:bg-white/20"
                >
                  {playing ? (
                    <Pause className="h-5 w-5" />
                  ) : (
                    <Play className="h-5 w-5" />
                  )}
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={toggleMute}
                    className="text-white hover:text-white hover:bg-white/20"
                  >
                    {muted || volume === 0 ? (
                      <VolumeX className="h-5 w-5" />
                    ) : (
                      <Volume2 className="h-5 w-5" />
                    )}
                  </Button>
                  <Slider
                    value={[muted ? 0 : volume]}
                    max={1}
                    step={0.1}
                    onValueChange={handleVolumeChange}
                    className="w-24"
                  />
                </div>

                <span className="text-white text-sm font-medium ml-2">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {onAddComment && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onAddComment(currentTime)}
                    className="text-white hover:text-white hover:bg-white/20"
                  >
                    <MessageSquare className="h-5 w-5 mr-2" />
                    Add Comment
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={toggleFullscreen}
                  className="text-white hover:text-white hover:bg-white/20"
                >
                  <Maximize className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Active Comment Indicator */}
        {nearbyComments.length > 0 && (
          <div className="absolute top-4 right-4">
            <Badge className="bg-yellow-500 text-black flex items-center gap-1">
              <MessageSquare className="h-3 w-3" />
              {nearbyComments.length} Comment{nearbyComments.length !== 1 ? 's' : ''}
            </Badge>
          </div>
        )}
      </div>
    </Card>
  );
}
