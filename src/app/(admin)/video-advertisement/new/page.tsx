"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Upload, X } from "lucide-react";

export default function AddVideoPage() {
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loop, setLoop] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title || !file) {
      toast.error("Please provide title and video file");
      return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("file", file);
    formData.append("loop", String(loop));

    setUploading(true);
    setProgress(0);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/videos/upload", true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        setProgress(percent);
      }
    };

    xhr.onload = () => {
      setUploading(false);
      if (xhr.status === 200) {
        toast.success("✅ Video uploaded successfully");
        setTimeout(() => router.push("/video-advertisement/list"), 1500);
      } else {
        toast.error("Upload failed: " + xhr.responseText);
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      toast.error("An error occurred while uploading the video.");
    };

    xhr.send(formData);
  };

  return (
    <div className="w-full">
      <Toaster position="top-center" />

      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 lg:px-0">
        {/* Header */}
        <div className="mb-4 sm:mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Add Video
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Upload a new video advertisement for your queue system
          </p>
        </div>

        {/* Form Card */}
        <form onSubmit={handleSubmit}>
          <div className="bg-card border border-border rounded-lg shadow-md">
            {/* Video Information Section */}
            <div className="p-4 sm:p-6 space-y-5">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4 pb-2 border-b border-border">
                  Video Information
                </h2>

                <div className="space-y-4">
                  {/* Video Title */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Video Title <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                      placeholder="Enter video title"
                      required
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      A unique name for this video
                    </p>
                  </div>

                  {/* Video File */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Video File <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) =>
                        setFile(e.target.files?.[0] || null)
                      }
                      className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 file:cursor-pointer cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                      required
                    />
                    {file && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Selected: {file.name} (
                        {(file.size / 1024 / 1024).toFixed(2)} MB)
                      </p>
                    )}
                  </div>

                  {/* Loop Checkbox */}
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="loop"
                      checked={loop}
                      onChange={() => setLoop(!loop)}
                      className="w-4 h-4 rounded border-input cursor-pointer accent-primary"
                    />
                    <label
                      htmlFor="loop"
                      className="text-sm font-medium cursor-pointer"
                    >
                      Loop video continuously
                    </label>
                  </div>

                  {/* Progress Bar */}
                  {uploading && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs sm:text-sm">
                        <span className="font-medium">Uploading...</span>
                        <span className="text-muted-foreground">
                          {progress}%
                        </span>
                      </div>
                      <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all duration-300 ease-out"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="px-4 sm:px-6 py-3 sm:py-4 bg-muted/30 border-t border-border rounded-b-lg flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() =>
                  router.push("/video-advertisement/list")
                }
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={uploading}
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Upload className="w-4 h-4" />
                {uploading ? "Uploading..." : "Add Video"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
