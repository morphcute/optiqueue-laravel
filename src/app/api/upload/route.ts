import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import cloudinary from "@/lib/cloudinary";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Create a Data URI for Cloudinary
    // If file.type is empty, default to application/octet-stream to avoid errors
    const mimeType = file.type || "application/octet-stream";
    const base64Data = buffer.toString("base64");
    const fileUri = `data:${mimeType};base64,${base64Data}`;

    // Upload to Cloudinary
    // resource_type: "auto" lets Cloudinary decide if it's image, video (audio), or raw
    const uploadResult = await cloudinary.uploader.upload(fileUri, {
      folder: "chat-uploads",
      resource_type: "auto",
      // optional: maintain original filename in metadata if needed, 
      // but Cloudinary generates its own public_id by default unless specified.
      // We can use a custom public_id if we want to preserve the name logic.
      public_id: `${Date.now()}-${uuidv4()}`, 
    });

    return NextResponse.json({ 
      url: uploadResult.secure_url, 
      name: file.name, 
      type: file.type.startsWith("image/") ? "image" : file.type.startsWith("audio/") ? "voice" : "file" 
    });
  } catch (error: any) {
    console.error("Error uploading file:", error);
    return NextResponse.json({ error: "Upload failed", details: error.message }, { status: 500 });
  }
}
