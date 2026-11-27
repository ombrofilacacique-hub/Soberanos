import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDamageToMob,
  computeMitigatedDamage,
  reconcileRoomMobs,
  resolvePkAttack,
  PkCombatant,
} from '../src/engine/gameLogic';
import {
  computeHeroStats,
  instantiateGear,
  resolveAlchemyReaction,
} from '../src/data/rpgConfig';
import { MobEntity, EquipSlot, GearItem } from '../src/data/gameTypes';

function makeMob(overrides: Partial<MobEntity> = {}): MobEntity {
  return {
    id: 'mob-1',
    kind: 'scarab',
    name: 'Besouro Escaravelho',
    x: 28,
    y: 4,
    spawnX: 28,
    spawnY: 4,
    hp: 100,
    maxHp: 100,
    atk: 12,
    def: 10,
    speed: 2.5,
    aggroRange: 9,
    attackRange: 1.8,
    alive: true,
    respawnAt: 0,
    isBoss: false,
    dir: 1,
    attackCooldown: 0,
    telegraphTimer: 0,
    telegraphDuration: 0.4,
    hitFlashUntil: 0,
    deathStartedAt: 0,
    vx: 0,
    vy: 0,
    ...overrides,
  };
}

function makeCombatant(overrides: Partial<PkCombatant> = {}): PkCombatant {
  return {
    id: 'p1',
    name: 'Soberano1',
    x: 32,
    y: 0,
    hp: 400,
    maxHp: 450,
    atk: 75,
    def: 25,
    pen: 15,
    evade: 5,
    pvpEnabled: true,
    ...overrides,
  };
}

test('applyDamageToMob reduces HP and kills mob cleanly when reaching 0 HP', () => {
  const mob = makeMob({ hp: 35, maxHp: 100, def: 10 });
  const outcome = applyDamageToMob(mob, 120, 20, 5000);

  assert.equal(outcome.hitApplied, true);
  assert.equal(outcome.killed, true);
  assert.equal(outcome.hpRemaining, 0);
  assert.equal(mob.hp, 0);
  assert.equal(mob.alive, false);
  assert.equal(mob.deathStartedAt, 5000);
  assert.ok(mob.respawnAt > 5000);

  // Subsequent hits on already dead mob are ignored
  const second = applyDamageToMob(mob, 120, 20, 5100);
  assert.equal(second.hitApplied, false);
  assert.equal(mob.alive, false);
  assert.equal(mob.hp, 0);
});

test('applyDamageToMob enforces invariant if a mob was ever left alive with 0 HP', () => {
  const buggedMob = makeMob({ hp: 0, alive: true });
  const outcome = applyDamageToMob(buggedMob, 50, 0, 9000);
  assert.equal(outcome.hitApplied, false);
  assert.equal(buggedMob.alive, false);
  assert.equal(buggedMob.hp, 0);
});

test('reconcileRoomMobs prevents 0 HP undead mobs and handles respawn cleanly', () => {
  const local = [makeMob({ id: 'mob-1', hp: 20, alive: true })];

  // Server sends 0 HP even if alive flag somehow drifted -> must mark dead locally
  reconcileRoomMobs(
    local,
    [
      {
        id: 'mob-1',
        hp: 0,
        maxHp: 100,
        alive: true,
        respawnAt: 15000,
        x: 28,
        y: 4,
        isBoss: false,
      },
    ],
    10000
  );
  assert.equal(local[0].alive, false);
  assert.equal(local[0].hp, 0);
  assert.equal(local[0].deathStartedAt, 10000);

  // Server respawns mob later -> restores HP and alive state
  reconcileRoomMobs(
    local,
    [
      {
        id: 'mob-1',
        hp: 100,
        maxHp: 100,
        alive: true,
        respawnAt: 0,
        x: 28,
        y: 4,
        isBoss: false,
      },
    ],
    22000
  );
  assert.equal(local[0].alive, true);
  assert.equal(local[0].hp, 100);
  assert.equal(local[0].deathStartedAt, 0);
});

test('resolvePkAttack blocks attacks inside Safe Zone or when PK is disabled', () => {
  const attackerSafe = makeCombatant({ id: 'p1', x: 0, y: 3, pvpEnabled: true });
  const targetOutside = makeCombatant({ id: 'p2', x: 32, y: 0, pvpEnabled: false });

  const safeRes = resolvePkAttack(attackerSafe, targetOutside, 80, 1000, 0.99);
  assert.equal(safeRes.valid, false);
  assert.equal(safeRes.reason, 'safe_zone');
  assert.equal(safeRes.targetHp, 400);

  const attackerNoPk = makeCombatant({ id: 'p1', x: 30, y: 0, pvpEnabled: false });
  const noPkRes = resolvePkAttack(attackerNoPk, targetOutside, 80, 1000, 0.99);
  assert.equal(noPkRes.valid, false);
  assert.equal(noPkRes.reason, 'attacker_pk_disabled');
});

test('resolvePkAttack deducts real HP and handles fatal PK hits outside Safe Zone', () => {
  const attacker = makeCombatant({ id: 'p1', x: 30, y: 0, pen: 20, pvpEnabled: true });
  const target = makeCombatant({ id: 'p2', x: 32, y: 0, hp: 140, def: 20, evade: 10, pvpEnabled: false });

  const hit = resolvePkAttack(attacker, target, 90, 2000, 0.9);
  assert.equal(hit.valid, true);
  assert.equal(hit.evaded, false);
  assert.ok(hit.damage > 0);
  assert.equal(hit.targetHp, 140 - hit.damage);
  assert.equal(hit.killed, false);

  // Fatal blow reduces HP to 0 and flags killed
  const damagedTarget = makeCombatant({ ...target, hp: hit.targetHp });
  const killHit = resolvePkAttack(attacker, damagedTarget, 220, 2500, 0.9);
  assert.equal(killHit.valid, true);
  assert.equal(killHit.targetHp, 0);
  assert.equal(killHit.killed, true);
});

test('computeMitigatedDamage and computeHeroStats enforce 2H offhand lock and alchemy bonuses', () => {
  assert.ok(computeMitigatedDamage(100, 50, 40) > computeMitigatedDamage(100, 0, 40));
  assert.equal(resolveAlchemyReaction('fire', 'wind'), 'ember_storm');
  assert.equal(resolveAlchemyReaction('water', 'earth'), 'petrifying_mud');

  const equipped: Record<EquipSlot, GearItem | null> = {
    weapon: instantiateGear('obsidian_greatsword', 2), // 2H weapon
    offhand: instantiateGear('sun_aegis', 0),
    helmet: null,
    chest: null,
    boots: null,
    cape: null,
    accessory1: null,
    accessory2: null,
  };

  const statsWith2H = computeHeroStats(equipped, 'ember_storm', 'none', false, 'fire_drake', 500);
  assert.equal(statsWith2H.offhandLockedBy2H, true);
  // Offhand DEF/HP must NOT be counted when 2H weapon is equipped
  assert.equal(statsWith2H.def, 10);
});
