import { isAppAccount } from "@/lib/is-app-account";

type OwnershipMember = {
  id: string;
  role: string;
  userId: string;
  user?: { email: string };
};

export function getOwnershipCandidates<T extends OwnershipMember>(
  members: T[],
  currentUserId: string | undefined,
) {
  return {
    currentOwner: members.find((member) => member.role === "owner"),
    eligibleNewOwners: members.filter(
      (member) =>
        member.role !== "owner" &&
        member.userId !== currentUserId &&
        !isAppAccount(member.user?.email),
    ),
  };
}
