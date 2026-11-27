import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { createServer as createViteServer } from 'vite';
import { createInitialObelisks, createWorldMobs, isInsideSafeZone } from './src/data/worldData';
import { applyDamageToMob, resolvePkAttack } from './src/engine/gameLogic';
import { MobEntity, ObeliskId, ObeliskState } from './src/data/gameTypes';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ServerPlayer {
  id: string;
  name: string;
  ws: WebSocket;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: number;
  hp: number;
  maxHp: number;
  pow: number;
  atk: number;
  def: number;
  pen: number;
  evade: number;
  pvpEnabled: boolean;
  mounted: boolean;
  selectedMount: string;
  armorStyle: string;
  capeStyle: string | null;
  weaponKind: string | null;
  hasOffhand: boolean;
  actionState: 'idle' | 'walk' | 'attack' | 'mine';
  attackAnimUntil: number;
  deadUntil: number;
  lastHealSeq: number;
}

interface Room {
  id: string;
  hostId: string;
  players: Map<string, ServerPlayer>;
  mobs: MobEntity[];
  obelisks: ObeliskState[];
  lastTick: number;
}

const rooms = new Map<string, Room>();
let nextClientSeq = 1;
let nextChatSeq = 1;

function getOrCreateRoom(roomId: string, creatorId: string): Room {
  const cleanId = roomId.trim().slice(0, 24) || 'main';
  let room = rooms.get(cleanId);
  if (!room) {
    room = {
      id: cleanId,
      hostId: creatorId,
      players: new Map(),
      mobs: createWorldMobs(),
      obelisks: createInitialObelisks(),
      lastTick: Date.now(),
    };
    rooms.set(cleanId, room);
  }
  return room;
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: Room, payload: unknown, excludeId?: string): void {
  const serialized = JSON.stringify(payload);
  for (const [pid, p] of room.players.entries()) {
    if (excludeId && pid === excludeId) continue;
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(serialized);
    }
  }
}

function serializeRoomState(room: Room) {
  const now = Date.now();
  return {
    type: 'room:state',
    roomId: room.id,
    hostId: room.hostId,
    onlineCount: room.players.size,
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      x: p.x,
      y: p.y,
      vx: p.vx,
      vy: p.vy,
      dir: p.dir,
      hp: p.hp,
      maxHp: p.maxHp,
      pow: p.pow,
      atk: p.atk,
      def: p.def,
      pen: p.pen,
      evade: p.evade,
      pvpEnabled: p.pvpEnabled,
      mounted: p.mounted,
      selectedMount: p.selectedMount,
      armorStyle: p.armorStyle,
      capeStyle: p.capeStyle,
      weaponKind: p.weaponKind,
      hasOffhand: p.hasOffhand,
      actionState: p.actionState,
      attackAnimUntil: p.attackAnimUntil,
      lastUpdated: now,
    })),
    mobs: room.mobs.map((m) => ({
      id: m.id,
      kind: m.kind,
      name: m.name,
      hp: m.alive ? Math.max(0, m.hp) : 0,
      maxHp: m.maxHp,
      alive: Boolean(m.alive && m.hp > 0),
      respawnAt: m.respawnAt,
      x: m.x,
      y: m.y,
      isBoss: m.isBoss,
      obeliskId: m.obeliskId,
    })),
    obelisks: room.obelisks,
  };
}

