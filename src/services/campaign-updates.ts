import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import type { CampaignUpdate } from "@/services/generated/api.schemas";
import {
  getListCampaignUpdatesQueryKey,
  listCampaignUpdates,
} from "@/services/generated/campaigns/campaigns";

/** A campaign's updates, newest first, a page at a time. */
export function useCampaignUpdates(slug: string) {
  return useInfiniteQuery({
    queryKey: getListCampaignUpdatesQueryKey(slug),
    queryFn: ({ pageParam, signal }) => listCampaignUpdates(slug, { after: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.pagination.next_cursor ?? undefined,
  });
}

export type NewUpdate = { body: string; photos: File[] };

/**
 * "Terbitkan". Built by hand rather than with the generated call: Rails reads a list
 * of files from `photos[]`, and the generated form sends the bare `photos` repeated,
 * of which only the last would arrive.
 */
export function usePostUpdate(campaign: { id: number; slug: string }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn({ body, photos }: NewUpdate) {
      const form = new FormData();
      form.append("body", body);
      photos.forEach((photo) => form.append("photos[]", photo));

      return apiRequest<CampaignUpdate>({
        url: `/api/v1/admin/campaigns/${campaign.id}/updates`,
        method: "POST",
        data: form,
      });
    },
    // The new update is public at once: every page of the list is out of date.
    onSuccess() {
      queryClient.invalidateQueries({ queryKey: getListCampaignUpdatesQueryKey(campaign.slug) });
    },
  });
}
