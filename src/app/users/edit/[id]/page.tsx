"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import TableWrapper from "@/components/ui/table-wrapper";

export default function EditVideoPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [video, setVideo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVideo = async () => {
      try {
        const res = await fetch(`/api/videos/${id}`);
        if (!res.ok) throw new Error("Failed to fetch video");

        const data = await res.json();
        setVideo(data.video);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchVideo();
  }, [id]);

  const handleUpdate = async () => {
    try {
      const res = await fetch(`/api/videos/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          title: video.title,
          loop: video.isLoop,
          selected: video.isSelected,
        }),
      });

      if (!res.ok) throw new Error("Update failed");

      alert("Video updated successfully");
      router.push("/video-advertisement/list");
    } catch (err) {
      alert("Failed to update video");
      console.error(err);
    }
  };

  if (loading) return <p className="p-6">Loading...</p>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Edit Video</h1>

      <TableWrapper
        headers={["ID", "Title", "Preview", "Loop", "Selected", "Actions"]}
        colSpan={6}
        emptyMessage="No video found"
      >
        {video && (
          <tr className="border-b border-gray-700">
            {/* ID */}
            <td className="px-6 py-4">{video.id}</td>

            {/* Title */}
            <td className="px-6 py-4">
              <input
                type="text"
                value={video.title || ""}
                onChange={(e) =>
                  setVideo({ ...video, title: e.target.value })
                }
                className="w-full p-2 rounded bg-gray-800 text-white border border-gray-600"
              />
            </td>

            {/* Video Preview */}
            <td className="px-6 py-4">
              <video
                src={video.url}
                width="200"
                controls
                className="rounded border border-gray-600"
              />
            </td>

            {/* Loop Checkbox */}
            <td className="px-6 py-4 text-center">
              <input
                type="checkbox"
                checked={!!video.isLoop}
                onChange={() =>
                  setVideo({ ...video, isLoop: !video.isLoop })
                }
              />
            </td>

            {/* Selected Radio */}
            <td className="px-6 py-4 text-center">
              <input
                type="radio"
                name="selectedVideo"
                checked={!!video.isSelected}
                onChange={() =>
                  setVideo({ ...video, isSelected: true })
                }
              />
            </td>

            {/* Actions */}
            <td className="px-6 py-4">
              <div className="flex justify-center gap-2">
                <button
                  onClick={handleUpdate}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Save
                </button>
                <button
                  onClick={() =>
                    router.push("/video-advertisement/list")
                  }
                  className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
                >
                  Cancel
                </button>
              </div>
            </td>
          </tr>
        )}
      </TableWrapper>
    </div>
  );
}
