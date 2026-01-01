"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import {
  Volume2,
  VolumeX,
  Radio,
  ToggleRight,
  Layout,
  Plus,
  Edit2,
  Trash2,
  Play,
  RefreshCw,
} from "lucide-react";

export default function VideoListPage() {
  const [videos, setVideos] = useState<any[]>([]);
  const [lastUpdated, setLastUpdated] = useState("");
  const [mode, setMode] = useState<"loop" | "select">("select");
  const [loading, setLoading] = useState(false);
  const [videoVolume, setVideoVolume] = useState(70);
  const [displayLayout, setDisplayLayout] = useState<"design1" | "design2">(
    "design1"
  );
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
    const savedLayout = localStorage.getItem("displayLayout");
    if (savedVolume) setVideoVolume(parseInt(savedVolume));
    if (savedLayout) setDisplayLayout(savedLayout as "design1" | "design2");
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

  const handleLayoutChange = (newLayout: "design1" | "design2") => {
    setDisplayLayout(newLayout);
    localStorage.setItem("displayLayout", newLayout);

    if (channelRef.current) {
      try {
        channelRef.current.postMessage({
          type: "LAYOUT_CHANGE",
          layout: newLayout,
        });
      } catch {
        console.warn("Failed to broadcast layout change");
      }
    }

    toast.success(
      `Switched to ${newLayout === "design1" ? "Red Theme" : "Purple Theme"}`
    );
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

  const handleModeChange = (newMode: "loop" | "select") => {
    setMode(newMode);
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
              Manage and control videos across all displays • Last Updated:{" "}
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
                {selectedVideo?.title || "None"}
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
                      ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      : "bg-primary text-primary-foreground hover:bg-primary/90"
                  } disabled:opacity-50`}
                >
                  {videoVolume === 0 ? "Unmute" : "Mute"}
                </button>
              </div>

              <p className="text-xs text-muted-foreground">
                Adjust video volume (0–100%). Changes sync instantly to all
                displays.
              </p>
            </div>
          </div>
        </div>

        {/* Display Layout Control */}
        <div className="bg-card border border-border rounded-lg shadow-sm">
          <div className="p-4 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-foreground mb-4 pb-3 border-b border-border flex items-center gap-2">
              <Layout className="w-5 h-5 text-primary" />
              Display Theme
            </h2>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: "design1", label: "🔴 Red Theme", desc: "Classic red design" },
                  { value: "design2", label: "🟣 Purple Theme", desc: "Modern purple design" },
                ].map((design) => (
                  <button
                    key={design.value}
                    onClick={() =>
                      handleLayoutChange(design.value as "design1" | "design2")
                    }
                    disabled={loading}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${
                      displayLayout === design.value
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/50"
                    } disabled:opacity-50`}
                  >
                    <p className="font-semibold text-sm sm:text-base text-foreground">
                      {design.label}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {design.desc}
                    </p>
                  </button>
                ))}
              </div>

              <p className="text-xs text-muted-foreground">
                Theme changes apply instantly to all connected displays.
              </p>
            </div>
          </div>
        </div>

        {/* Display Mode */}
        <div className="bg-card border border-border rounded-lg shadow-sm">
          <div className="p-4 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-foreground mb-4 pb-3 border-b border-border flex items-center gap-2">
              {mode === "select" ? (
                <Radio className="w-5 h-5 text-primary" />
              ) : (
                <ToggleRight className="w-5 h-5 text-primary" />
              )}
              Playback Mode
            </h2>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    value: "select",
                    icon: <Radio className="w-4 h-4" />,
                    label: "Single Video",
                    desc: "Play one video",
                  },
                  {
                    value: "loop",
                    icon: <ToggleRight className="w-4 h-4" />,
                    label: "Loop Playlist",
                    desc: "Play multiple in sequence",
                  },
                ].map((m) => (
                  <button
                    key={m.value}
                    onClick={() =>
                      handleModeChange(m.value as "loop" | "select")
                    }
                    disabled={loading}
                    className={`p-3 rounded-lg border-2 transition-all text-left flex items-start gap-2 ${
                      mode === m.value
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/50"
                    } disabled:opacity-50`}
                  >
                    <span className="text-primary mt-1">{m.icon}</span>
                    <div>
                      <p className="font-semibold text-sm text-foreground">
                        {m.label}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {m.desc}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Video List */}
        <div className="bg-card border border-border rounded-lg shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-border">
            <h2 className="text-base sm:text-lg font-semibold text-foreground">
              Video Library
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-2">
              {videos.length === 0
                ? "No videos uploaded yet"
                : `${videos.length} video${videos.length !== 1 ? "s" : ""} available`}
            </p>
          </div>

          {videos.length === 0 ? (
            <div className="p-8 sm:p-12 text-center">
              <div className="flex justify-center mb-4">
                <Play className="w-12 h-12 text-muted-foreground/30" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No Videos Yet
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                Upload your first video to get started
              </p>
              <button
                onClick={() => router.push("/video-advertisement/new")}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
              >
                <Plus className="w-4 h-4" />
                Upload Video
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/30 border-b border-border sticky top-0">
                  <tr>
                    <th className="px-4 sm:px-6 py-3 text-left font-semibold text-foreground">
                      Title
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-left font-semibold text-foreground">
                      Preview
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-center font-semibold text-foreground">
                      {mode === "select" ? "Select" : "Loop"}
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-right font-semibold text-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {videos.map((v) => (
                    <tr
                      key={v.id}
                      className={`hover:bg-muted/50 transition-colors ${
                        v.isSelected ? "bg-primary/5" : ""
                      } ${mode === "loop" && v.isLoop ? "bg-blue-50 dark:bg-blue-950/20" : ""}`}
                    >
                      <td className="px-4 sm:px-6 py-4">
                        <div>
                          <p className="font-semibold text-foreground">
                            {v.title}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            ID: {v.id}
                          </p>
                        </div>
                      </td>

                      <td className="px-4 sm:px-6 py-4">
                        <video
                          src={v.url}
                          controls
                          className="w-32 sm:w-40 h-auto rounded-lg border border-border shadow-sm bg-black"
                        />
                      </td>

                      <td className="px-4 sm:px-6 py-4 text-center">
                        {mode === "select" ? (
                          <button
                            onClick={() => handleSelectVideo(v.id)}
                            disabled={loading}
                            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center cursor-pointer transition-all ${
                              v.isSelected
                                ? "border-primary bg-primary"
                                : "border-input hover:border-primary"
                            } disabled:opacity-50`}
                          >
                            {v.isSelected && (
                              <div className="w-2 h-2 bg-white rounded-full" />
                            )}
                          </button>
                        ) : (
                          <button
                            onClick={() => handleToggleLoop(v.id, v.isLoop)}
                            disabled={loading}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                              v.isLoop ? "bg-primary" : "bg-muted"
                            } disabled:opacity-50`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-background shadow transition-transform ${
                                v.isLoop ? "translate-x-6" : "translate-x-1"
                              }`}
                            />
                          </button>
                        )}
                      </td>

                      <td className="px-4 sm:px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() =>
                              router.push(`/video-advertisement/edit/${v.id}`)
                            }
                            disabled={loading}
                            className="inline-flex items-center gap-1.5 px-3 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium text-xs sm:text-sm disabled:opacity-50"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(v.id)}
                            disabled={loading}
                            className="inline-flex items-center gap-1.5 px-3 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 transition-colors font-medium text-xs sm:text-sm disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Help Section */}
        {videos.length > 0 && (
          <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/50 rounded-lg p-4 sm:p-6">
            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <span>💡</span>
              Tips
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-foreground/80">
              <li>
                • Use <strong>Select Mode</strong> to display a single video
              </li>
              <li>
                • Use <strong>Loop Mode</strong> to create a playlist that
                repeats
              </li>
              <li>
                • Adjust <strong>Volume</strong> to control video audio levels
              </li>
              <li>
                • Switch <strong>Themes</strong> to change display appearance
              </li>
              <li>
                • All changes <strong>sync instantly</strong> to all connected
                displays
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}