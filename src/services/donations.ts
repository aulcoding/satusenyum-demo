import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { demoProofUrl } from "@/demo/proof";
import { conflictMessage } from "@/lib/api-errors";
import {
  confirmDonation,
  getGetAdminDonationQueryKey,
  getListAdminDonationsQueryKey,
  listAdminDonations,
  rejectDonation,
} from "@/services/generated/admin/admin";
import type {
  AdminDonation,
  CreateDonationBody,
  Donation,
  ListAdminDonationsStatus,
} from "@/services/generated/api.schemas";
import {
  createDonation,
  getGetDonationQueryKey,
  getListCampaignDonationsQueryKey,
  listCampaignDonations,
  sendDonationProof,
} from "@/services/generated/donations/donations";

/** "Lanjut": the answer is already the donor's page, so it is cached for it. */
export function useStartDonation(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateDonationBody) => createDonation(slug, body),
    onSuccess(donation: Donation) {
      queryClient.setQueryData(getGetDonationQueryKey(donation.token), donation);
    },
  });
}

/** "Kirim bukti". A 409 means a proof already arrived (another tab): show what is true now. */
export function useSendProof(token: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (proof: File) => sendDonationProof(token, { proof }),
    onSuccess(donation: Donation) {
      queryClient.setQueryData(getGetDonationQueryKey(token), donation);
    },
    onError(error) {
      if (conflictMessage(error))
        queryClient.invalidateQueries({ queryKey: getGetDonationQueryKey(token) });
    },
  });
}

/** A campaign's donor list: confirmed donations, newest first ("Lihat donatur lainnya"). */
export function useCampaignDonors(slug: string) {
  return useInfiniteQuery({
    queryKey: getListCampaignDonationsQueryKey(slug),
    queryFn: ({ pageParam, signal }) => listCampaignDonations(slug, { after: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.pagination.next_cursor ?? undefined,
  });
}

/** The admin's list for one status filter, a page at a time, with the number waiting. */
export function useAdminDonations(status: ListAdminDonationsStatus) {
  return useInfiniteQuery({
    queryKey: getListAdminDonationsQueryKey({ status }),
    queryFn: ({ pageParam, signal }) => listAdminDonations({ status, after: pageParam }, signal),
    // Switching filters keeps the last answer (and its waiting count) until the new one
    // lands; the page shows its loading state meanwhile, not the old filter's rows.
    placeholderData: keepPreviousData,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.pagination.next_cursor ?? undefined,
  });
}

/**
 * The proof photo's address. It is an API path behind the admin's session cookie,
 * never a public URL, so an <img> can show it and nobody else can open it.
 */
export function proofUrl(id: number) {
  if (import.meta.env.VITE_DEMO) return demoProofUrl(id);

  return `${import.meta.env.VITE_API_ORIGIN || ""}/api/v1/admin/donations/${id}/proof`;
}

// After a review every list and total may have moved: the admin lists, the campaign's
// raised figure and its donor list. A 409 also means this page is out of date.
function useAfterReview(id: number) {
  const queryClient = useQueryClient();

  return {
    onSuccess(donation: AdminDonation) {
      queryClient.setQueryData(getGetAdminDonationQueryKey(id), donation);
      queryClient.invalidateQueries({
        predicate: (query) =>
          String(query.queryKey[0]).startsWith("/api/v1/") &&
          query.queryKey[0] !== getGetAdminDonationQueryKey(id)[0],
      });
    },
    onError(error: unknown) {
      if (conflictMessage(error)) {
        queryClient.invalidateQueries({ queryKey: getGetAdminDonationQueryKey(id) });
      }
    },
  };
}

/** "Konfirmasi", with what really arrived. */
export function useConfirmDonation(id: number) {
  return useMutation({
    mutationFn: (receivedAmount: number) =>
      confirmDonation(id, { received_amount: receivedAmount }),
    ...useAfterReview(id),
  });
}

/** "Ya, tolak". */
export function useRejectDonation(id: number) {
  return useMutation({
    mutationFn: () => rejectDonation(id),
    ...useAfterReview(id),
  });
}
