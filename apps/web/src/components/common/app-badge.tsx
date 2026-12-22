import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";

export function AppBadge() {
  const { t } = useTranslation();

  return (
    <Badge variant="outline" size="sm">
      {t("common:app")}
    </Badge>
  );
}
