// Roda DENTRO da pagina do jogo (injetado por lutar.mjs e chefes.mjs): o "cerebro" do robo de combate.
window.__robo = async () => {
  const g = __g, { newChar } = await import('/src/game/save.ts'), { ZONES, zoneAt, levelAt, BOSSES } = await import('/src/game/zones.ts'), { MOBS, BOSS, HEROES } = await import('/src/game/registry.ts');
  const DT = 1 / 30, hyp = Math.hypot, respirar = () => new Promise((r) => setTimeout(r, 0));
  let teles = [], tele0 = g.telegraph.bind(g);
  g.telegraph = (s, dur, then, o = {}) => { teles.push({ s, fim: g.time + dur, owner: o.owner }); return tele0(s, dur, then, o); };
  let ev = null;
  g.bus.on('hit', ({ src, dst, dmg }) => { if (!ev) return; if (dst === g.player?.a) { ev.dano += dmg / dst.hpMax; } else if (dst.kind === 'mob') { const d = dst.data; d.t0 ??= g.time; d.golpes = (d.golpes ?? 0) + 1; } });
  g.bus.on('kill', ({ dst }) => { if (!ev) return; if (dst === g.player.a) ev.mortes++; else if (dst.def_ && !dst.data.summon) { const t = dst.def_.tier ?? 'chefe'; (ev.abates[t] ??= []).push([g.time - (dst.data.t0 ?? g.time), dst.data.golpes ?? 0]); if (dst.data.pack !== undefined) { const k = (ev.bandos[dst.data.pack] ??= [dst.data.t0 ?? g.time, g.time, 0]); k[0] = Math.min(k[0], dst.data.t0 ?? g.time); k[1] = g.time; k[2]++; } } });

  /** caminho em grade de 1 m quando nao ha linha reta */
  function rumo(a, t) {
    const dx = t.x - a.x, dz = t.z - a.z, d = hyp(dx, dz) || 1; if (g.col.los(a.x, a.z, t.x, t.z)) return [dx / d, dz / d];
    const N = 100, ox = a.x - N / 2 - 0.5, oz = a.z - N / 2 - 0.5, prev = new Int32Array(N * N).fill(-1), c0 = (N / 2) * N + N / 2, q = [c0]; prev[c0] = c0; let fim = -1, md = 1e9;
    for (let h = 0; h < q.length; h++) { const i = q[h] % N, j = (q[h] / N) | 0, e = hyp(ox + i + 0.5 - t.x, oz + j + 0.5 - t.z); if (e < md) { md = e; fim = q[h]; if (e < 2) break; } for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + u, y = j + v, k = y * N + x; if (x < 0 || y < 0 || x >= N || y >= N || prev[k] >= 0) continue; prev[k] = q[h]; if (!g.col.cellBlocked(ox + x + 0.5, oz + y + 0.5, 0.55)) q.push(k); } }
    if (fim === c0) return null;  const cam = []; for (let k = fim; k !== c0; k = prev[k]) cam.push(k); const k = cam[Math.max(0, cam.length - 3)] ?? fim, x = ox + (k % N) + 0.5 - a.x, z = oz + ((k / N) | 0) + 0.5 - a.z, l = hyp(x, z) || 1; return [x / l, z / l];
  }
  const st = { segura: {}, dodge: 0 };
  /** decide um quadro de entrada contra o alvo */
  function pensar(alvo) {
    const P = g.player, a = P.a, keys = new Set(), bot = { mx: 0, mz: 0, aim: { x: a.x, z: a.z + 1 }, keys }; P.bot = bot;
    if (a.dead) return;
    teles = teles.filter((t) => t.fim > g.time && !t.owner?.dead);
    const perigo = !window.__semEsquiva && teles.find((t) => t.fim - g.time < 0.45 && g.inShape(t.s, a.x, a.z, a.r));
    if (alvo) bot.aim = { x: alvo.x, z: alvo.z };
    if (perigo) { // sai da area: testa 12 direcoes e pega a primeira fora e sem parede
      const base = Math.atan2(a.x - perigo.s.x, a.z - perigo.s.z); let dir = [Math.sin(base), Math.cos(base)];
      for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.14]) { const x = Math.sin(base + off), z = Math.cos(base + off); if (!g.inShape(perigo.s, a.x + x * 4, a.z + z * 4, a.r) && g.col.free(a.x + x * 3, a.z + z * 3, 0.4)) { dir = [x, z]; break; } }
      bot.mx = dir[0]; bot.mz = dir[1]; if (P.dashes > 0 && P.dashT <= 0 && perigo.fim - g.time < 0.3) keys.add('ShiftLeft'); return;
    }
    if (a.hp < a.hpMax * 0.4 && g.save.potions > 0 && P.potionCd <= 0) keys.add('1');
    if (!alvo) return;
    const d = hyp(alvo.x - a.x, alvo.z - a.z) - alvo.r, longe = g.hero.id !== 'guerreiro', alcance = longe ? 8 : 1.8, ve = g.col.los(a.x, a.z, alvo.x, alvo.z);
    if (d > alcance || !ve) { const r = rumo(a, alvo); if (r) { bot.mx = r[0]; bot.mz = r[1]; } }
    else if (longe && d < 3.5) { const x = (a.x - alvo.x) / (d + alvo.r), z = (a.z - alvo.z) / (d + alvo.r); if (g.col.free(a.x + x * 2, a.z + z * 2, 0.4)) { bot.mx = x; bot.mz = z; } }
    if (ve && d < (longe ? 12 : 4)) {
      for (const k in st.segura) if (st.segura[k] > g.time) keys.add(k);
      if (P.lockT <= 0 && !Object.values(st.segura).some((t) => t > g.time)) {
        const prontas = g.hero.skills.filter((s) => s.key !== 'RMB' && P.canCast(s) && true);
        const s = prontas.find((s) => d <= Math.max(3.5, s.range)); if (s) { keys.add(s.key); st.segura[s.key] = g.time + 0.7; st.usadas?.add(g.hero.id + ':' + s.key); }
      }
      if (d < (longe ? 11 : 2.4)) keys.add('RMB');
    }
  }
  function equipar(cls, lv) {
    const c = newChar(cls, 'Robo'); c.level = lv; c.potions = 30; c.skillPts = 0; c.quest = { id: 'fim', step: 0, n: 0 }; return c;
  }
  async function entrar(cls, lv, x, z) {
    const c = equipar(cls, lv); c.pos = { x, z }; await __enter(c); teles = []; st.segura = {};
    if (g.loot) { for (const slot of ['arma', 'elmo', 'peito', 'luvas', 'botas', 'amuleto']) c.equip[slot] = g.loot.make(lv, { slot, rarity: lv < 8 ? 0 : lv < 20 ? 1 : 2, cls }); g.refreshStats(true); }
    g.spawner.enabled = true; __step(DT, 3); return c;
  }
  /** passos com pausas para os workers entregarem os blocos */
  async function passo(n = 1) { for (let i = 0; i < n; i++) __step(DT); await respirar(); }
  function pontos(z) {
    const out = [], city = g.city; for (let i = 7; i < city.roadCount && out.length < 4000; i += 3) { const r = city.road(i); if (r.cls > 2) continue; const x = r.pts[0], zz = r.pts[1], d = hyp(x - z.seeds[0][0], zz - z.seeds[0][1]); if (d < 250 || d > 850 || zoneAt(x, zz).id !== z.id || g.spawner.safe(x, zz, 30) || city.tooDeep(x, zz)) continue; out.push([x, zz]); }
    const sel = []; for (let k = 0; k < out.length && sel.length < 8; k++) { const p = out[(k * 131) % out.length]; if (sel.every((q) => hyp(q[0] - p[0], q[1] - p[1]) > 130)) sel.push(p); } return sel;
  }
  const censo = () => ({ atores: g.actors.filter((a) => a.kind !== 'npc').length, projeteis: g.projectiles.length, roteiros: g.scripts.length, cena: g.stage.scene.children.length, interacoes: g.interacts.length });

  return {
    ZONES, BOSSES, MOBS, BOSS, HEROES,
    async lutar(cls, zid, seg) {
      const Z = ZONES.find((q) => q.id === zid), lv = Math.round((Z.lv[0] + Z.lv[1]) / 2), P = pontos(Z), problemas = {}, nota = (k, ex) => { const p = (problemas[k] ??= { n: 0, ex }); p.n++; };
      if (!P.length) return { cls, zona: zid, erro: 'sem pontos' };
      await entrar(cls, lv, P[0][0], P[0][1]); await passo(30);
      // censo inicial: sem mobs
      g.spawner.enabled = false; g.spawner.clear(); for (let i = 0; i < 6; i++) await passo(30); const antes = censo(); g.spawner.enabled = true;
      ev = { dano: 0, mortes: 0, abates: {}, bandos: {} }; st.usadas = new Set(); const t0 = g.time, vivos = new Map(); let k = 0, ocioso = 0, alvo = null, alvoT = 0, hpMin = 1, renasceu = 0, q = 0; const ignorar = new Set();
      const resta = () => g.time - t0 < seg;
      while (resta()) {
        const a = g.player.a;
        if (a.dead) { for (let i = 0; i < 60; i++) __step(DT); g.respawn(); if (g.player.a.dead || g.player.a.hp <= 0) nota('renascer falhou'); renasceu++; g.teleport(...P[++k % P.length]); await passo(3); continue; }
        if (!alvo || alvo.dead || !g.actors.includes(alvo) || g.time - alvoT > 1) { let b = null, d = 75; for (const m of g.actors) if (m.kind === 'mob' && !m.dead && !ignorar.has(m.id)) { const e = hyp(m.x - a.x, m.z - a.z) - (m.data.state === 'fight' ? 20 : 0) + (g.col.los(a.x, a.z, m.x, m.z) ? 0 : 30); if (e < d) { d = e; b = m; } } alvo = b; alvoT = g.time; }
        if (alvo && hyp(alvo.x - a.x, alvo.z - a.z) < 20) alvo.data.visto ??= g.time;
        if (alvo && g.time - (alvo.data.t0 ?? alvo.data.visto) > (alvo.data.t0 ? 40 : 15)) { ignorar.add(alvo.id); nota(alvo.data.t0 ? 'alvo não morre em 40 s' : 'alvo não alcançado em 15 s', `${alvo.def_.id} ${alvo.x.toFixed(0)},${alvo.z.toFixed(0)} visão ${g.col.los(a.x, a.z, alvo.x, alvo.z)}`); alvo = null; }
        ocioso = alvo ? 0 : ocioso + 1; if (ocioso > 45) { g.teleport(...P[++k % P.length]); ocioso = 0; }
        pensar(alvo); __step(DT); hpMin = Math.min(hpMin, g.player.a.hp / g.player.a.hpMax);
        if (++q % 15 === 0) { // meio segundo: verificacoes
          await respirar(); const me = g.player.a;
          for (const m of g.actors) {
            if (m.kind === 'npc') continue; const id = m.def_?.id ?? 'herói';
            if (![m.x, m.y, m.z, m.hp, m.yaw, m.lift].every(Number.isFinite)) nota('NaN em ator', id);
            if (m.dead) continue;
            if (g.col.inBuilding(m.x, m.z)) nota('dentro de prédio', `${id} ${m.x.toFixed(1)},${m.z.toFixed(1)}`);
            if (g.city.tooDeep(m.x, m.z)) nota('na água funda', `${id} ${m.x.toFixed(1)},${m.z.toFixed(1)}`);
            if (m.kind === 'mob' && m.data.state === 'fight') {
              const d = hyp(m.x - me.x, m.z - me.z), alc = Math.max(...m.def_.attacks.map((t) => t.range)) + m.r + me.r + 1, v = vivos.get(m.id);
              if (d < alc || !v || hyp(m.x - v.x, m.z - v.z) > 1 || m.data.busy > 0 || g.has(m, 'stun') || g.has(m, 'freeze') || g.has(m, 'slow')) vivos.set(m.id, { x: m.x, z: m.z, t: g.time });
              else if (g.time - v.t > 5) { nota('mob preso perseguindo', `${id} em ${m.x.toFixed(1)},${m.z.toFixed(1)} (herói ${me.x.toFixed(1)},${me.z.toFixed(1)}, fluxo ${g.flow.steps(m.x, m.z)}, visao ${g.col.los(m.x, m.z, me.x, me.z)}, r ${m.r})`); vivos.set(m.id, { x: m.x, z: m.z, t: g.time }); }
            } else vivos.delete(m.id);
          }
          if (g.projectiles.length > 120) nota('projéteis acumulando', g.projectiles.length); if (g.scripts.length > 250) nota('roteiros acumulando', g.scripts.length);
        }
      }
      const dur = g.time - t0; g.player.bot = { mx: 0, mz: 0, keys: new Set() };
      // morte forcada
      if (g.player.a.dead) g.respawn(); g.player.a.statuses = []; const e = ev; ev = null; g.damage({ ...g.player.a, team: 1, atk: 1e7, statuses: [], data: {} }, g.player.a, { mult: 1, noFx: true }); const morreu = g.player.a.dead; await passo(60); g.respawn(); await passo(3); if (!morreu || g.player.a.dead) nota('morte/renascer falhou');
      g.spawner.enabled = false; g.teleport(P[0][0], P[0][1]); g.spawner.clear(); for (let i = 0; i < 12; i++) await passo(30); const depois = censo();
      for (const c in antes) if (depois[c] > antes[c] + (c === 'cena' ? 4 : c === 'roteiros' ? 1 : 0)) nota('vazamento: ' + c, `${antes[c]} -> ${depois[c]}`);
      const media = (L) => (L.length ? +(L.reduce((s, v) => s + v, 0) / L.length).toFixed(1) : null), ab = Object.values(e.abates).flat(), comuns = [...(e.abates.fraco ?? []), ...(e.abates.normal ?? [])], el = e.abates.elite ?? [], bandos = Object.values(e.bandos).filter((b) => b[2] >= 3);
      return { cls, zona: zid, nivel: lv, seg: Math.round(dur), abates: ab.length, ttkComum: media(comuns.map((x) => x[0])), golpesComum: media(comuns.map((x) => x[1])), ttkElite: media(el.map((x) => x[0])), elites: el.length, bando: media(bandos.map((b) => b[1] - b[0])), danoPorMin: Math.round((e.dano / dur) * 6000), hpMin: Math.round(hpMin * 100), mortes: e.mortes, teclas: st.usadas.size, problemas };
    },
    async chefe(cls, id, limite) {
      const b = BOSSES.find((q) => q.id === id); if (!BOSS[id]) return { cls, chefe: id, ausente: true };
      await entrar(cls, b.lv, b.x, b.z + 14); g.spawner.enabled = false; g.spawner.clear(); await passo(60); const antes = censo(), padroes = {}, problemas = {}, nota = (k, ex) => { const p = (problemas[k] ??= { n: 0, ex }); p.n++; };
      const it = g.interacts.find((i) => i.id === 'selo_' + id); if (!it) return { cls, chefe: id, erro: 'selo não apareceu' };
      g.player.a.x = b.x; g.player.a.z = b.z + 9; ev = { dano: 0, mortes: 0, abates: {}, bandos: {} }; st.usadas = new Set(); it.use(); const boss = g.boss.active; if (!boss) return { cls, chefe: id, erro: 'não nasceu' };
      const offs = [g.bus.on('bossStagger', () => (padroes.quebras = (padroes.quebras ?? 0) + 1)), g.bus.on('bossCounter', ({ ok }) => (padroes[ok ? 'contraOk' : 'contraPerdido'] = (padroes[ok ? 'contraOk' : 'contraPerdido'] ?? 0) + 1))];
      const tel = g.telegraph; g.telegraph = (s, dur, then, o) => { if (o?.owner === boss) { const k = `${s.kind} ${(s.r ?? s.len).toFixed(0)}m ${dur.toFixed(1)}s`; padroes[k] = (padroes[k] ?? 0) + 1; } return tel(s, dur, then, o); };
      const t0 = g.time; let q = 0, hpMin = 1, venceu = false, anuncio = '';
      while (g.time - t0 < limite) {
        if (boss.dead) { venceu = true; break; } if (g.player.a.dead) break;
        let alvo = boss; for (const m of g.actors) if (m.kind === 'mob' && !m.dead && hyp(m.x - g.player.a.x, m.z - g.player.a.z) < 3) alvo = m;
        if (window.__log && q % 300 === 0) console.log('LOG ' + JSON.stringify({ h: [a.x | 0, a.z | 0], alvo: alvo && [alvo.def_.id, alvo.x | 0, alvo.z | 0, alvo.data.state], mobs: g.actors.filter((m) => m.kind === 'mob').length, rumo: alvo && rumo(a, alvo), bot: [g.player.bot?.mx, g.player.bot?.mz] }));
        { const l = g.actors.find((m) => !m.dead && m.def_?.id === 'cuca_lampiao'); if (l) alvo = l; } pensar(alvo); __step(DT); hpMin = Math.min(hpMin, g.player.a.hp / g.player.a.hpMax);
        if (g.boss.mech && g.boss.mech.text !== anuncio) { anuncio = g.boss.mech.text; padroes['mecânica: ' + anuncio] = (padroes['mecânica: ' + anuncio] ?? 0) + 1; }
        if (++q % 15 === 0) { await respirar(); for (const m of g.actors) if (m.kind !== 'npc') { if (![m.x, m.y, m.z, m.hp, m.lift].every(Number.isFinite)) nota('NaN', m.name); if (!m.dead && g.col.inBuilding(m.x, m.z)) nota('dentro de prédio', m.name); if (!m.dead && g.city.tooDeep(m.x, m.z)) nota('na água funda', m.name); } if (hyp(boss.x - b.x, boss.z - b.z) > (BOSS[id].arena ?? 20) + 3) nota('chefe fora da arena'); }
      }
      g.telegraph = tel; offs.forEach((f) => typeof f === 'function' && f()); const res = { cls, chefe: id, nivel: b.lv, venceu, seg: Math.round(g.time - t0), vidaChefe: Math.round((100 * Math.max(0, boss.hp)) / boss.hpMax), mortes: g.player.a.dead ? 1 : 0, danoPorMin: Math.round((ev.dano / Math.max(1, g.time - t0)) * 6000), hpMin: Math.round(hpMin * 100), padroes, problemas }; ev = null;
      g.player.bot = { mx: 0, mz: 0, keys: new Set() }; if (g.player.a.dead) { await passo(30); g.respawn(); } else if (g.boss.active) g.boss.end(false);
      for (let i = 0; i < 14; i++) await passo(30); g.teleport(b.x, b.z + 14); g.spawner.clear(); await passo(60); const depois = censo(); if (g.col.arena) nota('arena não foi solta'); for (const c of ['atores', 'projeteis', 'roteiros']) if (depois[c] > antes[c]) nota('vazamento: ' + c, `${antes[c]} -> ${depois[c]}`); if (depois.cena > antes.cena + 6) nota('vazamento: cena', `${antes.cena} -> ${depois.cena}`);
      return res;
    },
  };
};
