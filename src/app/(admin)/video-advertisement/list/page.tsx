// Add this to your VideoListPage (code 2) to also control layout

"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Volume2, VolumeX, Radio, ToggleRight, Layout } from "lucide-react";

export default function VideoListPage() {
  const [videos, setVideos] = useState<any[]>([]);
  const [lastUpdated, setLastUpdated] = useState("");
  const [mode, setMode] = useState<"loop" | "select">("select");
  const [loading, setLoading] = useState(false);
  const [videoVolume, setVideoVolume] = useState(70);
  const [displayLayout, setDisplayLayout] = useState<"design1" | "design2">("design1");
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

    toast.success(`Switched to ${newLayout === "design1" ? "Red Theme" : "Purple Theme"}`);
  };

  const fetchVideos = async () => {
    try {
      const res = await fetch("/api/videos");
      const data = await res.json();
      setVideos(data.videos || []);
      setLastUpdated(new Date().toLocaleString());
    } catch {
      toast.error("Failed to fetch videos");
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

  return (
    <div className="w-full">
      <Toaster position="top-center" />

      <div className="mx-auto w-full max-w-7xl px-3 sm:px-4 lg:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="mb-2 sm:mb-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Video Advertisements
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Manage and control video advertisements • Last Updated:{" "}
            {lastUpdated}
          </p>
        </div>

        {/* Volume Control */}
        <div className="bg-card border border-border rounded-lg shadow-md">
          <div className="p-4 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4 pb-2 border-b border-border flex items-center gap-2">
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
              Volume Control
            </h2>

            <div className="space-y-3 sm:space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Video Volume
                  </label>
                  <div className="flex items-center gap-3">
                    {videoVolume === 0 ? (
                      <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
                    ) : (
                      <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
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
                      className="flex-1 h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                    <span className="text-xs sm:text-sm font-semibold text-foreground w-10 sm:w-12 text-right">
                      {videoVolume}%
                    </span>
                  </div>
                </div>

                <button
                  onClick={() =>
                    handleVolumeChange(videoVolume === 0 ? 70 : 0)
                  }
                  disabled={loading}
                  className={`mt-1 sm:mt-0 px-4 py-2.5 rounded-lg font-medium transition-all shadow-sm text-sm sm:text-base ${
                    videoVolume === 0
                      ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      : "bg-primary text-primary-foreground hover:bg-primary/90"
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {videoVolume === 0 ? "Unmute" : "Mute"}
                </button>
              </div>

              <p className="text-[11px] sm:text-xs text-muted-foreground">
                Adjust the slider to control the video volume on the queue
                display screen. Changes apply instantly across all connected
                displays.
              </p>
            </div>
          </div>
        </div>

        {/* Display Layout Control - NEW */}
        <div className="bg-card border border-border rounded-lg shadow-md">
          <div className="p-4 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4 pb-2 border-b border-border flex items-center gap-2">
              <Layout className="w-4 h-4 sm:w-5 sm:h-5" />
              Display Layout
            </h2>

            <div className="space-y-3 sm:space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                <label className="text-sm font-medium text-foreground">
                  Theme Selection:
                </label>
                <select
                  className="w-full sm:w-auto px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base cursor-pointer font-medium"
                  value={displayLayout}
                  onChange={(e) =>
                    handleLayoutChange(e.target.value as "design1" | "design2")
                  }
                  disabled={loading}
                >
                  <option value="design1">Design 1 (Red Theme)</option>
                  <option value="design2">Design 2 (Purple Theme)</option>
                </select>
              </div>

              <p className="text-[11px] sm:text-xs text-muted-foreground">
                Choose the display theme for the queue screen. Changes apply instantly to all connected displays.
              </p>
            </div>
          </div>
        </div>

        {/* Display Mode */}
        <div className="bg-card border border-border rounded-lg shadow-md">
          <div className="p-4 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4 pb-2 border-b border-border flex items-center gap-2">
              {mode === "select" ? (
                <Radio className="w-4 h-4 sm:w-5 sm:h-5" />
              ) : (
                <ToggleRight className="w-4 h-4 sm:w-5 sm:h-5" />
              )}
              Display Mode
            </h2>

            <div className="space-y-3 sm:space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                <label className="text-sm font-medium text-foreground">
                  Mode Selection:
                </label>
                <select
                  className="w-full sm:w-auto px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base cursor-pointer font-medium"
                  value={mode}
                  onChange={(e) =>
                    handleModeChange(e.target.value as "loop" | "select")
                  }
                  disabled={loading}
                >
                  <option value="select">
                    Select Mode (Single Video)
                  </option>
                  <option value="loop">
                    Loop Mode (Multiple Videos)
                  </option>
                </select>
              </div>

              <p className="text-[11px] sm:text-xs text-muted-foreground">
                {mode === "select"
                  ? "Select one video to display on the queue screen."
                  : "Enable loop for videos that should play in sequence continuously."}
              </p>
            </div>
          </div>
        </div>

        {/* Video List */}
        <div className="bg-card border border-border rounded-lg shadow-md overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-border">
            <h2 className="text-base sm:text-lg font-semibold text-foreground">
              Video List
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              {videos.length} {videos.length === 1 ? "video" : "videos"}{" "}
              available
              {mode === "loop" &&
                ` • ${
                  videos.filter((v) => v.isLoop).length
                } enabled for loop`}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/30 border-b border-border">
                <tr>
                  {(mode === "loop"
                    ? [
                        "ID",
                        "Title",
                        "Video Preview",
                        "Loop Status",
                        "Actions",
                      ]
                    : [
                        "ID",
                        "Title",
                        "Video Preview",
                        "Selected",
                        "Actions",
                      ]
                  ).map((header) => (
                    <th
                      key={header}
                      className="px-4 sm:px-6 py-2.5 sm:py-3 text-left text-xs sm:text-sm font-semibold text-foreground"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {videos.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 sm:px-6 py-10 sm:py-12 text-center text-muted-foreground"
                    >
                      <div className="flex flex-col items-center gap-2">
                        <p className="text-sm sm:text-lg font-medium">
                          No videos uploaded yet
                        </p>
                        <p className="text-xs sm:text-sm">
                          Upload your first video to get started
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  videos.map((v) => (
                    <tr
                      key={v.id}
                      className={`hover:bg-muted/50 transition-colors ${
                        v.isSelected ? "bg-muted/30" : ""
                      } ${
                        v.isLoop && mode === "loop" ? "bg-blue-50" : ""
                      }`}
                    >
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <span className="text-xs sm:text-sm font-medium text-foreground">
                          {v.id}
                        </span>
                      </td>

                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <span className="text-xs sm:text-sm font-semibold text-foreground">
                          {v.title}
                        </span>
                      </td>

                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <video
                          src={v.url}
                          controls
                          className="w-40 sm:w-48 h-auto rounded-lg border border-border shadow-sm bg-black"
                        />
                      </td>

                      {mode === "select" && (
                        <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                          <button
                            onClick={() => handleSelectVideo(v.id)}
                            disabled={loading}
                            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center cursor-pointer transition-all ${
                              v.isSelected
                                ? "border-primary bg-primary"
                                : "border-input hover:border-primary"
                            } disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            {v.isSelected && (
                              <div className="w-2.5 h-2.5 bg-primary-foreground rounded-full" />
                            )}
                          </button>
                        </td>
                      )}

                      {mode === "loop" && (
                        <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                          <button
                            onClick={() =>
                              handleToggleLoop(v.id, v.isLoop)
                            }
                            disabled={loading}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                              v.isLoop ? "bg-primary" : "bg-muted"
                            } disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-background shadow-sm transition-transform ${
                                v.isLoop
                                  ? "translate-x-6"
                                  : "translate-x-1"
                              }`}
                            />
                          </button>
                        </td>
                      )}

                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <button
                            className="px-3 sm:px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            onClick={() =>
                              router.push(
                                `/video-advertisement/edit/${v.id}`
                              )
                            }
                            disabled={loading}
                          >
                            Edit
                          </button>
                          <button
                            className="px-3 sm:px-4 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 transition-colors font-medium shadow-sm text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            onClick={() => handleDelete(v.id)}
                            disabled={loading}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* How it works */}
        <div className="bg-card border border-border rounded-lg shadow-md">
          <div className="p-4 sm:p-6">
            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2 text-sm sm:text-base">
              <span className="text-lg">ℹ️</span>
              How it works
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold mt-0.5">✓</span>
                <span>
                  <span className="font-semibold text-foreground">
                    Volume Control:
                  </span>{" "}
                  Use the slider to adjust video volume from 0–100%. Changes
                  are saved automatically and sync instantly to all displays.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold mt-0.5">✓</span>
                <span>
                  <span className="font-semibold text-foreground">
                    Display Layout:
                  </span>{" "}
                  Switch between Red Theme (Design 1) and Purple Theme (Design 2). Changes apply immediately to all queue displays.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold mt-0.5">✓</span>
                <span>
                  <span className="font-semibold text-foreground">
                    Mute Button:
                  </span>{" "}
                  Quickly toggle between mute and your last volume setting.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold mt-0.5">✓</span>
                <span>
                  <span className="font-semibold text-foreground">
                    Select Mode:
                  </span>{" "}
                  Click the radio button to choose one video to display on the
                  queue screen.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold mt-0.5">✓</span>
                <span>
                  <span className="font-semibold text-foreground">
                    Loop Mode:
                  </span>{" "}
                  Toggle the switch for videos you want to play. All enabled
                  videos will play in sequence and loop continuously.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold mt-0.5">✓</span>
                <span>
                  <span className="font-semibold text-foreground">
                    Instant Sync:
                  </span>{" "}
                  All changes are applied in real time across all connected
                  queue displays.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}