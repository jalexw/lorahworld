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
import { RefreshCw, ShieldAlert, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogIcon,
  AlertDialogTitle,
  AlertDialogTrigger,
  Badge,
  Button,
  cn,
  Datatable,
  LoadingPage,
  useToast,
  type ColumnDef,
} from "@schemavaults/ui";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type {
  DeleteWorldResponse,
  QueryWorldsResponse,
  WorldOverview,
} from "@lorahworld/common/SocketEvents";
import useGameServerConfig from "@/hooks/useGameServerConfig";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import {
  formatDaylightCycleClock,
  getWorldDaylightCyclePhase,
} from "@lorahworld/common/WorldTime";
import type {
  DungeonPortalsSetting,
  BuildingSetting,
  InventoryOnDeathSetting,
  MobDespawningSetting,
  MobSpawningSetting,
  PvpSetting,
} from "@lorahworld/common/WorldDefinition";
import type { WorldDungeon } from "@lorahworld/common/Dungeons";
import {
  getAtmosphereTypeDefinition,
  type AtmosphereTypeId,
} from "@lorahworld/common/Atmosphere";
import { getMobSpawningLabel } from "@/lib/mob-spawning-labels";
import { getMobDespawningLabel } from "@/lib/mob-despawning-labels";
import { getInventoryOnDeathLabel } from "@/lib/inventory-on-death-labels";
import { getDungeonPortalsLabel } from "@/lib/dungeon-portals-labels";
import { getBuildingLabel } from "@/lib/building-labels";
import { getPvpLabel } from "@/lib/pvp-labels";
import { describeWorldDungeon } from "@/lib/world-dungeon-label";
import type { ICreateWorldOptions } from "./create-world/create-world-options";
import type { ICreateWorldExistingWorlds } from "./create-world/create-world-form";
import CreateWorldDialog from "./create-world/CreateWorldDialog";

/** How long the page waits for the server's queryWorlds acknowledgement. */
export const QUERY_WORLDS_TIMEOUT_MS = 5_000 as const satisfies number;

/**
 * How long the page waits for the server's deleteWorld acknowledgement.
 * Deletion is slower than a listing: the server kicks the world's players,
 * waits for the world worker to stop and flush its pending writes, and only
 * then deletes the world's rows (and re-creates the default world).
 */
