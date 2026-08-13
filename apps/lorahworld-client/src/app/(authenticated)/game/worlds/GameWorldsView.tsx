"use client";

// The admin worlds page: a table of every world stored on the server —
// including worlds nobody is currently playing in — so an admin can inspect
// them without joining the game. The listing comes from the admin-only
// `queryWorlds` command, which the server refuses for everyone else; the
// refusal is rendered in place of the table, so reaching this page without
// admin rights leaks nothing.

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FC,
  type ReactElement,
} from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, ShieldAlert } from "lucide-react";
import {
  Badge,
  Button,
  cn,
  Datatable,
  LoadingPage,
  type ColumnDef,
} from "@schemavaults/ui";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type {
  QueryWorldsResponse,
  WorldOverview,
} from "@lorahworld/common/SocketEvents";
import useGameServerConfig from "@/hooks/useGameServerConfig";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import {
  formatDaylightCycleClock,
  getWorldDaylightCyclePhase,
} from "@lorahworld/common/WorldTime";

/** How long the page waits for the server's queryWorlds acknowledgement. */
export const QUERY_WORLDS_TIMEOUT_MS = 5_000 as const satisfies number;

/** One row of the worlds table, flattened for the Datatable's accessors. */
interface IWorldTableRow {
  id: string;
  name: string;
  terrain_generator: string;
  /**
   * The world's clock epoch, shown as its creation time: a world's clock
   * starts at creation, and setTime records an override rather than
   * rewriting it.
   */
  time_epoch_ms: number;
  /** Daylight cycle phase the world's clock read when the list was fetched. */
  time_of_day_phase: number;
  is_loaded: boolean;
  player_count: number;
}

const WORLD_TABLE_COLUMNS: ColumnDef<IWorldTableRow>[] = [
  {
    accessorKey: "id",
    header: "World ID",
    cell: ({ row }): ReactElement => (
      <span className="font-mono text-xs">{row.original.id}</span>
    ),
  },
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }): ReactElement => (
      <span className="font-medium">{row.original.name}</span>
    ),
  },
  {
    accessorKey: "terrain_generator",
    header: "Terrain generator",
    cell: ({ row }): ReactElement => (
      <Badge variant="outline" className="font-mono">
        {row.original.terrain_generator}
      </Badge>
    ),
  },
  {
    accessorKey: "time_epoch_ms",
    header: "Created",
    cell: ({ row }): ReactElement => (
      <span>{new Date(row.original.time_epoch_ms).toLocaleString()}</span>
    ),
  },
  {
    accessorKey: "time_of_day_phase",
    header: "Time of day",
    cell: ({ row }): ReactElement => (
      <span className="font-mono">
        {formatDaylightCycleClock(row.original.time_of_day_phase)}
      </span>
    ),
  },
  {
    accessorKey: "player_count",
    header: "Players",
    cell: ({ row }): ReactElement => (
      <span className={cn(row.original.player_count === 0 && "font-light")}>
        {row.original.player_count}
      </span>
    ),
  },
  {
    accessorKey: "is_loaded",
    header: "Status",
    cell: ({ row }): ReactElement =>
      row.original.is_loaded ? (
        <Badge>Loaded</Badge>
      ) : (
        <Badge variant="secondary">Not loaded</Badge>
      ),
  },
];

const WORLD_TABLE_VISIBLE_COLUMNS: Record<string, boolean> = {
  id: true,
  name: true,
  terrain_generator: true,
  time_epoch_ms: true,
  time_of_day_phase: true,
  player_count: true,
  is_loaded: true,
};

function BackToLobbyButton(): ReactElement {
  return (
    <Link href="/game/lobby">
      <Button
        variant="outline"
        className="hover:cursor-pointer flex flex-row gap-2 flex-nowrap"
      >
        <ArrowLeft className="h-4 w-4" /> Back to lobby
      </Button>
    </Link>
  );
}

/** Full-page notice for the two dead ends: refused (not an admin) or failed. */
function WorldsPageNotice({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactElement;
}): ReactElement {
  return (
    <main
      className={cn(
        "w-screen min-h-dvh",
        "flex flex-col items-center justify-center gap-4 p-4",
      )}
    >
      <ShieldAlert className="h-10 w-10 text-destructive" />
      <div className="flex flex-col items-center gap-1 text-center">
        <h1 className="font-bold text-lg">{title}</h1>
        <p className="font-light">{description}</p>
      </div>
      <div className="flex flex-row gap-2">
        {children}
        <BackToLobbyButton />
      </div>
    </main>
  );
}

