"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Save, X } from "lucide-react";

export default function EditVideoPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [video, setVideo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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
      <div className="w-full">
        <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 lg:px-0">
          <div className="flex items-center justify-center h-64">
            <p className="text-sm text-muted-foreground">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="w-full">
        <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 lg:px-0">
          <div className="flex items-center justify-center h-64">
            <p className="text-sm text-muted-foreground">Video not found</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <Toaster position="top-center" />

      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 lg:px-0">
        {/* Header */}
        <div className="mb-4 sm:mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Edit Video
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Update video information • Video ID: {video.id}
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-card border border-border rounded-lg shadow-md">
          {/* Video Information Section */}
          <div className="p-4 sm:p-6 space-y-5">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4 pb-2 border-b border-border">
                Video Information
              </h2>

              <div className="space-y-4">
                {/* Video Preview */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Video Preview
                  </label>
                  <div className="flex justify-center bg-muted/30 rounded-lg p-3 sm:p-4 border border-border">
                    <div className="w-full max-w-2xl">
                      <div className="aspect-video">
                        <video
                          src={video.url}
                          controls
                          className="w-full h-full rounded-lg border border-border object-contain"
                        />
                      </div>
                    </div>
                  </div>
                </div>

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
                      setVideo({ ...video, title: e.target.value })
                    }
                    className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                    placeholder="Enter video title"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    A unique name for this video
                  </p>
                </div>

                {/* Loop Checkbox */}
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="loop"
                    checked={video.isLoop === 1}
                    onChange={(e) =>
                      setVideo({
                        ...video,
                        isLoop: e.target.checked ? 1 : 0,
                      })
                    }
                    className="w-4 h-4 rounded border-input cursor-pointer accent-primary"
                  />
                  <label
                    htmlFor="loop"
                    className="text-sm font-medium cursor-pointer"
                  >
                    Loop video continuously
                  </label>
                </div>

                {/* Selected Checkbox */}
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="selected"
                    checked={video.isSelected === 1}
                    onChange={(e) =>
                      setVideo({
                        ...video,
                        isSelected: e.target.checked ? 1 : 0,
                      })
                    }
                    className="w-4 h-4 rounded border-input cursor-pointer accent-primary"
                  />
                  <label
                    htmlFor="selected"
                    className="text-sm font-medium cursor-pointer"
                  >
                    Set as selected video
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="px-4 sm:px-6 py-3 sm:py-4 bg-muted/30 border-t border-border rounded-b-lg flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => router.push("/video-advertisement/list")}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border text-sm sm:text-base disabled:opacity-50"
              disabled={saving}
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
            <button
              onClick={handleUpdate}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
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
