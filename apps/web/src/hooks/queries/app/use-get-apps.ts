import { useQuery } from "@tanstack/react-query";
import { getApps } from "@/fetchers/app/get-apps";

function useGetApps(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ["apps", workspaceId],
    queryFn: () => getApps(workspaceId ?? ""),
    enabled: !!workspaceId,
  });
}

export default useGetApps;