export default function GameWorldsView(): ReactElement {
  const connectionRef = useGameServerConnectionRef();
  const config: LorahworldServerConfig | null = useGameServerConfig();

  const [worlds, setWorlds] = useState<readonly WorldOverview[] | null>(null);
  /** When the listing was fetched, so world clocks are read consistently. */
  const [fetchedAtMs, setFetchedAtMs] = useState<number | null>(null);
  /** The server's refusal reason (e.g. the player is not an admin). */
  const [refusal, setRefusal] = useState<string | null>(null);
  /** A transport failure (timeout, disconnect) — retryable. */
  const [error, setError] = useState<string | null>(null);

  const fetchWorlds = useCallback(async (): Promise<void> => {
    const connection = connectionRef.current;
    if (!connection) {
      return;
    }
    setError(null);
    try {
      const response: QueryWorldsResponse = await connection.queryWorlds(
        QUERY_WORLDS_TIMEOUT_MS,
      );
      if (!response.ok) {
        setRefusal(response.reason);
        return;
      }
      setRefusal(null);
      setWorlds(response.worlds);
      setFetchedAtMs(Date.now());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [connectionRef]);

  useEffect((): void => {
    void fetchWorlds();
  }, [fetchWorlds]);

  const rows: IWorldTableRow[] = useMemo((): IWorldTableRow[] => {
    if (!worlds || !config || fetchedAtMs === null) {
      return [];
    }
    return worlds.map(
      (overview: WorldOverview): IWorldTableRow => ({
        id: overview.world.id,
        name: overview.world.name,
        terrain_generator: overview.world.terrain_generator,
        time_epoch_ms: overview.world.time_epoch_ms,
        time_of_day_phase: getWorldDaylightCyclePhase({
          world: overview.world,
          config,
          now_ms: fetchedAtMs,
        }),
        is_loaded: overview.is_loaded,
        player_count: overview.player_count,
      }),
    );
  }, [worlds, config, fetchedAtMs]);

  const RefreshButton: FC = useCallback(
    (): ReactElement => (
      <Button
        variant="outline"
        className="hover:cursor-pointer flex flex-row gap-2 flex-nowrap"
        onClick={(): void => {
          void fetchWorlds();
        }}
      >
        <RefreshCw className="h-4 w-4" /> Refresh
      </Button>
    ),
    [fetchWorlds],
  );

  if (refusal) {
    return (
      <WorldsPageNotice
        title="Admins only"
        description={refusal}
      />
    );
  }

  if (error && worlds === null) {
    return (
      <WorldsPageNotice title="Failed to load worlds" description={error}>
        <Button
          className="hover:cursor-pointer flex flex-row gap-2 flex-nowrap"
          onClick={(): void => {
            void fetchWorlds();
          }}
        >
          <RefreshCw className="h-4 w-4" /> Retry
        </Button>
      </WorldsPageNotice>
    );
  }

  if (worlds === null || config === null) {
    return <LoadingPage message="Loading worlds..." />;
  }

  return (
    <main
      className={cn(
        "w-screen min-h-dvh",
        "p-2 md:p-4",
        "flex flex-col justify-start items-stretch gap-4",
      )}
    >
      <section
        className={cn("flex flex-row flex-wrap items-center gap-2", "p-2")}
      >
        <BackToLobbyButton />
        <div className="flex flex-col">
          <h1 className="font-bold text-lg">Worlds</h1>
          <h2 className="font-light">
            Every world on {config.server_name}, whether or not it is loaded.
          </h2>
        </div>
      </section>
      {error && (
        <p className="px-2 text-sm text-destructive">
          Failed to refresh worlds: {error}
        </p>
      )}
      <section className="p-2">
        <Datatable
          data={rows}
          columns={WORLD_TABLE_COLUMNS}
          initialVisibleColumns={WORLD_TABLE_VISIBLE_COLUMNS}
          datatypeLabel="world"
          searchColumn={["id", "name"]}
          sortableColumns={[
            "id",
            "name",
            "terrain_generator",
            "time_epoch_ms",
            "player_count",
          ]}
          defaultSort={{ id: "time_epoch_ms", desc: false }}
          getRowId={(row: IWorldTableRow): string => row.id}
          HeaderButtons={RefreshButton}
        />
      </section>
    </main>
  );
}
