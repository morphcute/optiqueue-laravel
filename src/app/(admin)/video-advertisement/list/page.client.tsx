"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import {
  Volume2,
  VolumeX,
  Radio,
  ToggleRight,
  Plus,
  Edit2,
  Trash2,
  Play,
  RefreshCw,
} from "lucide-react";
import { LoginSettings } from "@prisma/client";

interface VideoListClientProps {
  settings?: LoginSettings | null;
}

export default function VideoListClient({ settings }: VideoListClientProps) {
  const [videos, setVideos] = useState<any[]>([]);
  const [lastUpdated, setLastUpdated] = useState("");
  const [mode, setMode] = useState<"loop" | "select">("select");
  const [loading, setLoading] = useState(false);
  const [videoVolume, setVideoVolume] = useState(70);
  const router = useRouter();
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    try {
      channelRef.current = new BroadcastChannel("video-volume");
    } catch {
      console.warn("BroadcastChannel not supported");
    }
    return () => {
      if (channelRef.current) channelRef.current.close();
    };
  }, []);

  useEffect(() => {
    const savedVolume = localStorage.getItem("videoVolume");
    const savedMode = localStorage.getItem("playbackMode");
    if (savedVolume) setVideoVolume(parseInt(savedVolume));
    if (savedMode) setMode(savedMode as "loop" | "select");
  }, []);

  const handleVolumeChange = async (newVolume: number) => {
    setVideoVolume(newVolume);
    localStorage.setItem("videoVolume", newVolume.toString());

    if (channelRef.current) {
      try {
        channelRef.current.postMessage({
          type: "VOLUME_CHANGE",
          volume: newVolume,
        });
      } catch {
        console.warn("Failed to broadcast");
      }
    }

    try {
      await fetch("/api/videos/volume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ volume: newVolume }),
      });
      toast.success(`Video volume set to ${newVolume}%`);
    } catch {
      toast.error("Failed to save volume");
    }
  };

  const fetchVideos = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/videos");
      const data = await res.json();
      setVideos(data.videos || []);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch {
      toast.error("Failed to fetch videos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this video?")) return;
    try {
      setLoading(true);
      const res = await fetch("/api/videos", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      if (res.ok) {
        toast.success("Video deleted successfully");
        fetchVideos();
      } else {
        toast.error("Failed to delete video");
      }
    } catch {
      toast.error("Error deleting video");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectVideo = async (id: number) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/videos/select?id=${id}`);
      const data = await res.json();

      if (res.ok && data.success) {
        toast.success(`Now displaying: ${data.video.title}`);
        fetchVideos();
      } else {
        toast.error(data.error || "Failed to select video");
      }
    } catch {
      toast.error("Error selecting video");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleLoop = async (id: number, currentLoop: number) => {
    try {
      setLoading(true);
      const res = await fetch("/api/videos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          loop: !currentLoop,
        }),
      });

      if (res.ok) {
        toast.success(currentLoop ? "Loop disabled" : "Loop enabled");
        fetchVideos();
      } else {
        toast.error("Failed to update video");
      }
    } catch {
      toast.error("Error updating video");
    } finally {
      setLoading(false);
    }
  };

  const handleModeChange = async (newMode: "loop" | "select") => {
    setMode(newMode);
    localStorage.setItem("playbackMode", newMode);

    // Broadcast mode change to display pages
    if (channelRef.current) {
      try {
        channelRef.current.postMessage({
          type: "MODE_CHANGE",
          mode: newMode,
        });
      } catch {
        console.warn("Failed to broadcast mode change");
      }
    }

    toast.success(
      `Switched to ${newMode === "loop" ? "Loop" : "Select"} mode`
    );
  };

  const selectedVideo = videos.find((v) => v.isSelected);
  const loopVideos = videos.filter((v) => v.isLoop);

  return (
    <div className="w-full min-h-screen bg-background">
      <Toaster position="top-center" />

      <div className="mx-auto w-full max-w-7xl px-3 sm:px-4 lg:px-6 py-4 sm:py-6 space-y-6">
        {/* Header with Add Button */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground">
              Video Advertisements
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-2">
              Manage and control videos for {settings?.title || "Queue System"} displays • Last Updated:{" "}
              <span className="font-medium">{lastUpdated}</span>
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={fetchVideos}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-secondary text-foreground rounded-lg hover:bg-secondary/80 transition-colors font-medium text-sm sm:text-base disabled:opacity-50"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            <button
              onClick={() => router.push("/video-advertisement/new")}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm text-sm sm:text-base"
            >
              <Plus className="w-4 h-4" />
              Add Video
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        {videos.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-card border border-border rounded-lg p-3 sm:p-4">
              <p className="text-xs text-muted-foreground mb-1">
                Total Videos
              </p>
              <p className="text-xl sm:text-2xl font-bold text-foreground">
                {videos.length}
              </p>
            </div>
            <div className="bg-card border border-border rounded-lg p-3 sm:p-4">
              <p className="text-xs text-muted-foreground mb-1">
                Currently Playing
              </p>
              <p className="text-sm sm:text-base font-semibold text-foreground truncate">
                {mode === "select" 
                  ? (selectedVideo?.title || "None")
                  : loopVideos.length > 0 
                    ? `${loopVideos.length} videos` 
                    : "None"}
              </p>
            </div>
            {mode === "loop" && (
              <div className="bg-card border border-border rounded-lg p-3 sm:p-4">
                <p className="text-xs text-muted-foreground mb-1">
                  In Loop Playlist
                </p>
                <p className="text-xl sm:text-2xl font-bold text-foreground">
                  {loopVideos.length}
                </p>
              </div>
            )}
            <div className="bg-card border border-border rounded-lg p-3 sm:p-4">
              <p className="text-xs text-muted-foreground mb-1">
                Volume Level
              </p>
              <p className="text-xl sm:text-2xl font-bold text-foreground">
                {videoVolume}%
              </p>
            </div>
          </div>
        )}

        {/* Volume Control */}
        <div className="bg-card border border-border rounded-lg shadow-sm">
          <div className="p-4 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-foreground mb-4 pb-3 border-b border-border flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-primary" />
              Volume Control
            </h2>

            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    {videoVolume === 0 ? (
                      <VolumeX className="w-5 h-5 text-destructive" />
                    ) : (
                      <Volume2 className="w-5 h-5 text-primary" />
                    )}
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={videoVolume}
                      onChange={(e) =>
                        handleVolumeChange(parseInt(e.target.value))
                      }
                      disabled={loading}
                      className="flex-1 h-2.5 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                    <span className="text-sm sm:text-base font-bold text-foreground min-w-12 text-right">
                      {videoVolume}%
                    </span>
                  </div>
                </div>

                <button
                  onClick={() =>
                    handleVolumeChange(videoVolume === 0 ? 70 : 0)
                  }
                  disabled={loading}
                  className={`px-4 py-2.5 rounded-lg font-medium transition-all shadow-sm text-sm sm:text-base ${
                    videoVolume === 0
                      ? "bg-secondary text-foreground hover:bg-secondary/80"
                      : "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  }`}
                >
                  {videoVolume === 0 ? "Unmute" : "Mute"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Playback Mode */}
        <div className="bg-card border border-border rounded-lg shadow-sm">
          <div className="p-4 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-foreground mb-4 pb-3 border-b border-border flex items-center gap-2">
              <ToggleRight className="w-5 h-5 text-primary" />
              Playback Mode
            </h2>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => handleModeChange("select")}
                disabled={loading}
                className={`flex-1 p-3 sm:p-4 rounded-lg border-2 text-left transition-all ${
                  mode === "select"
                    ? "border-primary bg-primary/5 shadow-md"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <div className="flex items-center gap-2 sm:gap-3 mb-1 sm:mb-2">
                  <Radio
                    className={`w-4 h-4 sm:w-5 sm:h-5 ${
                      mode === "select" ? "text-primary" : "text-muted-foreground"
                    }`}
                  />
                  <span className="font-bold text-foreground text-sm sm:text-base">
                    Single Select
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground pl-6 sm:pl-8">
                  Play only the selected video continuously.
                </p>
              </button>

              <button
                onClick={() => handleModeChange("loop")}
                disabled={loading}
                className={`flex-1 p-3 sm:p-4 rounded-lg border-2 text-left transition-all ${
                  mode === "loop"
                    ? "border-primary bg-primary/5 shadow-md"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <div className="flex items-center gap-2 sm:gap-3 mb-1 sm:mb-2">
                  <RefreshCw
                    className={`w-4 h-4 sm:w-5 sm:h-5 ${
                      mode === "loop" ? "text-primary" : "text-muted-foreground"
                    }`}
                  />
                  <span className="font-bold text-foreground text-sm sm:text-base">
                    Loop Playlist
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground pl-6 sm:pl-8">
                  Cycle through all videos marked for loop.
                </p>
              </button>
            </div>
          </div>
        </div>

        {/* Video List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {videos.map((video) => (
            <div
              key={video.id}
              className={`group relative bg-card border rounded-xl overflow-hidden transition-all shadow-sm hover:shadow-md ${
                video.isSelected
                  ? "border-primary ring-1 ring-primary"
                  : "border-border"
              }`}
            >
              {/* Thumbnail Area */}
              <div className="aspect-video bg-black relative">
                <video
                  src={video.url}
                  className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                  muted
                  playsInline
                />
                
                {/* Status Badges */}
                <div className="absolute top-2 left-2 flex flex-col gap-1">
                  {video.isSelected && (
                    <span className="px-2 py-0.5 bg-primary text-primary-foreground text-[10px] font-bold uppercase rounded shadow-sm">
                      Now Playing
                    </span>
                  )}
                  {video.isLoop && (
                    <span className="px-2 py-0.5 bg-secondary text-secondary-foreground text-[10px] font-bold uppercase rounded shadow-sm flex items-center gap-1">
                      <RefreshCw className="w-3 h-3" />
                      Loop
                    </span>
                  )}
                </div>

                {/* Overlay Actions */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button
                    onClick={() => handleSelectVideo(video.id)}
                    className="p-2 bg-white text-black rounded-full hover:scale-110 transition-transform shadow-lg"
                    title="Play Now"
                  >
                    <Play className="w-5 h-5 fill-current" />
                  </button>
                  <button
                    onClick={() => handleToggleLoop(video.id, video.isLoop)}
                    className={`p-2 rounded-full hover:scale-110 transition-transform shadow-lg ${
                      video.isLoop
                        ? "bg-secondary text-foreground"
                        : "bg-white/20 text-white backdrop-blur-sm"
                    }`}
                    title={video.isLoop ? "Remove from Loop" : "Add to Loop"}
                  >
                    <RefreshCw className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleDelete(video.id)}
                    className="p-2 bg-destructive text-destructive-foreground rounded-full hover:scale-110 transition-transform shadow-lg"
                    title="Delete"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Info Area */}
              <div className="p-3 sm:p-4">
                <h3 className="font-bold text-foreground text-sm sm:text-base truncate">
                  {video.title}
                </h3>
                <p className="text-xs text-muted-foreground mt-1 truncate">
                  {video.filename}
                </p>
                
                <div className="flex items-center justify-between mt-3">
                  <span className="text-[10px] font-mono text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                    ID: {video.id}
                  </span>
                  {video.isSelected && (
                    <div className="flex items-center gap-1.5">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                      </span>
                      <span className="text-[10px] font-medium text-green-600 dark:text-green-400">
                        Active
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {videos.length === 0 && !loading && (
          <div className="text-center py-12 bg-card border border-border rounded-xl border-dashed">
            <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center mx-auto mb-3">
              <Volume2 className="w-6 h-6 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground">No videos found</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
              Get started by adding a video advertisement to your playlist.
            </p>
            <button
              onClick={() => router.push("/video-advertisement/new")}
              className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium"
            >
              Add Your First Video
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
