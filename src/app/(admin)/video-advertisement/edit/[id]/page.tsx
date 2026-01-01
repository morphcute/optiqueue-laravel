"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Save, X, ArrowLeft, Loader } from "lucide-react";

export default function EditVideoPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [video, setVideo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    const fetchVideo = async () => {
      try {
        const res = await fetch(`/api/videos/${id}`);
        if (!res.ok) throw new Error("Failed to fetch video");

        const data = await res.json();
        setVideo(data.video);
      } catch (err) {
        console.error(err);
        toast.error("Failed to load video");
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchVideo();
  }, [id]);

  const handleVideoChange = (updates: any) => {
    setVideo({ ...video, ...updates });
    setHasChanges(true);
  };

  const handleUpdate = async () => {
    if (!video.title.trim()) {
      toast.error("Please enter a video title");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/videos/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: video.title,
          loop: video.isLoop === 1,
          selected: video.isSelected === 1,
        }),
      });

      if (!res.ok) throw new Error("Update failed");

      toast.success("✅ Video updated successfully");
      setTimeout(() => router.push("/video-advertisement/list"), 1500);
    } catch (err) {
      toast.error("Failed to update video");
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Loading video...</p>
        </div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="w-full min-h-screen bg-background">
        <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 lg:px-6 py-8">
          <div className="bg-card border border-border rounded-lg p-8 text-center">
            <h2 className="text-lg font-semibold text-foreground mb-2">
              Video Not Found
            </h2>
            <p className="text-sm text-muted-foreground mb-6">
              The video you're looking for doesn't exist or has been deleted.
            </p>
            <button
              onClick={() => router.push("/video-advertisement/list")}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Videos
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-background">
      <Toaster position="top-center" />

      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">
        {/* Header with Back Button */}
        <div className="mb-6 sm:mb-8 flex items-start gap-3">
          <button
            onClick={() => router.push("/video-advertisement/list")}
            className="mt-1 p-2 hover:bg-muted rounded-lg transition-colors text-muted-foreground hover:text-foreground"
            title="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground">
              Edit Video
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-2">
              Update video settings and information
            </p>
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-card border border-border rounded-lg shadow-sm overflow-hidden">
          {/* Video Preview Section */}
          <div className="p-4 sm:p-6 lg:p-8 border-b border-border">
            <h2 className="text-base sm:text-lg font-semibold text-foreground mb-4">
              Video Preview
            </h2>
            <div className="bg-black rounded-lg overflow-hidden border border-border shadow-sm">
              <div className="aspect-video">
                <video
                  src={video.url}
                  controls
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-3">
              Video URL: <span className="font-mono break-all">{video.url}</span>
            </p>
          </div>

          {/* Video Information Section */}
          <div className="p-4 sm:p-6 lg:p-8 space-y-6">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-foreground mb-4 pb-3 border-b border-border">
                Video Information
              </h2>

              <div className="space-y-5">
                {/* Title */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Video Title{" "}
                    <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    value={video.title || ""}
                    onChange={(e) =>
                      handleVideoChange({ title: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent text-sm sm:text-base transition-colors"
                    placeholder="Enter video title"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    A descriptive name for this video
                  </p>
                </div>

                {/* Status Info */}
                <div className="grid grid-cols-2 gap-4 p-3 sm:p-4 bg-muted/30 rounded-lg border border-border">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">
                      Video ID
                    </p>
                    <p className="text-sm sm:text-base font-mono text-foreground mt-1">
                      {video.id}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">
                      Status
                    </p>
                    <p className="text-sm sm:text-base font-medium text-foreground mt-1">
                      {video.isSelected ? "Selected" : "Inactive"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Settings Section */}
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-foreground mb-4 pb-3 border-b border-border">
                Playback Settings
              </h2>

              <div className="space-y-4">
                {/* Loop Toggle */}
                <label className="flex items-center p-3 sm:p-4 rounded-lg border border-border hover:bg-muted/30 cursor-pointer transition-colors gap-3">
                  <input
                    type="checkbox"
                    id="loop"
                    checked={video.isLoop === 1}
                    onChange={(e) =>
                      handleVideoChange({
                        isLoop: e.target.checked ? 1 : 0,
                      })
                    }
                    className="w-4 h-4 rounded border-input cursor-pointer accent-primary"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">
                      Enable Loop Mode
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Video will automatically restart when it ends
                    </p>
                  </div>
                  {video.isLoop === 1 && (
                    <span className="inline-block px-2 py-1 bg-primary/10 text-primary text-xs font-semibold rounded">
                      Enabled
                    </span>
                  )}
                </label>

                {/* Selected Toggle */}
                <label className="flex items-center p-3 sm:p-4 rounded-lg border border-border hover:bg-muted/30 cursor-pointer transition-colors gap-3">
                  <input
                    type="checkbox"
                    id="selected"
                    checked={video.isSelected === 1}
                    onChange={(e) =>
                      handleVideoChange({
                        isSelected: e.target.checked ? 1 : 0,
                      })
                    }
                    className="w-4 h-4 rounded border-input cursor-pointer accent-primary"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">
                      Set as Primary Video
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      This video will be displayed on the queue screen
                    </p>
                  </div>
                  {video.isSelected === 1 && (
                    <span className="inline-block px-2 py-1 bg-primary/10 text-primary text-xs font-semibold rounded">
                      Selected
                    </span>
                  )}
                </label>
              </div>
            </div>

            {/* Info Box */}
            <div className="p-3 sm:p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/50 rounded-lg">
              <p className="text-xs sm:text-sm text-foreground">
                <span className="font-semibold">💡 Tip:</span> Use "Enable Loop Mode" for videos that should play on repeat, and "Set as Primary Video" for the main display video.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-5 bg-muted/30 border-t border-border flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 sm:justify-end">
            <button
              type="button"
              onClick={() => router.push("/video-advertisement/list")}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 active:scale-95 transition-all font-medium border border-border text-sm sm:text-base disabled:opacity-50"
              disabled={saving}
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
            <button
              onClick={handleUpdate}
              disabled={saving || !hasChanges}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 active:scale-95 transition-all font-medium shadow-sm text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}