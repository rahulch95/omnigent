// A session search's rows, as ⌘K and the finder's Sessions tab list them: one per session with
// its project or group, where the query matched, and a paging row under each server group.

import { Badge } from "@/components/ui/badge";
import { occurrenceRanges, type QuickPickItem } from "@/components/ui/quick-pick";

import { PaletteSessionContext } from "./PaletteSessionContext";
import type { PaletteTarget } from "./paletteTarget";
import type { PaletteSession } from "./usePaletteSessionSearch";

export type SessionRowTarget = Extract<PaletteTarget, { kind: "session" }>;
export type MoreRowTarget = Extract<PaletteTarget, { kind: "more" }>;

/** Session rows carry no icon of their own; this keeps their text aligned with other rows. */
export const SESSION_ICON = <span aria-hidden className="size-4" />;

/** A server search group's paging state, as `useSessionSearch` reports it. */
export interface SessionSearchGroupPaging {
  hasNextPage: boolean;
  isFetchNextPageError: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
}

/**
 * One session's row. `labelQuery` marks the name, `snippetQuery` the message excerpt the
 * server returned; the sidebar's own name matches bring their ranges with them.
 */
export function paletteSessionItem(
  session: PaletteSession,
  group: string,
  { labelQuery, snippetQuery }: { labelQuery: string; snippetQuery: string },
): QuickPickItem<SessionRowTarget> {
  return {
    id: session.id,
    label: session.label,
    context: <PaletteSessionContext project={session.project} parent={session.parent} />,
    description: session.snippet ?? undefined,
    group,
    icon: SESSION_ICON,
    highlights: {
      label: session.labelRanges ?? occurrenceRanges(labelQuery, session.label),
      description: session.snippet ? occurrenceRanges(snippetQuery, session.snippet) : [],
    },
    accessory: (
      <>
        {session.archived && (
          <Badge variant="outline" className="text-muted-foreground">
            Archived
          </Badge>
        )}
        <span className="text-sm text-muted-foreground">{session.agent}</span>
      </>
    ),
    // Sessions list by their own activity; the history holds commands only.
    rememberInHistory: false,
    value: { kind: "session", id: session.id },
  };
}

/** A group's "Show more" row, under that group's rows while the server has another page. */
export function paletteShowMoreItems(
  scope: "title" | "content",
  group: SessionSearchGroupPaging,
  rows: readonly PaletteSession[],
  groupLabel: string,
): QuickPickItem<MoreRowTarget>[] {
  // A group's paging row shows only under rows of that group, as its heading does.
  if (rows.length === 0 || !group.hasNextPage || group.isFetchNextPageError) return [];
  return [
    {
      id: `more:${scope}`,
      rememberInHistory: false,
      label: group.isFetchingNextPage ? "Loading…" : "Show more",
      group: groupLabel,
      icon: SESSION_ICON,
      disabledReason: group.isFetchingNextPage ? "Loading more sessions" : undefined,
      value: {
        kind: "more",
        load: () => void group.fetchNextPage(),
        lastRowId: rows.at(-1)?.id,
      },
    },
  ];
}
