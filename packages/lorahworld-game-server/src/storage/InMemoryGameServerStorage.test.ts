import { describe, expect, test } from "bun:test";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import type { PersistedCharacterState } from "@lorahworld/common/player";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import CharacterNameTakenError from "@/characters/CharacterNameTakenError";
import tutorialWorldRowOpts from "@/tutorial/tutorial-world-row";
import InMemoryGameServerStorage from "./InMemoryGameServerStorage";

const OWNER = "11111111-1111-4111-8111-111111111111" as const;

function worldOpts(id: string, name: string = id) {
  return { ...tutorialWorldRowOpts(), id, name };
}

/** Only the location matters to the storage; the rest is carried as it is. */
function stateIn(world_id: string): PersistedCharacterState {
  return {
    location: { world_id, position: [1, 2, 3] },
  } as unknown as PersistedCharacterState;
}

describe("InMemoryGameServerStorage worlds", () => {
  test("ensureExists stores a world once: the stored world wins", async () => {
    const storage = new InMemoryGameServerStorage({ now: () => 1234 });
    const first = await storage.worlds.ensureExists(worldOpts("meadow", "Meadow"));
    expect(first.time_epoch_ms).toBe(1234);
    expect(first.time_override).toBeNull();
    const again = await storage.worlds.ensureExists({
      ...worldOpts("meadow", "Renamed"),
      building: "enabled",
    });
    expect(again.name).toBe("Meadow");
    expect(again.building).toBe(first.building);
    expect(await storage.worlds.list()).toHaveLength(1);
  });

  test("create reports a taken id or name instead of overwriting", async () => {
    const storage = new InMemoryGameServerStorage();
    const meadow: WorldDefinition = await storage.worlds.ensureExists(worldOpts("meadow", "Meadow"));
    expect(await storage.worlds.create(meadow)).toEqual({ taken: "id" });
    expect(await storage.worlds.create({ ...meadow, id: "other" })).toEqual({ taken: "name" });
    const created = await storage.worlds.create({ ...meadow, id: "other", name: "Other" });
    expect("created" in created && created.created.id).toBe("other");
  });

  test("a setting is written to one world, or to every world but the dungeons", async () => {
    const storage = new InMemoryGameServerStorage();
    const meadow = await storage.worlds.ensureExists(worldOpts("meadow"));
    await storage.dungeons.create({
      world: { ...meadow, id: "crypt", name: "Crypt" },
      dungeon: {
        dungeon_type_id: "old_crypt",
        return_world_id: "meadow",
        return_position: null,
        slain_spawn_ids: [],
        cleared: false,
      },
    });
    const changed = await storage.worlds.setBuilding({ building: "enabled" });
    expect(changed.map((world) => world.id)).toEqual(["meadow"]);
    expect((await storage.worlds.get("crypt"))?.building).toBe(meadow.building);
    // Naming a world reaches a dungeon too; an unknown world changes nothing
    expect(await storage.worlds.setBuilding({ world_id: "crypt", building: "enabled" })).toHaveLength(1);
    expect(await storage.worlds.setBuilding({ world_id: "nowhere", building: "enabled" })).toEqual([]);
    // Mob spawning has no such exception
    expect(await storage.worlds.setMobSpawning({ mob_spawning: "peaceful" })).toHaveLength(2);
  });

  test("setTimeOverride records a normalized phase", async () => {
    const storage = new InMemoryGameServerStorage();
    await storage.worlds.ensureExists(worldOpts("meadow"));
    const [world] = await storage.worlds.setTimeOverride({
      world_id: "meadow",
      daylight_cycle: 1.25,
      applied_at_ms: 99,
      applied_by_uid: OWNER,
    });
    expect(world?.time_override).toEqual({ phase: 0.25, applied_at_ms: 99, applied_by_uid: OWNER });
  });

  test("deleting a world drops its dungeon record and the spots characters had in it", async () => {
    const storage = new InMemoryGameServerStorage();
    const meadow = await storage.worlds.ensureExists(worldOpts("meadow"));
    await storage.dungeons.create({
      world: { ...meadow, id: "crypt", name: "Crypt" },
      dungeon: {
        dungeon_type_id: "old_crypt",
        return_world_id: "meadow",
        return_position: null,
        slain_spawn_ids: [],
        cleared: false,
      },
    });
    await storage.dungeons.saveProgress("crypt", { slain_spawn_ids: [1, 2], cleared: true });
    expect(await storage.dungeons.get("crypt")).toMatchObject({ slain_spawn_ids: [1, 2], cleared: true });
    const character = await storage.characters.create({
      owner_uid: OWNER,
      name: "Lorah",
      appearance: DefaultCharacterAppearance,
    });
    await storage.characterStates.save(character.character_id, stateIn("crypt"));

    expect((await storage.worlds.delete("crypt"))?.id).toBe("crypt");
    expect(await storage.worlds.delete("crypt")).toBeNull();
    expect(await storage.dungeons.get("crypt")).toBeNull();
    expect((await storage.dungeons.list()).size).toBe(0);
    expect((await storage.characterStates.get(character.character_id))?.location).toBeNull();
    // Progress for a dungeon since deleted is dropped
    await storage.dungeons.saveProgress("crypt", { slain_spawn_ids: [], cleared: false });
    expect(await storage.dungeons.get("crypt")).toBeNull();
  });
});

