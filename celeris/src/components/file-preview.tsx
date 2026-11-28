"use client";

import { memo, useEffect, useMemo } from "react";
import { FileArchive, FileAudio2, FileCode2, FileSpreadsheet, FileText, FileVideo2, Image } from "lucide-react";
import { FaRegFilePdf } from "react-icons/fa6";

// Shared by the P2P transfer page and the cloud upload page: a thumbnail for
// images, video and PDFs, otherwise an icon for the file's type.

/** An icon for the file's type, from its name. Works for downloads too, where there is no File object. */
export function getFileTypeIcon(file: { name: string }, size = 40) {
  const ext = file.name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "jpg":
    case "jpeg":
    case "png":
    case "gif":
    case "webp":
      return <Image size={size} className="text-orange-400" />;
    case "pdf":
      return <FaRegFilePdf size={size} className="text-orange-400" />;
    case "doc":
    case "docx":
    case "txt":
    case "rtf":
      return <FileText size={size} className="text-orange-400" />;
    case "xls":
    case "xlsx":
    case "csv":
      return <FileSpreadsheet size={size} className="text-orange-400" />;
    case "py":
    case "js":
    case "ts":
    case "tsx":
    case "html":
    case "css":
    case "json":
      return <FileCode2 size={size} className="text-orange-400" />;
    case "mp4":
    case "mov":
    case "avi":
    case "mkv":
    case "webm":
      return <FileVideo2 size={size} className="text-orange-400" />;
    case "zip":
    case "rar":
    case "7z":
    case "tar":
    case "gz":
      return <FileArchive size={size} className="text-orange-400" />;
    case "mp3":
    case "wav":
    case "flac":
    case "ogg":
    case "m4a":
      return <FileAudio2 size={size} className="text-orange-400" />;
    default:
      return <FileText size={size} className="text-orange-400" />;
  }
}

export const FilePreview = memo(({ file }: { file: File }) => {
  const previewUrl = useMemo(() => {
    if (file.type.startsWith("image/") || 
        file.type.startsWith("video/") || 
        file.type === "application/pdf") {
      return URL.createObjectURL(file);
    }
    return null;
  }, [file]);

  // Cleanup blob URL when component unmounts or file changes
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (file.type.startsWith("image/") && previewUrl) {
    return (
      <img
        src={previewUrl}
        alt={file.name}
        className="w-full h-full object-cover rounded"
      />
    );
  }

  if (file.type.startsWith("video/") && previewUrl) {
    return (
      <video
        src={previewUrl}
        className="w-full h-full object-cover rounded"
        muted
      />
    );
  }

  if (file.type === "application/pdf" && previewUrl) {
    return (
      <embed
        src={previewUrl}
        type="application/pdf"
        className="w-full h-full rounded"
      />
    );
  }

  return <div className="mt-2">{getFileTypeIcon(file)}</div>;
});

FilePreview.displayName = 'FilePreview';
