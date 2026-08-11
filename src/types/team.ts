/**
 * Team types. Was duplicated between `src/pages/Settings.tsx` and
 * `src/pages/LeaderConsole.tsx` as identical `TeamMember` declarations.
 */

export type TeamMemberRole = "admin" | "developer" | "viewer";

export type TeamMemberStatus = "active" | "pending" | "suspended";

export interface TeamMember {
  id: string;
  email: string;
  full_name: string;
  role: TeamMemberRole;
  status: TeamMemberStatus;
  joinedAt: string;
  /** Optional: true when the member is the workspace owner. */
  isOwner?: boolean;
  /** ISO timestamp when the invite was sent (for pending rows). */
  invitedAt?: string;
}
