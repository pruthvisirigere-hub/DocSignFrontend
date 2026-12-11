# DocSpace — frontend

A Next.js (App Router) client for a Google-Docs-style document product: create and edit rich-text
documents, import files, and share them with other users. Fully wired to the real Django backend
in `../backend` — no mocked data.

## Setup & run

```bash
npm install
npm run dev     # http://localhost:3000
```

Requires the backend running (see `../backend/README.md`) and reachable at `NEXT_PUBLIC_API_URL`
(defaults to `http://localhost:8000`, matching the backend's own default CORS allowlist):

```bash
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Other commands:

```bash
npm run build   # production build (also type-checks)
npm run lint    # eslint
npm run test    # vitest
```

## Integration

- **Auth (sign in, sign up, OTP login, forgot/reset password, sign out)** — `src/lib/api/auth.ts`
  calls `backend/accounts`'s `/api/v1/auth/*` and `/api/v1/me` over httpOnly JWT cookies. The
  sign-in/forgot-password screens and state machine (`src/components/auth/AuthFlow.tsx`) were
  ported from the `syschord/Furniture/storefront` project's equivalent flow and restyled for this
  product.
- **Documents and sharing** — `src/lib/api/documents.ts` calls `backend/documents`'s
  `/documents/api/client/v1/documents*` endpoints directly: create, list (by `owned` /
  `shared_with_me` scope), get/rename/edit-content, delete, upload-to-import, and the
  list/add/update/remove share endpoints. Types in `src/lib/documents/types.ts` mirror the API's
  response shapes 1:1 (`DocumentSummary`, `DocumentDetail`, `ShareRecord`, `UserBrief`). Access
  level (`owner` / `edit` / `view`) comes straight from the API's `my_access` field — no
  client-side permission logic to keep in sync with the backend's.
- Errors come back from the backend in three different shapes depending on which layer raised
  them (a bare JSON string, DRF's `{detail}`, or a serializer's `{field: [msg]}`) —
  `extractErrorMessage` in `src/lib/api/client.ts` normalizes all three so the UI always shows the
  backend's actual message.

## File import

Importing a file uploads it to `documents/api/client/v1/documents/upload`, which converts it
server-side and returns a ready-to-open document. Only **.txt**, **.md**, and **.docx** are
accepted (clearly stated in the import dialog and pre-validated client-side before upload), up to
5MB, matching the backend's `DOCUMENT_UPLOAD_MAX_BYTES`. `.docx` conversion preserves headings,
bold/italic/underline, and lists — not full Word fidelity (fonts, tables, images are dropped).

## Rich text editing

The editor (`src/app/(app)/documents/[slug]/page.tsx`) uses [Tiptap](https://tiptap.dev) with a
reduced schema matched to the task's requirements and the backend's sanitizer allow-list: bold,
italic, underline, headings (H1–H3), and bulleted/numbered lists. Content is saved as HTML via
`PATCH .../documents/<slug>`, debounced 500ms after each change, with a visible "Saving… / All
changes saved / Couldn't save changes" indicator. Viewers without edit access (`my_access: "view"`)
get a read-only editor and a "View only" badge instead of the toolbar and title field.

## Testing

`src/lib/api/client.test.ts` covers `extractErrorMessage` against the three real error shapes the
backend returns (confirmed by exercising the live API while wiring this up) — the part of the
integration most likely to silently regress into a generic "Something went wrong." Run with
`npm run test`.

## Architecture notes — what was prioritized and why

- **Real auth and real documents API, not a mock.** Both backends existed with a concrete, already
  -verified contract, so there was no reason to build or maintain a parallel mock layer — every
  screen in this app (sign-in through sharing) was exercised end-to-end against a live Django
  server + Postgres while building it.
- **API types mirror the backend's serializers exactly.** `DocumentSummary` / `DocumentDetail` /
  `ShareRecord` in `src/lib/documents/types.ts` are typed straight off
  `documents/api_v1_client/serializer.py`'s fields, so a backend response shape change surfaces as
  a TypeScript error here instead of a silent runtime mismatch.
- **Server-computed access level.** `my_access` comes from the API rather than being recomputed
  client-side, so the frontend can never drift from the backend's actual permission rules
  (`backend/documents/utils.py`'s `get_access_level`).
- **Tiptap over a smaller hand-rolled editor.** Rich text with real undo/redo, list nesting, and
  an HTML-based document model is exactly what a ProseMirror-based editor is for; hand-rolling
  `contenteditable` logic for this would be both more code and less correct.
- **No UI component library.** The brief asked for an enterprise, non-generic look. Tailwind
  utility classes plus a small set of hand-built primitives (`src/components/ui`) gave full control
  over that look without fighting a kit's defaults.
# DocSignFrontend
