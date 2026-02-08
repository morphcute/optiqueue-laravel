"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Upload, X, Loader2, Image as ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  value?: string;
  onChange: (url: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export function ImageUpload({ 
  value, 
  onChange, 
  disabled, 
  placeholder = "Upload image",
  className 
}: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        throw new Error("Upload failed");
      }

      const data = await res.json();
      if (data.url) {
        onChange(data.url);
      }
    } catch (error) {
      console.error("Upload failed", error);
    } finally {
      setIsUploading(false);
      // Reset input so same file can be selected again if needed
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className={cn("space-y-4 w-full", className)}>
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        {value ? (
          <div className="relative aspect-video h-32 w-full max-w-[200px] overflow-hidden rounded-lg border bg-slate-100 dark:bg-slate-800 shrink-0">
            <img
              src={value}
              alt="Upload"
              className="h-full w-full object-cover"
            />
            <button
              onClick={() => onChange("")}
              className="absolute right-1 top-1 rounded-full bg-rose-500 p-1 text-white shadow-sm hover:bg-rose-600 transition-colors"
              type="button"
              disabled={disabled}
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <div className="flex h-32 w-full max-w-[200px] items-center justify-center rounded-lg border border-dashed bg-slate-50 dark:bg-slate-900/50 text-slate-400 shrink-0">
            <ImageIcon className="h-8 w-8 opacity-50" />
          </div>
        )}

        <div className="flex-1 space-y-2 w-full">
           <Input
            placeholder={placeholder}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled || isUploading}
            className="font-mono text-xs"
          />
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={disabled || isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto"
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Image
                </>
              )}
            </Button>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={handleUpload}
              disabled={disabled || isUploading}
            />
          </div>
          <p className="text-[10px] text-muted-foreground">
            Supports JPG, PNG, WEBP. Max 5MB.
          </p>
        </div>
      </div>
    </div>
  );
}
