"use client";

interface DocumentItemProps {
  document: {
    document_id: string;
    filename: string;
    total_chunks?: number;
  };

  onDelete?: (documentId: string) => void;
}

export default function DocumentItem({
  document,
  onDelete,
}: DocumentItemProps) {
  return (
    <div
      className="
        flex
        items-center
        justify-between
        rounded-xl
        border
        border-gray-200
        bg-white
        px-4
        py-3
        shadow-sm
      ">
      {/* Left side */}

      <div className="flex min-w-0 items-center gap-3">
        {/* PDF icon */}

        <div
          className="
            flex
            h-10
            w-10
            shrink-0
            items-center
            justify-center
            rounded-lg
            bg-red-50
            text-lg
          ">
          📄
        </div>

        {/* Document information */}

        <div className="min-w-0">
          <p
            className="
              truncate
              text-sm
              font-medium
              text-gray-900
            "
            title={document.filename}>
            {document.filename}
          </p>

          {document.total_chunks !== undefined && (
            <p className="mt-1 text-xs text-gray-500">
              {document.total_chunks}{" "}
              {document.total_chunks === 1 ? "chunk" : "chunks"}
            </p>
          )}
        </div>
      </div>

      {/* Delete button */}

      <button
        type="button"
        onClick={() => onDelete?.(document.document_id)}
        className="
          ml-3
          flex
          h-8
          w-8
          shrink-0
          items-center
          justify-center
          rounded-lg
          text-gray-400
          transition
          hover:bg-red-50
          hover:text-red-600
        "
        title="Delete document"
        aria-label={`Delete ${document.filename}`}>
        🗑️
      </button>
    </div>
  );
}
