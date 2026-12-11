import { apiDelete, apiGet, apiPatch, apiPost, apiUpload } from "./client";
import type { DocumentDetail, Paginated, DocumentSummary, ShareRecord, ShareType } from "@/lib/documents/types";

const BASE = "/documents/api/client/v1/documents";

export type ListScope = "owned" | "shared_with_me";

// `limit=100` sidesteps pagination UI for this assignment's scope (default
// page size is 20) -- fine for a document list of this size; a real
// "load more" would read `next`/`count` off the response instead.
export const listDocuments = (scope: ListScope) =>
  apiGet<Paginated<DocumentSummary>>(`${BASE}?scope=${scope}&limit=100`);

export const createDocument = (fileName?: string) =>
  apiPost<DocumentDetail>(`${BASE}/create`, fileName ? { file_name: fileName } : undefined);

export const getDocument = (slug: string) => apiGet<DocumentDetail>(`${BASE}/${slug}`);

export const renameDocument = (slug: string, fileName: string) =>
  apiPatch<DocumentDetail>(`${BASE}/${slug}`, { file_name: fileName });

export const saveDocumentContent = (slug: string, content: string) =>
  apiPatch<DocumentDetail>(`${BASE}/${slug}`, { content });

export const deleteDocument = (slug: string) => apiDelete(`${BASE}/${slug}`);

export const uploadDocument = (file: File) => {
  const form = new FormData();
  form.append("file", file);
  return apiUpload<DocumentDetail>(`${BASE}/upload`, form);
};

export const listShares = (slug: string) => apiGet<ShareRecord[]>(`${BASE}/${slug}/share`);

export const addShare = (slug: string, email: string, type: ShareType) =>
  apiPost<ShareRecord>(`${BASE}/${slug}/share`, { email, type });

export const updateShare = (slug: string, shareSlug: string, type: ShareType) =>
  apiPatch<ShareRecord>(`${BASE}/${slug}/share/${shareSlug}`, { type });

export const removeShare = (slug: string, shareSlug: string) => apiDelete(`${BASE}/${slug}/share/${shareSlug}`);
