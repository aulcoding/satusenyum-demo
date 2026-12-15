import { isAxiosError } from "axios";
import type { ErrorErrorDetailsItem } from "@/services/generated/api.schemas";

/**
 * The per-field refusals of a 422, already in the wireframe's words, or null for
 * any other failure (the network, a 500), which the form shows as one line.
 */
export function fieldRefusals(error: unknown): ErrorErrorDetailsItem[] | null {
  if (!isAxiosError(error) || error.response?.status !== 422) return null;

  return error.response.data?.error?.details ?? [];
}

/** The API's words for a 409 (someone else got there first), or null for anything else. */
export function conflictMessage(error: unknown): string | null {
  if (!isAxiosError(error) || error.response?.status !== 409) return null;

  return error.response.data?.error?.message ?? null;
}

/** The code of a refusal the API explained (a 4xx), such as "campaign_closed", or null. */
export function refusalCode(error: unknown): string | null {
  if (!isAxiosError(error) || !error.response || error.response.status >= 500) return null;

  return error.response.data?.error?.code ?? null;
}

/** The refusal for one field, if the API gave one. */
export function refusalFor(refusals: ErrorErrorDetailsItem[] | null, field: string) {
  return refusals?.find((detail) => detail.field === field)?.message;
}
