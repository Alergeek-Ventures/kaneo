import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { copyToClipboard } from "@/lib/copy-to-clipboard";
import { toast } from "@/lib/toast";

type CopyableSecretProps = {
  label: string;
  value: string;
};

export function CopyableSecret({ label, value }: CopyableSecretProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (await copyToClipboard(value)) {
      setCopied(true);
      return;
    }
    toast.error(t("settings:apiKey.createdModal.copyError"));
  };

  return (
    <div className="space-y-1.5">
      <p className="font-medium text-sm">{label}</p>
      <div className="flex items-center gap-2 rounded-lg border border-input bg-muted/40 py-1.5 ps-3 pe-1.5">
        <code className="min-w-0 flex-1 select-all truncate font-mono text-xs">
          {value}
        </code>
        <Button
          type="button"
          variant="secondary"
          size="xs"
          aria-label={`${t("settings:apiKey.createdModal.copy")}: ${label}`}
          onClick={handleCopy}
        >
          {copied ? (
            <CheckIcon aria-hidden="true" className="text-success-foreground" />
          ) : (
            <CopyIcon aria-hidden="true" />
          )}
          {copied
            ? t("settings:apiKey.createdModal.copied")
            : t("settings:apiKey.createdModal.copy")}
        </Button>
      </div>
    </div>
  );
}
