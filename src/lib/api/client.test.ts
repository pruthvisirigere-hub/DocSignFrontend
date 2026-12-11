import { describe, expect, it } from "vitest";
import { extractErrorMessage } from "./client";

// The backend returns errors in three different shapes depending on which
// layer raised them (see client.ts's doc comment) -- confirmed against the
// real Django API while wiring this up. Each shape must surface its actual
// message, not the generic fallback.
describe("extractErrorMessage", () => {
  it("reads a bare JSON string (the documents app's hand-rolled permission checks)", () => {
    expect(extractErrorMessage("Only the owner can view this document's shares.")).toBe(
      "Only the owner can view this document's shares."
    );
  });

  it("reads DRF's {detail} shape (get_object_or_404, auth failures)", () => {
    expect(extractErrorMessage({ detail: "No documentsDocumentModel matches the given query." })).toBe(
      "No documentsDocumentModel matches the given query."
    );
  });

  it("reads a serializer's {field: [msg]} validation error", () => {
    expect(extractErrorMessage({ email: ["No user found with this email."] })).toBe("No user found with this email.");
  });

  it("falls back to a generic message for anything unrecognized", () => {
    expect(extractErrorMessage(null)).toBe("Something went wrong.");
    expect(extractErrorMessage({})).toBe("Something went wrong.");
    expect(extractErrorMessage(42)).toBe("Something went wrong.");
  });
});
