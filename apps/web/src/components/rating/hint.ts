export type Suggestion = "taśma" | "warsztat" | "nie trzeba";

export type Hint = {
  suggestion: Suggestion | null;
  summary: string | null;
  reason: string | null;
};

/**
 * Agents end a task description with a section that this view reads:
 *
 *     ## Ocena
 *
 *     **Sugestia:** taśma
 *
 *     What the task is, in one sentence.
 *
 *     Why this suggestion, in one sentence.
 */
export function parseHint(description: string | null): Hint {
  const section = description?.split(/^## Ocena[ \t]*$/m)[1]?.split(/^## /m)[0];
  const paragraphs = (section ?? "")
    .split(/\n\s*\n/)
    .map((text) => text.replace(/\\(?=[^\w\s])/g, "").trim())
    .filter(Boolean);
  const suggestion = paragraphs[0]?.match(
    /^\*\*Sugestia:\*\*\s*(taśma|warsztat|nie trzeba)/,
  )?.[1] as Suggestion | undefined;
  const [summary, reason] = suggestion ? paragraphs.slice(1) : paragraphs;
  return {
    suggestion: suggestion ?? null,
    summary: summary ?? null,
    reason: reason ?? null,
  };
}
