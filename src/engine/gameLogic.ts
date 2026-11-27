import { MobEntity } from '../data/gameTypes';
import { isInsideSafeZone } from '../data/worldData';

export interface MobDamageOutcome {
  hitApplied: boolean;
  damage: number;
  killed: boolean;
  hpRemaining: number;
}

export interface PkCombatant {
  id: string;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  pen: number;
  evade: number;
  pvpEnabled: boolean;
  deadUntil?: number;
}

export interface PkResolution {
  valid: boolean;
  reason?: string;
  damage: number;
  evaded: boolean;
  targetHp: number;
  killed: boolean;
}

export function computeMitigatedDamage(
  rawDamage: number,
  attackerPen: number,
  defenderDef: number
): number {
  const effectiveDef = Math.max(0, defenderDef * (1 - Math.min(80, Math.max(0, attackerPen)) / 100));
  const mitigation = 100 / (100 + effectiveDef * 1.15);
  return Math.max(1, Math.round(rawDamage * mitigation));
}

export function applyDamageToMob(
  mob: MobEntity,
  rawDamage: number,
  attackerPen: number,
  nowMs: number
): MobDamageOutcome {
  if (!mob.alive || mob.hp <= 0) {
    // Defensive invariant: never leave an alive mob at <= 0 HP
    mob.hp = 0;
    mob.alive = false;
    return { hitApplied: false, damage: 0, killed: false, hpRemaining: 0 };
  }

  const damage = computeMitigatedDamage(rawDamage, attackerPen, mob.def);
  mob.hp = Math.max(0, mob.hp - damage);
  mob.hitFlashUntil = nowMs + 110;

  if (mob.hp <= 0) {
    mob.hp = 0;
    mob.alive = false;
    mob.deathStartedAt = nowMs;
    mob.telegraphTimer = 0;
    mob.respawnAt = nowMs + (mob.isBoss ? 45000 : 12000);
    return { hitApplied: true, damage, killed: true, hpRemaining: 0 };
  }

  return { hitApplied: true, damage, killed: false, hpRemaining: mob.hp };
}

export interface ServerMobState {
  id: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnAt: number;
  x: number;
  y: number;
  isBoss: boolean;
  obeliskId?: string;
  kind?: MobEntity['kind'];
  name?: string;
}

export function reconcileRoomMobs(
  localMobs: MobEntity[],
  serverMobs: ServerMobState[],
  nowMs: number
): MobEntity[] {
  const byId = new Map<string, MobEntity>();
  for (const m of localMobs) {
    byId.set(m.id, m);
  }

  for (const sm of serverMobs) {
    const local = byId.get(sm.id);
    const shouldBeAlive = Boolean(sm.alive && sm.hp > 0);
    if (local) {
      const wasAlive = local.alive;
      local.hp = shouldBeAlive ? Math.min(local.maxHp, sm.hp) : 0;
      local.maxHp = sm.maxHp;
      local.alive = shouldBeAlive;
      local.respawnAt = sm.respawnAt;

      if (wasAlive && !shouldBeAlive) {
        local.deathStartedAt = nowMs;
        local.telegraphTimer = 0;
      } else if (!wasAlive && shouldBeAlive) {
        local.x = sm.x;
        local.y = sm.y;
        local.deathStartedAt = 0;
        local.telegraphTimer = 0;
      }
    } else if (sm.isBoss && shouldBeAlive && sm.kind && sm.name) {
      const created: MobEntity = {
        id: sm.id,
        kind: sm.kind,
        name: sm.name,
        x: sm.x,
        y: sm.y,
        spawnX: sm.x,
        spawnY: sm.y,
        hp: sm.hp,
        maxHp: sm.maxHp,
        atk: 68,
        def: 30,
        speed: 3.1,
        aggroRange: 18,
        attackRange: 3.4,
        alive: true,
        respawnAt: 0,
        isBoss: true,
        obeliskId: sm.obeliskId as MobEntity['obeliskId'],
        dir: 1,
        attackCooldown: 0,
        telegraphTimer: 0,
        telegraphDuration: 0.6,
        hitFlashUntil: 0,
        deathStartedAt: 0,
        vx: 0,
        vy: 0,
      };
      localMobs.push(created);
      byId.set(created.id, created);
    }
  }

  // Final defensive pass: no mob may remain alive with hp <= 0
  for (const m of localMobs) {
    if (m.alive && m.hp <= 0) {
      m.hp = 0;
      m.alive = false;
      if (!m.deathStartedAt) m.deathStartedAt = nowMs;
    }
  }

  return localMobs;
}

export function resolvePkAttack(
  attacker: PkCombatant,
  target: PkCombatant,
  rawDamage: number,
  nowMs: number,
  evadeRoll = Math.random()
): PkResolution {
  if (attacker.id === target.id) {
    return { valid: false, reason: 'self_target', damage: 0, evaded: false, targetHp: target.hp, killed: false };
  }
  if (!attacker.pvpEnabled) {
    return { valid: false, reason: 'attacker_pk_disabled', damage: 0, evaded: false, targetHp: target.hp, killed: false };
  }
  if (isInsideSafeZone(attacker.x, attacker.y) || isInsideSafeZone(target.x, target.y)) {
    return { valid: false, reason: 'safe_zone', damage: 0, evaded: false, targetHp: target.hp, killed: false };
  }
  if ((target.deadUntil && nowMs < target.deadUntil) || target.hp <= 0) {
    return { valid: false, reason: 'target_dead', damage: 0, evaded: false, targetHp: 0, killed: false };
  }

  const evadeProb = Math.min(0.35, Math.max(0, target.evade) / 100);
  if (evadeRoll < evadeProb) {
    return { valid: true, damage: 0, evaded: true, targetHp: target.hp, killed: false };
  }

  const dmg = computeMitigatedDamage(rawDamage, attacker.pen, target.def);
  const nextHp = Math.max(0, target.hp - dmg);
  const killed = nextHp <= 0;

  return {
    valid: true,
    damage: dmg,
    evaded: false,
    targetHp: nextHp,
    killed,
  };
}