function tickRooms(): void {
  const now = Date.now();
  for (const [roomId, room] of rooms.entries()) {
    if (room.players.size === 0) {
      rooms.delete(roomId);
      continue;
    }

    const dt = Math.min(0.25, (now - room.lastTick) / 1000);
    room.lastTick = now;

    // 1. Mob respawns & invariant enforcement
    for (let i = room.mobs.length - 1; i >= 0; i--) {
      const m = room.mobs[i];
      if (!m.alive || m.hp <= 0) {
        m.alive = false;
        m.hp = 0;
        if (m.isBoss && m.respawnAt > 0 && now >= m.respawnAt) {
          room.mobs.splice(i, 1);
        } else if (!m.isBoss && m.respawnAt > 0 && now >= m.respawnAt) {
          m.alive = true;
          m.hp = m.maxHp;
          m.x = m.spawnX;
          m.y = m.spawnY;
          m.respawnAt = 0;
        }
      }
    }

    // 2. Obelisk oasis timers
    for (const ob of room.obelisks) {
      if (ob.restored) {
        ob.oasisRemainingSec = Math.max(0, ob.oasisRemainingSec - dt);
        if (ob.oasisRemainingSec <= 0) {
          ob.restored = false;
          ob.sapDeposited = 0;
        }
      }
    }

    // 3. Player death auto-recovery safeguard
    for (const p of room.players.values()) {
      if (p.hp <= 0 && p.deadUntil > 0 && now >= p.deadUntil) {
        p.hp = p.maxHp;
        p.x = 0;
        p.y = 3;
        p.deadUntil = 0;
      }
    }

    broadcastRoom(room, serializeRoomState(room));
  }
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  wss.on('connection', (ws) => {
    const clientId = `p-${Date.now().toString(36)}-${nextClientSeq++}`;
    let currentRoom: Room | null = null;
    let currentPlayer: ServerPlayer | null = null;

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      const type = String(msg.type || '');
      const now = Date.now();

      if (type === 'join') {
        const roomId = String(msg.roomId || 'main').trim().slice(0, 24) || 'main';
        const playerName = String(msg.playerName || 'Soberano').trim().slice(0, 18) || 'Soberano';
        const room = getOrCreateRoom(roomId, clientId);
        if (room.players.size === 0) room.hostId = clientId;

        const player: ServerPlayer = {
          id: clientId,
          name: playerName,
          ws,
          x: Number(msg.x) || 0,
          y: Number(msg.y) || 3,
          vx: 0,
          vy: 0,
          dir: 1,
          hp: Math.max(1, Number(msg.hp) || 450),
          maxHp: Math.max(1, Number(msg.maxHp) || 450),
          pow: Number(msg.pow) || 500,
          atk: Number(msg.atk) || 40,
          def: Number(msg.def) || 20,
          pen: Number(msg.pen) || 5,
          evade: Number(msg.evade) || 4,
          pvpEnabled: Boolean(msg.pvpEnabled),
          mounted: Boolean(msg.mounted),
          selectedMount: String(msg.selectedMount || 'fire_drake'),
          armorStyle: String(msg.armorStyle || 'alchemist'),
          capeStyle: msg.capeStyle ? String(msg.capeStyle) : null,
          weaponKind: msg.weaponKind ? String(msg.weaponKind) : 'scimitar',
          hasOffhand: Boolean(msg.hasOffhand),
          actionState: 'idle',
          attackAnimUntil: 0,
          deadUntil: 0,
          lastHealSeq: 0,
        };

        room.players.set(clientId, player);
        currentRoom = room;
        currentPlayer = player;

        sendJson(ws, {
          type: 'joined',
          clientId,
          roomId: room.id,
          isHost: room.hostId === clientId,
        });
        broadcastRoom(room, serializeRoomState(room));
        return;
      }

      if (!currentRoom || !currentPlayer) return;

      if (type === 'player:sync') {
        currentPlayer.x = Number(msg.x) || 0;
        currentPlayer.y = Number(msg.y) || 0;
        currentPlayer.vx = Number(msg.vx) || 0;
        currentPlayer.vy = Number(msg.vy) || 0;
        currentPlayer.dir = Number(msg.dir) >= 0 ? 1 : -1;
        currentPlayer.maxHp = Math.max(1, Number(msg.maxHp) || currentPlayer.maxHp);
        // Only raise/sync HP from client on explicit heal/respawn events; never let stale sync overwrite recent server PK damage
        const healSeq = Number(msg.healSeq) || 0;
        if (healSeq > currentPlayer.lastHealSeq) {
          currentPlayer.lastHealSeq = healSeq;
          currentPlayer.hp = Math.max(1, Math.min(currentPlayer.maxHp, Number(msg.hp) || currentPlayer.maxHp));
          currentPlayer.deadUntil = 0;
        } else {
          currentPlayer.hp = Math.min(currentPlayer.hp, currentPlayer.maxHp);
        }
        currentPlayer.pow = Number(msg.pow) || currentPlayer.pow;
        currentPlayer.atk = Number(msg.atk) || currentPlayer.atk;
        currentPlayer.def = Number(msg.def) || currentPlayer.def;
        currentPlayer.pen = Number(msg.pen) || currentPlayer.pen;
        currentPlayer.evade = Number(msg.evade) || currentPlayer.evade;
        currentPlayer.pvpEnabled = isInsideSafeZone(currentPlayer.x, currentPlayer.y)
          ? false
          : Boolean(msg.pvpEnabled);
        currentPlayer.mounted = Boolean(msg.mounted);
        currentPlayer.selectedMount = String(msg.selectedMount || currentPlayer.selectedMount);
        currentPlayer.armorStyle = String(msg.armorStyle || currentPlayer.armorStyle);
        currentPlayer.capeStyle = msg.capeStyle ? String(msg.capeStyle) : null;
        currentPlayer.weaponKind = msg.weaponKind ? String(msg.weaponKind) : null;
        currentPlayer.hasOffhand = Boolean(msg.hasOffhand);
        currentPlayer.actionState = (msg.actionState as ServerPlayer['actionState']) || 'idle';
        if (msg.attackAnimUntil) {
          currentPlayer.attackAnimUntil = Number(msg.attackAnimUntil);
        }
        return;
      }

      if (type === 'mob:damage') {
        const mobId = String(msg.mobId || '');
        const rawDamage = Math.max(1, Number(msg.rawDamage) || 1);
        const pen = Number(msg.pen) || currentPlayer.pen;
        const isCrit = Boolean(msg.isCrit);
        const mob = currentRoom.mobs.find((m) => m.id === mobId);
        if (!mob) return;

        const outcome = applyDamageToMob(mob, rawDamage, pen, now);
        if (!outcome.hitApplied) return;

        broadcastRoom(currentRoom, {
          type: 'mob:damaged',
          mobId: mob.id,
          attackerId: currentPlayer.id,
          attackerName: currentPlayer.name,
          damage: outcome.damage,
          isCrit,
          hp: outcome.hpRemaining,
          maxHp: mob.maxHp,
          killed: outcome.killed,
          x: mob.x,
          y: mob.y,
          isBoss: mob.isBoss,
        });
        return;
      }

      if (type === 'pk:attack') {
        const targetId = String(msg.targetId || '');
        const rawDamage = Math.max(1, Number(msg.rawDamage) || 1);
        const isCrit = Boolean(msg.isCrit);
        const target = currentRoom.players.get(targetId);
        if (!target) return;

        const res = resolvePkAttack(currentPlayer, target, rawDamage, now);
        if (!res.valid) return;

        if (!res.evaded) {
          target.hp = res.targetHp;
          if (res.killed) {
            target.hp = 0;
            target.deadUntil = now + 2200;
          }
        }

        broadcastRoom(currentRoom, {
          type: 'pk:hit',
          attackerId: currentPlayer.id,
          attackerName: currentPlayer.name,
          targetId: target.id,
          targetName: target.name,
          damage: res.damage,
          evaded: res.evaded,
          isCrit,
          targetHp: res.targetHp,
          targetMaxHp: target.maxHp,
          killed: res.killed,
        });
        return;
      }

      if (type === 'obelisk:deposit') {
        const obId = String(msg.obeliskId || '') as ObeliskId;
        const amount = Math.max(1, Math.min(200, Number(msg.amount) || 0));
        const ob = currentRoom.obelisks.find((o) => o.id === obId);
        if (!ob || ob.restored) return;

        ob.sapDeposited = Math.min(ob.sapRequired, ob.sapDeposited + amount);
        let justRestored = false;
        if (ob.sapDeposited >= ob.sapRequired) {
          ob.restored = true;
          ob.oasisRemainingSec = 180;
          justRestored = true;

          const existingBoss = currentRoom.mobs.find((m) => m.isBoss && m.alive && m.obeliskId === ob.id);
          if (!existingBoss) {
            const isWyrm = ob.id === 'east' || ob.id === 'south';
            currentRoom.mobs.push({
              id: `boss-${ob.id}-${now.toString(36)}`,
              kind: isWyrm ? 'boss_wyrm' : 'boss_titan',
              name: isWyrm ? 'Serpe Cristalina do Oásis' : 'Colosso Solar Petrificado',
              x: ob.x + 7.5,
              y: ob.y + 1.5,
              spawnX: ob.x + 7.5,
              spawnY: ob.y + 1.5,
              hp: 1650,
              maxHp: 1650,
              atk: 64,
              def: 28,
              speed: 3.1,
              aggroRange: 18,
              attackRange: 3.4,
              alive: true,
              respawnAt: 0,
              isBoss: true,
              obeliskId: ob.id,
              dir: 1,
              attackCooldown: 0,
              telegraphTimer: 0,
              telegraphDuration: 0.6,
              hitFlashUntil: 0,
              deathStartedAt: 0,
              vx: 0,
              vy: 0,
            });
          }
        }

        broadcastRoom(currentRoom, {
          type: 'obelisk:updated',
          obelisks: currentRoom.obelisks,
          justRestored,
          obeliskId: ob.id,
          actorName: currentPlayer.name,
        });
        return;
      }

      if (type === 'chat:send') {
        const text = String(msg.text || '').trim().slice(0, 90);
        if (!text) return;
        const message = {
          id: `chat-${now.toString(36)}-${nextChatSeq++}`,
          senderId: currentPlayer.id,
          senderName: currentPlayer.name,
          text,
          ts: now,
          pvpEnabled: currentPlayer.pvpEnabled,
        };
        broadcastRoom(currentRoom, {
          type: 'chat:message',
          message,
        });
      }
    });

    ws.on('close', () => {
      if (currentRoom && currentPlayer) {
        currentRoom.players.delete(currentPlayer.id);
        if (currentRoom.hostId === currentPlayer.id) {
          const next = currentRoom.players.keys().next().value;
          currentRoom.hostId = next ?? '';
        }
        if (currentRoom.players.size === 0) {
          rooms.delete(currentRoom.id);
        } else {
          broadcastRoom(currentRoom, serializeRoomState(currentRoom));
        }
      }
    });
  });

  setInterval(tickRooms, 100);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Soberanos server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
