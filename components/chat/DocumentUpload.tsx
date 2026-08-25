"use client";

import { ChangeEvent, useState } from "react";

import { uploadDocument } from "@/lib/api";

interface UploadedDocument {
  document_id: string;
  filename: string;
  total_chunks?: number;
  created_at?: string;
}

interface DocumentUploadProps {
  token: string;

  onUploaded?: (document: UploadedDocument) => void;
}

export default function DocumentUpload({
  token,
  onUploaded,
}: DocumentUploadProps) {
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setError("");
    setSuccess("");

    // Only PDF for now
    if (file.type !== "application/pdf") {
      setError("Only PDF files are supported.");

      event.target.value = "";

      return;
    }

    try {
      setUploading(true);

      const result = await uploadDocument(file, token);

      setSuccess(`${file.name} uploaded successfully.`);

      onUploaded?.(result);
    } catch (error) {
      console.error("DOCUMENT UPLOAD ERROR:", error);

      setError(
        error instanceof Error ? error.message : "Failed to upload document.",
      );
    } finally {
      setUploading(false);

      event.target.value = "";
    }
  }

  return (
    <div className="w-full">
      <label
        className={`
          flex
          cursor-pointer
          flex-col
          items-center
          justify-center
          rounded-xl
          border
          border-dashed
          border-gray-300
          p-6
          transition
          hover:border-gray-500
          hover:bg-gray-50
          ${uploading ? "pointer-events-none opacity-60" : ""}
        `}>
        {/* Icon */}

        <div className="mb-3 text-3xl">📄</div>

        {/* Title */}

        <p className="text-sm font-medium text-gray-900">
          {uploading ? "Uploading document..." : "Upload a PDF"}
        </p>

        {/* Description */}

        <p className="mt-1 text-center text-xs text-gray-500">
          Upload a document to chat with it
        </p>

        {/* Input */}

        <input
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          disabled={uploading}
          onChange={handleUpload}
        />
      </label>

      {/* Success */}

      {success && (
        <div className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Error */}

      {error && (
        <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
