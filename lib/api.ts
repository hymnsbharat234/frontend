// Next.js proxies /api requests to the backend. Keeping this relative lets
// login work from localhost and LAN/HTTPS development URLs alike.
export const API_URL = "";

// ============================================================
// Upload document
// ============================================================

export async function uploadDocument(file: File, token: string) {
  const formData = new FormData();

  formData.append("file", file);

  const response = await fetch(`${API_URL}/api/documents/upload`, {
    method: "POST",

    headers: {
      Authorization: `Bearer ${token}`,
    },

    body: formData,
  });

  if (!response.ok) {
    const error = await response.text();

    throw new Error(error || "Failed to upload document");
  }

  return response.json();
}
// ============================================================
// Get user documents
// ============================================================

export async function getDocuments(token: string) {
  const response = await fetch(`${API_URL}/api/documents`, {
    method: "GET",

    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.text();

    throw new Error(error || "Failed to load documents");
  }

  return response.json();
}
// ============================================================
// Search RAG
// ============================================================

export async function searchDocuments(query: string, token: string) {
  const response = await fetch(`${API_URL}/api/rag/search`, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",

      Authorization: `Bearer ${token}`,
    },

    body: JSON.stringify({
      query,
    }),
  });

  if (!response.ok) {
    const error = await response.text();

    throw new Error(error || "Failed to search documents");
  }

  return response.json();
}