export const DELETE_WORLD_TIMEOUT_MS = 15_000 as const satisfies number;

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
  /**
   * Which mobs the world spawns ('peaceful' worlds only the animals,
   * 'no-mobs' worlds none).
   */
  mob_spawning: MobSpawningSetting;
  /** Whether mobs left far from every player despawn ('never' keeps them). */
  mob_despawning: MobDespawningSetting;
  /** What a killed player's inventory does (kept, dropped, or only the gear kept). */
  inventory_on_death: InventoryOnDeathSetting;
  /** Whether rifts to dungeons open near the world's players. */
  dungeon_portals: DungeonPortalsSetting;
  /** Whether players may change the world's blocks. */
  building: BuildingSetting;
  /** Whether players may hurt each other in the world. */
  pvp: PvpSetting;
  /** For a dungeon world: which dungeon, and how far it is cleared. */
  dungeon: WorldDungeon | null;
  /** Per-second friction on players' horizontal velocity on the ground. */
  ground_friction: number;
  /** Per-second friction on players' horizontal velocity while airborne. */
  air_friction: number;
  /** The world's atmosphere type (sky, fog, light, and the weather it can have). */
  atmosphere: AtmosphereTypeId;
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
    accessorKey: "mob_spawning",
    header: "Mobs",
    cell: ({ row }): ReactElement => {
      const { label, description } = getMobSpawningLabel(row.original.mob_spawning);
      return (
        <Badge
          variant={row.original.mob_spawning === "standard" ? "outline" : "secondary"}
          title={description}
        >
          {label}
        </Badge>
      );
    },
  },
  {
    accessorKey: "mob_despawning",
    header: "Despawning",
    cell: ({ row }): ReactElement => {
      const { label, description } = getMobDespawningLabel(row.original.mob_despawning);
      return (
        <Badge
          variant={row.original.mob_despawning === "never" ? "secondary" : "outline"}
          title={description}
        >
          {label}
        </Badge>
      );
    },
  },
  {
    accessorKey: "inventory_on_death",
    header: "On death",
    cell: ({ row }): ReactElement => {
      const setting: InventoryOnDeathSetting = row.original.inventory_on_death;
      const { label, description } = getInventoryOnDeathLabel(setting);
      return (
        <Badge
          variant={
            setting === "drop_all"
              ? "destructive"
              : setting === "keep_equipment"
                ? "secondary"
                : "outline"
          }
          title={description}
        >
          {label}
        </Badge>
      );
    },
  },
  {
    accessorKey: "dungeon_portals",
    header: "Dungeon rifts",
    cell: ({ row }): ReactElement => {
      const setting: DungeonPortalsSetting = row.original.dungeon_portals;
      const { label, description } = getDungeonPortalsLabel(setting);
      return (
        <Badge variant={setting === "enabled" ? "outline" : "secondary"} title={description}>
          {label}
        </Badge>
      );
    },
  },
  {
    accessorKey: "building",
    header: "Building",
    cell: ({ row }): ReactElement => {
      const setting: BuildingSetting = row.original.building;
      const { label, description } = getBuildingLabel(setting);
      return (
        <Badge variant={setting === "enabled" ? "outline" : "secondary"} title={description}>
          {label}
        </Badge>
      );
    },
  },
  {
    accessorKey: "pvp",
    header: "PvP",
    cell: ({ row }): ReactElement => {
      const setting: PvpSetting = row.original.pvp;
      const { label, description } = getPvpLabel(setting);
      return (
        <Badge variant={setting === "enabled" ? "outline" : "secondary"} title={description}>
          {label}
        </Badge>
      );
    },
  },
  {
    id: "dungeon",
    header: "Dungeon",
    cell: ({ row }): ReactElement => {
      const dungeon: WorldDungeon | null = row.original.dungeon;
      if (!dungeon) {
        return <span className="font-light">—</span>;
      }
      const { label, description, cleared } = describeWorldDungeon(row.original.id, dungeon);
      return (
        <Badge variant={cleared ? "secondary" : "destructive"} title={description}>
          {label}
        </Badge>
      );
    },
  },
  {
    accessorKey: "ground_friction",
    header: "Friction (ground / air)",
    cell: ({ row }): ReactElement => (
      <span
        className="font-mono"
        title="Per-second friction on players' horizontal velocity while on the ground and while airborne (0 = frictionless)"
      >
        {row.original.ground_friction} / {row.original.air_friction}
      </span>
    ),
  },
  {
    accessorKey: "atmosphere",
    header: "Atmosphere",
    cell: ({ row }): ReactElement => {
      const atmosphere = getAtmosphereTypeDefinition(row.original.atmosphere);
      return (
        <Badge
          variant={atmosphere.daylight_cycle ? "outline" : "secondary"}
          title={atmosphere.description}
        >
          {atmosphere.display_name}
        </Badge>
      );
    },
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
  mob_spawning: true,
  mob_despawning: true,
  inventory_on_death: true,
  dungeon_portals: true,
  building: true,
  pvp: true,
  dungeon: true,
  ground_friction: true,
  atmosphere: true,
  player_count: true,
  is_loaded: true,
  actions: true,
};

/**
 * The per-row "delete this world" button, behind a confirmation dialog. The
 * dialog spells out exactly what the deletion does — players kicked to the
 * lobby, terrain and blocks gone — and, for the server's default world, that
 * the world is re-created from scratch with the currently configured default
 * terrain generator (which is how a server is swapped onto a new generator).
 */
