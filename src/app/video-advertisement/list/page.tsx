"use client";

import TableWrapper from "@/components/ui/table-wrapper";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function VideoListPage() {
  const [videos, setVideos] = useState<any[]>([]);
  const [lastUpdated, setLastUpdated] = useState("");
  const [mode, setMode] = useState<"loop" | "select">("loop");
  const router = useRouter();

  const fetchVideos = async () => {
    try {
      const res = await fetch("/api/videos");
      const data = await res.json();
      setVideos(data.videos || []);
      setLastUpdated(new Date().toLocaleString());
    } catch (err) {
      console.error("Failed to fetch videos:", err);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete?")) return;
    try {
      await fetch("/api/videos", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      fetchVideos();
    } catch (err) {
      console.error("Failed to delete video:", err);
    }
  };

  const handleControl = async (id: number, loop: boolean, selected: boolean) => {
    try {
      await fetch("/api/videos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, loop, selected }),
      });
      fetchVideos();
    } catch (err) {
      console.error("Failed to update video:", err);
    }
  };

  const handleModeChange = async (newMode: "loop" | "select") => {
    setMode(newMode);
    try {
      await fetch("/api/videos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reset: newMode === "loop" ? "select" : "loop" }),
      });
      fetchVideos();
    } catch (err) {
      console.error("Failed to switch mode:", err);
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Video Advertisements</h1>
        <p className="text-sm text-gray-400">Last Updated: {lastUpdated}</p>
      </div>

      {/* Mode Toggle */}
      <div className="mb-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <span className="text-gray-300">Mode:</span>
          <select
            className="px-2 py-1 rounded bg-gray-800 text-white border border-gray-600"
            value={mode}
            onChange={(e) => handleModeChange(e.target.value as "loop" | "select")}
          >
            <option value="loop">Loop Mode</option>
            <option value="select">Select Mode</option>
          </select>
        </label>
      </div>

      {/* Table */}
      <TableWrapper
        headers={
          mode === "loop"
            ? ["ID", "Title", "Video", "Loop", "Actions"]
            : ["ID", "Title", "Video", "Selected", "Actions"]
        }
        colSpan={5}
        emptyMessage="No videos uploaded"
      >
        {videos.map((v) => (
          <tr key={v.id} className="border-b border-gray-700">
            {/* ID */}
            <td className="px-6 py-4">{v.id}</td>

            {/* Title */}
            <td className="px-6 py-4">{v.title}</td>

            {/* Video Preview */}
            <td className="px-6 py-4">
              <video
                src={v.url}
                controls
                className="w-48 h-auto rounded border border-gray-600"
              />
            </td>

            {/* Loop Mode */}
            {mode === "loop" && (
              <td className="px-6 py-4 text-center">
                <input
                  type="checkbox"
                  checked={!!v.isLoop}
                  onChange={() => handleControl(v.id, !v.isLoop, v.isSelected)}
                />
              </td>
            )}

            {/* Select Mode */}
            {mode === "select" && (
              <td className="px-6 py-4 text-center">
                <input
                  type="radio"
                  name="selectedVideo"
                  checked={!!v.isSelected}
                  onChange={() => handleControl(v.id, v.isLoop, true)}
                />
              </td>
            )}

            {/* Actions */}
            <td className="px-6 py-4">
              <div className="flex justify-center gap-2">
                <button
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  onClick={() => router.push(`/video-advertisement/edit/${v.id}`)}
                >
                  Edit
                </button>
                <button
                  className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                  onClick={() => handleDelete(v.id)}
                >
                  Delete
                </button>
              </div>
            </td>
          </tr>
        ))}
      </TableWrapper>
    </div>
  );
}
