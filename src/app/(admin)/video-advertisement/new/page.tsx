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
  const [uploadStage, setUploadStage] = useState("");
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error("Please enter a video title");
      return;
    }

    if (!file) {
      toast.error("Please select a video file");
      return;
    }

    // Validate file type
    const validTypes = ["video/mp4", "video/webm", "video/quicktime", "video/mpeg"];
    if (!validTypes.includes(file.type)) {
      toast.error("Invalid format. Allowed: MP4, WebM, MOV, MPEG");
      return;
    }

    // Cloudinary free tier supports up to 100MB videos
    const MAX_SIZE = 100 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      toast.error(`File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Max 100MB.`);
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      // Step 1: Get upload signature
      setUploadStage("Getting upload signature...");
      setProgress(10);
      
      const signatureResponse = await fetch('/api/videos/upload-signature', {
        method: 'POST',
      });
      
      if (!signatureResponse.ok) {
        throw new Error('Failed to get upload signature');
      }
      
      const { signature, timestamp, cloudName, apiKey, folder } = await signatureResponse.json();

      // Step 2: Upload directly to Cloudinary with progress tracking
      setUploadStage("Uploading to Cloudinary...");
      setProgress(20);

      const formData = new FormData();
      formData.append('file', file);
      formData.append('signature', signature);
      formData.append('timestamp', timestamp.toString());
      formData.append('api_key', apiKey);
      formData.append('folder', folder);

      // Use XMLHttpRequest for upload progress tracking
      const uploadResult = await new Promise<any>((resolve, reject) => {
        const xhr = new XMLHttpRequest();

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            // Progress from 20% to 80% during upload
            const uploadPercent = Math.round((event.loaded / event.total) * 60) + 20;
            setProgress(uploadPercent);
          }
        };

        xhr.onload = () => {
          if (xhr.status === 200) {
            try {
              const response = JSON.parse(xhr.responseText);
              resolve(response);
            } catch (err) {
              reject(new Error('Invalid response from Cloudinary'));
            }
          } else {
            try {
              const errorData = JSON.parse(xhr.responseText);
              reject(new Error(errorData.error?.message || 'Upload failed'));
            } catch {
              reject(new Error('Upload failed'));
            }
          }
        };

        xhr.onerror = () => reject(new Error('Network error during upload'));
        xhr.ontimeout = () => reject(new Error('Upload timed out'));

        xhr.timeout = 600000; // 10 minutes timeout
        xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`);
        xhr.send(formData);
      });

      setProgress(80);

      // Step 3: Save metadata to database
      setUploadStage("Saving video details...");
      const saveResponse = await fetch('/api/videos/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          url: uploadResult.secure_url,
          loop,
        }),
      });

      if (!saveResponse.ok) {
        throw new Error('Failed to save video metadata');
      }

      setProgress(100);
      setUploadStage("Complete!");
      
      toast.success("✅ Video uploaded successfully");
      setTimeout(() => router.push("/video-advertisement/list"), 1500);

    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
      setProgress(0);
      setUploadStage("");
    }
  };

  return (
    <div className="w-full min-h-screen bg-background">
      <Toaster position="top-center" />

      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground">
            Add Video
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-2">
            Upload a new video advertisement for your queue system
          </p>
        </div>

        {/* Form Card */}
        <form onSubmit={handleSubmit}>
          <div className="bg-card border border-border rounded-lg shadow-sm sm:shadow-md overflow-hidden">
            {/* Video Information Section */}
            <div className="p-4 sm:p-6 lg:p-8 space-y-6">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-foreground mb-4 pb-3 border-b border-border">
                  Video Information
                </h2>

                <div className="space-y-5">
                  {/* Video Title */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Video Title{" "}
                      <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent text-sm sm:text-base transition-colors"
                      placeholder="e.g., Welcome Video"
                      required
                      disabled={uploading}
                      maxLength={100}
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      Give your video a descriptive name (max 100 characters)
                    </p>
                  </div>

                  {/* Video File */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Video File{" "}
                      <span className="text-destructive">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime,video/mpeg,.mp4,.webm,.mov,.mpeg"
                        onChange={(e) =>
                          setFile(e.target.files?.[0] || null)
                        }
                        className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 file:cursor-pointer file:font-medium file:text-xs sm:file:text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring text-xs sm:text-sm transition-colors"
                        required
                        disabled={uploading}
                      />
                    </div>
                    {file ? (
                      <div className="mt-3 p-3 rounded-lg bg-secondary/50 border border-secondary">
                        <p className="text-xs sm:text-sm font-medium text-foreground mb-1">
                          ✓ {file.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Size: {(file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                        {file.size > 100 * 1024 * 1024 && (
                          <p className="text-xs text-destructive mt-1">
                            ⚠️ File exceeds 100MB limit
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground mt-2">
                        Supported: MP4, WebM, MOV, MPEG (Max 100MB)
                      </p>
                    )}
                  </div>

                  {/* Loop Checkbox */}
                  <div className="pt-2">
                    <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg border border-border hover:bg-secondary/50 transition-colors">
                      <input
                        type="checkbox"
                        id="loop"
                        checked={loop}
                        onChange={() => setLoop(!loop)}
                        className="w-4 h-4 rounded border-input cursor-pointer accent-primary"
                        disabled={uploading}
                      />
                      <span className="text-sm font-medium text-foreground">
                        Loop video continuously
                      </span>
                    </label>
                    <p className="text-xs text-muted-foreground mt-2 ml-0.5">
                      When enabled, the video will restart automatically after it ends
                    </p>
                  </div>

                  {/* Progress Bar */}
                  {uploading && (
                    <div className="space-y-3 pt-4 border-t border-border">
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-foreground">
                            {uploadStage || "Processing..."}
                          </span>
                          <span className="text-sm font-semibold text-primary">
                            {progress}%
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-secondary rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-primary to-primary/80 transition-all duration-300 ease-out"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground text-center">
                        {progress < 100 
                          ? "Please don't close this page during upload" 
                          : "Almost done! Finalizing your video..."
                        }
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-5 bg-muted/30 border-t border-border flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 sm:justify-end">
              <button
                type="button"
                onClick={() =>
                  router.push("/video-advertisement/list")
                }
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 active:scale-95 transition-all font-medium border border-border text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={uploading}
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading || !title.trim() || !file || (file && file.size > 100 * 1024 * 1024)}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 active:scale-95 transition-all font-medium shadow-sm text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Upload className="w-4 h-4" />
                {uploading ? `Uploading (${progress}%)` : "Upload Video"}
              </button>
            </div>
          </div>
        </form>

        {/* Info Box */}
        <div className="mt-6 sm:mt-8 p-4 rounded-lg border border-blue-200/50 bg-blue-50/50 dark:border-blue-900/50 dark:bg-blue-950/20">
          <p className="text-xs sm:text-sm text-foreground">
            <span className="font-semibold">☁️ Direct Upload:</span> Your videos upload directly to Cloudinary for optimal performance. Large files (up to 100MB) are fully supported with no server limitations.
          </p>
        </div>
      </div>
    </div>
  );
}