function DeleteWorldButton({
  world,
  isDefaultWorld,
  defaultTerrainGenerator,
  onDeleted,
}: {
  world: IWorldTableRow;
  isDefaultWorld: boolean;
  defaultTerrainGenerator: string;
  onDeleted: () => void;
}): ReactElement {
  const connectionRef = useGameServerConnectionRef();
  const { toast } = useToast();
  const [deleting, setDeleting] = useState<boolean>(false);

  const onConfirmDelete = useCallback((): void => {
    const connection = connectionRef.current;
    if (!connection) {
      toast({
        title: "Game server connection not ready!",
        variant: "destructive",
      });
      return;
    }
    setDeleting(true);
    connection
      .deleteWorld(world.id, DELETE_WORLD_TIMEOUT_MS)
      .then((response: DeleteWorldResponse): void => {
        if (!response.ok) {
          toast({
            title: `Failed to delete world '${world.name}'`,
            description: response.reason,
            variant: "destructive",
          });
          return;
        }
        toast({
          title: `Deleted world '${world.name}'`,
          description: [
            response.kicked_players > 0
              ? `${response.kicked_players} player(s) were ${
                  response.world_regenerated
                    ? "moved into the regenerated world"
                    : "kicked back to the lobby"
                }.`
              : null,
            response.world_regenerated
              ? `The default world was regenerated from scratch with terrain generator '${defaultTerrainGenerator}'.`
              : null,
          ]
            .filter((line): line is string => line !== null)
            .join(" "),
        });
        onDeleted();
      })
      .catch((e: unknown): void => {
        toast({
          title: `Failed to delete world '${world.name}'`,
          description: e instanceof Error ? e.message : String(e),
          variant: "destructive",
        });
      })
      .finally((): void => {
        setDeleting(false);
      });
  }, [connectionRef, world.id, world.name, defaultTerrainGenerator, onDeleted, toast]);

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={deleting}
          className="shrink-0 text-destructive hover:text-destructive hover:cursor-pointer"
          aria-label={`Delete world '${world.name}'`}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent tone="destructive">
        <AlertDialogHeader>
          <AlertDialogIcon />
          <AlertDialogTitle>
            Delete world &apos;{world.name}&apos;?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This permanently deletes the world, including all of its terrain
            and blocks.{" "}
            {isDefaultWorld
              ? `This is the server's default world, so it will be regenerated from scratch with terrain generator '${defaultTerrainGenerator}'` +
                `${
                  world.player_count > 0
                    ? `, and the ${world.player_count} player(s) currently in it will be moved into the regenerated world.`
                    : ", and any players in it will be moved into the regenerated world."
                }`
              : `${
                  world.player_count > 0
                    ? `The ${world.player_count} player(s) currently in it will be kicked back to the lobby. `
                    : "Any players in it will be kicked back to the lobby. "
                }This action cannot be undone.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirmDelete}>
            Delete World
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Notice for the two dead ends: refused (not an admin) or failed. */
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
    <div
      className={cn(
        "w-full min-h-[60vh]",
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
        <Link href="/game/lobby">
          <Button
            variant="outline"
            className="hover:cursor-pointer flex flex-row gap-2 flex-nowrap"
          >
            Back to lobby
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default function GameWorldsView({
  createWorldOptions,
}: {
  /** The create world dialog's generators and test world templates. */
  createWorldOptions: ICreateWorldOptions;
}): ReactElement {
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

  const existingWorlds: ICreateWorldExistingWorlds = useMemo(
    (): ICreateWorldExistingWorlds => ({
      ids: (worlds ?? []).map((overview: WorldOverview): string => overview.world.id),
      names: (worlds ?? []).map((overview: WorldOverview): string => overview.world.name),
    }),
    [worlds],
  );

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
        mob_spawning: overview.world.mob_spawning,
        mob_despawning: overview.world.mob_despawning,
        inventory_on_death: overview.world.inventory_on_death,
        dungeon_portals: overview.world.dungeon_portals,
        building: overview.world.building,
        pvp: overview.world.pvp,
        dungeon: overview.dungeon,
        ground_friction: overview.world.ground_friction,
        air_friction: overview.world.air_friction,
        atmosphere: overview.world.atmosphere,
        is_loaded: overview.is_loaded,
        player_count: overview.player_count,
      }),
    );
  }, [worlds, config, fetchedAtMs]);

  // The actions column needs the server config (to warn that deleting the
  // default world regenerates it) and a way to refresh the listing, so it is
  // appended to the static columns here rather than defined with them.
  const columns: ColumnDef<IWorldTableRow>[] = useMemo(
    (): ColumnDef<IWorldTableRow>[] => [
      ...WORLD_TABLE_COLUMNS,
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }): ReactElement => (
          <DeleteWorldButton
            world={row.original}
            isDefaultWorld={row.original.id === config?.default_world_id}
            defaultTerrainGenerator={config?.default_terrain_generator ?? ""}
            onDeleted={(): void => {
              void fetchWorlds();
            }}
          />
        ),
      },
    ],
    [config?.default_world_id, config?.default_terrain_generator, fetchWorlds],
  );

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
    <div
      className={cn(
        "w-full p-4",
        "flex flex-col justify-start items-stretch gap-4",
      )}
    >
      <section
        className={cn("flex flex-row flex-wrap items-center gap-2", "p-2")}
      >
        <div className="flex flex-col">
          <h1 className="font-bold text-lg">Worlds</h1>
          <h2 className="font-light">
            Every world on {config.server_name}, whether or not it is loaded.
          </h2>
        </div>
        <div className="ml-auto">
          <CreateWorldDialog
            options={createWorldOptions}
            config={config}
            existingWorlds={existingWorlds}
            onCreated={(): void => {
              void fetchWorlds();
            }}
          />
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
          columns={columns}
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
    </div>
  );
}
