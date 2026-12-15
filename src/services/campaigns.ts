import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { conflictMessage } from "@/lib/api-errors";
import {
  createCampaign,
  getGetAdminCampaignQueryKey,
  getListAdminCampaignsQueryKey,
  listAdminCampaigns,
  updateCampaign,
} from "@/services/generated/admin/admin";
import type {
  CampaignFundType,
  CreateCampaignBody,
  UpdateCampaignBody,
} from "@/services/generated/api.schemas";
import { getListCampaignsQueryKey, listCampaigns } from "@/services/generated/campaigns/campaigns";

/**
 * Open campaigns, newest first, a page at a time ("Muat lebih banyak"); one fund type when
 * `fundType` is given. Unfiltered, the key is the one every other caller shares.
 */
export function useOpenCampaigns(fundType?: CampaignFundType) {
  return useInfiniteQuery({
    queryKey: getListCampaignsQueryKey({ fund_type: fundType }),
    queryFn: ({ pageParam, signal }) =>
      listCampaigns({ after: pageParam, fund_type: fundType }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.pagination.next_cursor ?? undefined,
  });
}

/** Every campaign for the admin, any status, newest first. */
export function useAdminCampaigns() {
  return useInfiniteQuery({
    queryKey: getListAdminCampaignsQueryKey(),
    queryFn: ({ pageParam, signal }) => listAdminCampaigns({ after: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.pagination.next_cursor ?? undefined,
  });
}

function useForgetCampaignLists() {
  const queryClient = useQueryClient();

  // Both lists and every campaign page, public and admin: a page the admin saw
  // earlier must not keep offering "Donasi sekarang" on a campaign just closed.
  return function forget() {
    queryClient.invalidateQueries({
      predicate: (query) => String(query.queryKey[0]).startsWith("/api/v1/"),
    });
  };
}

/** What the form fills in; an edit adds the version its page was opened at. */
export type CampaignChanges = Omit<UpdateCampaignBody, "lock_version">;

export function useCreateCampaign() {
  const forget = useForgetCampaignLists();

  return useMutation({
    // The form marks every field `required`, so the browser fills what the create
    // body needs; the API's contract is the real check and answers 422 otherwise.
    mutationFn: (body: CampaignChanges) => createCampaign(body as CreateCampaignBody),
    onSuccess: forget,
  });
}

/**
 * Edit, open, close or reopen; the saved campaign replaces the cached one. Every
 * call sends the `lock_version` the page shows, so a save from a page older than
 * someone else's save is refused (409) instead of replacing it.
 */
export function useUpdateCampaign(id: number) {
  const queryClient = useQueryClient();
  const forget = useForgetCampaignLists();

  return useMutation({
    mutationFn: (body: UpdateCampaignBody) => updateCampaign(id, body),
    onSuccess(campaign) {
      queryClient.setQueryData(getGetAdminCampaignQueryKey(id), campaign);
      forget();
    },
    // A refused status move: show what is true now. Never after a 409: the page
    // would take the newer version, and the next save would replace what the
    // admin has not seen. The message says to reload instead.
    onError(error) {
      if (conflictMessage(error)) return;
      queryClient.invalidateQueries({ queryKey: getGetAdminCampaignQueryKey(id) });
    },
  });
}
