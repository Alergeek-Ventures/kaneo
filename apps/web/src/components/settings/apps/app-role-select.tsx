import { DEFAULT_ROLE_NAMES } from "@kaneo/permissions";
import { useTranslation } from "react-i18next";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import useWorkspaceRoles from "@/hooks/queries/workspace/use-workspace-roles";

type AppRoleSelectProps = {
  workspaceId: string;
  value: string;
  onChange: (role: string) => void;
};

export function AppRoleSelect({
  workspaceId,
  value,
  onChange,
}: AppRoleSelectProps) {
  const { t } = useTranslation();
  const { data: customRoles = [] } = useWorkspaceRoles(workspaceId);
  const roles = new Set<string>([
    ...DEFAULT_ROLE_NAMES,
    ...customRoles.map(({ role }) => role),
  ]);
  roles.delete("owner");
  const label = (role: string) =>
    t(`team:roles.${role}`, { defaultValue: role });

  return (
    <Select
      value={value}
      onValueChange={(role) => {
        if (typeof role === "string" && role) onChange(role);
      }}
    >
      <SelectTrigger aria-label={t("team:membersTable.columns.role")}>
        <SelectValue>{label(value)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {[...roles].map((role) => (
          <SelectItem key={role} value={role}>
            {label(role)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
