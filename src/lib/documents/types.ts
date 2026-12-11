/** Mirrors backend/documents/api_v1_client/serializer.py's response shapes exactly. */

export type FileType = "NATIVE" | "TXT" | "MD" | "DOCX";
export type DocStatus = "DRAFT" | "SAVED";
export type AccessType = "PRIVATE" | "PUBLIC";
export type ShareType = "VIEW" | "EDIT";
export type AccessLevel = "owner" | "edit" | "view";

export type UserBrief = { id: number; email: string; username: string };

export type DocumentSummary = {
  slug: string;
  file_name: string;
  file_type: FileType;
  status: DocStatus;
  access_type: AccessType;
  owner: UserBrief;
  my_access: AccessLevel;
  date_created: string;
  date_updated: string;
};

export type DocumentDetail = DocumentSummary & {
  content: string;
  file: string | null;
};

export type ShareRecord = {
  slug: string;
  user: UserBrief;
  type: ShareType;
  date_created: string;
};

export type Paginated<T> = { count: number; next: string | null; previous: string | null; results: T[] };