describe("InMemoryGameServerStorage characters", () => {
  test("names are unique, and only the owner changes or deletes a character", async () => {
    const storage = new InMemoryGameServerStorage({ createId: () => "22222222-2222-4222-8222-222222222222" });
    const lorah = await storage.characters.create({
      owner_uid: OWNER,
      name: "Lorah",
      appearance: DefaultCharacterAppearance,
    });
    expect(lorah.character_id).toBe("22222222-2222-4222-8222-222222222222");
    expect(
      storage.characters.create({ owner_uid: OWNER, name: "Lorah", appearance: DefaultCharacterAppearance }),
    ).rejects.toBeInstanceOf(CharacterNameTakenError);
    expect(await storage.characters.listForUser(OWNER)).toHaveLength(1);
    expect(await storage.characters.listForUser("someone-else")).toHaveLength(0);
    expect(
      await storage.characters.delete({ character_id: lorah.character_id, owner_uid: "someone-else" }),
    ).toBeNull();
    expect(
      await storage.characters.updateAppearance({
        character_id: lorah.character_id,
        owner_uid: OWNER,
        appearance: { ...DefaultCharacterAppearance, shirtColor: "#00ff00" },
      }),
    ).toMatchObject({ appearance: { shirtColor: "#00ff00" } });
  });

  test("finishing the tutorial happens once and starts the character afresh", async () => {
    const storage = new InMemoryGameServerStorage();
    const { character_id } = await storage.characters.create({
      owner_uid: OWNER,
      name: "Lorah",
      appearance: DefaultCharacterAppearance,
    });
    await storage.characterStates.save(character_id, stateIn("tutorial"));
    expect(await storage.characters.getTutorialStatus(character_id)).toBe("pending");
    expect(await storage.characters.finishTutorial(character_id, "completed")).toBe(true);
    expect(await storage.characters.getTutorialStatus(character_id)).toBe("completed");
    expect(await storage.characterStates.get(character_id)).toBeNull();
    expect(await storage.characters.finishTutorial(character_id, "skipped")).toBe(false);
    expect(await storage.characters.getTutorialStatus(character_id)).toBe("completed");
  });

  test("a deleted character keeps nothing, even from a late save", async () => {
    const storage = new InMemoryGameServerStorage();
    const { character_id } = await storage.characters.create({
      owner_uid: OWNER,
      name: "Lorah",
      appearance: DefaultCharacterAppearance,
    });
    await storage.characterStates.save(character_id, stateIn("meadow"));
    await storage.characters.delete({ character_id, owner_uid: OWNER });
    expect(await storage.characterStates.get(character_id)).toBeNull();
    await storage.characterStates.save(character_id, stateIn("meadow"));
    expect(await storage.characterStates.get(character_id)).toBeNull();
  });

  test("admins are whoever was ensured", async () => {
    const storage = new InMemoryGameServerStorage();
    expect(await storage.admins.isAdmin(OWNER)).toBe(false);
    await storage.admins.ensureExists({ uid: OWNER });
    await storage.admins.ensureExists({ uid: OWNER });
    expect(await storage.admins.list()).toEqual([OWNER]);
  });
});
