"use client";

import { useEffect, useState } from "react";

import DocumentUpload from "./DocumentUpload";
import DocumentItem from "./DocumentItem";

import { getDocuments } from "@/lib/api";

interface Document {
  document_id: string;
  filename: string;
  total_chunks?: number;
  created_at?: string;
}

interface DocumentsPanelProps {
  token: string;
}

export default function DocumentsPanel({ token }: DocumentsPanelProps) {
  const [documents, setDocuments] = useState<Document[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  // ========================================================
  // Load documents
  // ========================================================

  useEffect(() => {
    let active = true;

    const loadDocuments = async () => {
      try {
        const result = await getDocuments(token);

        if (active) {
          setDocuments(result.documents || []);
          setError("");
        }
      } catch (error) {
        console.error("LOAD DOCUMENTS ERROR:", error);

        if (active) {
          setError(
            error instanceof Error
              ? error.message
              : "Failed to load documents.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadDocuments();

    return () => {
      active = false;
    };
  }, [token]);

  // ========================================================
  // Upload success
  // ========================================================

  function handleDocumentUploaded(document: Document) {
    setDocuments((previous) => [document, ...previous]);
  }

  // ========================================================
  // Delete
  // ========================================================

  function handleDelete(documentId: string) {
    // Delete API will be connected
    // in the next step.

    console.log("Delete document:", documentId);
  }

  return (
    <div className="w-full">
      {/* ================================================== */}
      {/* Header */}
      {/* ================================================== */}

      <div className="mb-4">
        <h2
          className="
            text-sm
            font-semibold
            text-gray-900
          ">
          Documents
        </h2>

        <p
          className="
            mt-1
            text-xs
            text-gray-500
          ">
          Chat with your uploaded documents
        </p>
      </div>

      {/* ================================================== */}
      {/* Upload */}
      {/* ================================================== */}

      <DocumentUpload token={token} onUploaded={handleDocumentUploaded} />

      {/* ================================================== */}
      {/* Error */}
      {/* ================================================== */}

      {error && (
        <div
          className="
            mt-3
            rounded-lg
            bg-red-50
            px-3
            py-2
            text-sm
            text-red-700
          ">
          {error}
        </div>
      )}

      {/* ================================================== */}
      {/* Loading */}
      {/* ================================================== */}

      {loading ? (
        <div
          className="
            mt-4
            rounded-xl
            border
            border-gray-200
            p-5
            text-center
          ">
          <div
            className="
              mx-auto
              mb-2
              h-5
              w-5
              animate-spin
              rounded-full
              border-2
              border-gray-300
              border-t-gray-800
            "
          />

          <p className="text-xs text-gray-500">Loading documents...</p>
        </div>
      ) : documents.length > 0 ? (
        /* ================================================== */
        /* Documents */
        /* ================================================== */

        <div className="mt-4 space-y-2">
          {documents.map((document) => (
            <DocumentItem
              key={document.document_id}
              document={document}
              onDelete={handleDelete}
            />
          ))}
        </div>
      ) : (
        /* ================================================== */
        /* Empty state */
        /* ================================================== */

        <div
          className="
            mt-4
            rounded-xl
            border
            border-gray-200
            bg-gray-50
            px-4
            py-6
            text-center
          ">
          <div className="mb-2 text-2xl">📚</div>

          <p
            className="
              text-sm
              font-medium
              text-gray-700
            ">
            No documents yet
          </p>

          <p
            className="
              mt-1
              text-xs
              text-gray-500
            ">
            Upload a PDF to start chatting with it.
          </p>
        </div>
      )}
    </div>
  );
}
