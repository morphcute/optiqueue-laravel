"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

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
      alert("Please provide title and video file");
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

    // 🔄 Track upload progress
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        setProgress(percent);
      }
    };

    xhr.onload = () => {
      setUploading(false);
      if (xhr.status === 200) {
        alert("Video uploaded successfully");
        router.push("/video-advertisement/list");
      } else {
        alert("Upload failed: " + xhr.responseText);
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      alert("An error occurred while uploading the video.");
    };

    xhr.send(formData);
  };

  return (
    <div className="p-6 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold mb-4">Upload Video</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Title */}
        <input
          type="text"
          placeholder="Video Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full p-2 rounded bg-gray-800 text-white border border-gray-600"
        />

        {/* File */}
        <input
          type="file"
          accept="video/*"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="w-full p-2 rounded bg-gray-800 text-white border border-gray-600"
        />

        {/* Loop */}
        <label className="flex items-center gap-2 text-white">
          <input
            type="checkbox"
            checked={loop}
            onChange={() => setLoop(!loop)}
          />
          Loop video
        </label>

        {/* Progress Bar */}
        {uploading && (
          <div className="w-full bg-gray-700 rounded">
            <div
              className="bg-blue-600 text-xs leading-none py-1 text-center text-white rounded"
              style={{ width: `${progress}%` }}
            >
              {progress}%
            </div>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={uploading}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {uploading ? "Uploading..." : "Upload"}
        </button>
      </form>
    </div>
  );
}
