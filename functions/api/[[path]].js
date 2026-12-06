const SUPABASE_API = 'https://sivwqhfipbxzxupavanf.supabase.co/functions/v1/memora-api';
const SUPABASE_KEY = 'sb_publishable_K2i6fNm4KRn6BwsA2wx5qQ_aML3o0Yk';
const allowedOrigins = new Set(['https://sadoviy.github.io']);

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const normalizeUser = user => user && typeof user.username === 'string'
  ? { ...user, usernameKey: user.username.toLocaleLowerCase('ru') }
  : null;

async function identify(request) {
  const token = request.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return null;
  try {
    const response = await fetch(`${SUPABASE_API}/api/account`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return null;
    return normalizeUser((await response.json()).user);
  } catch {
    return null;
  }
}

function safePath(value) {
  return Array.isArray(value) && value.length >= 1 && value.length <= 4
    && value.every(part => typeof part === 'string' && part.trim() && part.length <= 150)
    ? value.map(part => part.trim()) : null;
}

function sanitizeSet(input) {
  if (!input || typeof input !== 'object' || typeof input.title !== 'string'
      || !input.title.trim() || !Array.isArray(input.cards)
      || input.cards.length < 2 || input.cards.length > 1000) {
    throw new Error('В наборе нужны название и от 2 до 1000 карточек');
  }
  const cards = input.cards.map(card => {
    if (typeof card?.front !== 'string' || typeof card?.back !== 'string'
        || !card.front.trim() || !card.back.trim()) {
      throw new Error('Проверь, чтобы у каждой карточки были вопрос и ответ');
    }
    return {
      id: String(card.id || crypto.randomUUID()).slice(0, 100),
      front: card.front.trim().slice(0, 1000),
      back: card.back.trim().slice(0, 2000),
    };
  });
  const raw = input.settings && typeof input.settings === 'object' ? input.settings : {};
  const settings = {};
  for (const [key, min, max] of [['radius', 0, 40], ['fontSize', 20, 48], ['testCount', 1, 100], ['repeats', 1, 5]]) {
    if (Number.isFinite(raw[key])) settings[key] = Math.max(min, Math.min(max, Number(raw[key])));
  }
  for (const key of ['shuffle', 'motion']) if (typeof raw[key] === 'boolean') settings[key] = raw[key];
  const allowed = {
    font: ['Manrope', 'system', 'Georgia'], direction: ['front', 'back'],
    testType: ['choice', 'write', 'mixed'], learnType: ['choice', 'write'],
    cardGradient: ['garnet', 'wine', 'charcoal'],
  };
  for (const [key, values] of Object.entries(allowed)) if (values.includes(raw[key])) settings[key] = raw[key];
  const cover = String(raw.coverImage || '');
  if (/^assets\/cover-(ecosystems|genetics|human-body)\.png$/.test(cover)
      || (cover.length <= 800000 && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(cover))) settings.coverImage = cover;
  return {
    id: String(input.id || crypto.randomUUID()).slice(0, 100),
    sourceId: String(input.sourceId || input.id || '').slice(0, 150),
    libraryPath: safePath(input.libraryPath), title: input.title.trim().slice(0, 100),
    description: String(input.description || '').trim().slice(0, 500),
    subject: String(input.subject || 'Другое').slice(0, 50), icon: String(input.icon || '✧').slice(0, 4),
    tint: '#261416', cards, settings,
  };
}

function sanitizeStructure(input) {
  if (!input || typeof input !== 'object') throw new Error('Неверная структура');
  const path = safePath(input.path);
  if (!path || path.length > 2) throw new Error('Публиковать можно класс или предмет');
  const folders = [...new Map((Array.isArray(input.folders) ? input.folders : [])
    .map(safePath).filter(folder => folder && path.every((part, i) => folder[i] === part))
    .map(folder => [JSON.stringify(folder), folder])).values()];
  const rows = Array.isArray(input.sets) ? input.sets : [];
  if (rows.length > 3000) throw new Error('В структуре слишком много наборов');
  let total = 0;
  const sets = rows.map(row => {
    const set = sanitizeSet(row?.set || row);
    const setPath = safePath(set.libraryPath);
    if (!setPath || setPath.length !== 4 || !path.every((part, i) => setPath[i] === part)) {
      throw new Error('У набора не указан путь внутри выбранной структуры');
    }
    set.libraryPath = setPath;
    total += set.cards.length;
    if (total > 15000) throw new Error('В структуре слишком много карточек для одной публикации');
    return { sourceId: String(row?.sourceId || row?.set?.id || row?.id || set.id).slice(0, 150), set };
  });
  const avatars = {};
  if (input.avatars && typeof input.avatars === 'object') {
    for (const [key, id] of Object.entries(input.avatars)) {
      try {
        const folder = safePath(JSON.parse(key));
        if (folder && path.every((part, i) => folder[i] === part)
            && ['shelf', 'leaf', 'dna', 'sigma', 'cell', 'star', 'classroom'].includes(id)) avatars[JSON.stringify(folder)] = id;
      } catch { /* ignore malformed avatar keys */ }
    }
  }
  return { title: String(input.title || path.at(-1)).trim().slice(0, 120), path, folders, avatars, sets };
}

function presentSet(row, user) {
  const mine = user?.usernameKey === row.owner_key;
  const set = JSON.parse(row.set_json);
  return {
    id: row.id, sourceSetId: mine ? row.source_set_id : null, title: set.title,
    author: row.author, authorRole: row.author_role, role: row.target_role,
    modes: JSON.parse(row.modes_json), publishedAt: row.published_at, mine,
    set: { ...set, id: `public:${row.id}` },
  };
}

function presentStructure(row, user) {
  const structure = JSON.parse(row.structure_json);
  return {
    id: row.id, title: structure.title, author: row.author, role: row.target_role,
    mine: user?.usernameKey === row.owner_key, version: row.version, updatedAt: row.updated_at,
    path: structure.path, folders: structure.folders, avatars: structure.avatars,
    sets: structure.sets.map(item => ({ sourceId: item.sourceId, set: item.set })),
  };
}

async function bodyJson(request) {
  const text = await request.text();
  if (text.length > 15 * 1024 * 1024) throw new Error('Слишком большой запрос');
  try { return JSON.parse(text || '{}'); } catch { throw new Error('Неверный формат данных'); }
}

async function handleRequest({ request, env }) {
  const { pathname } = new URL(request.url);
  if (pathname === '/api/health' && request.method === 'GET') return json({ ok: true });
  if (!env.DB) return json({ error: 'База мастерской не подключена в Cloudflare' }, 503);
  const user = await identify(request);
  try {
    if (pathname === '/api/public-sets' && request.method === 'GET') {
      const { results = [] } = await env.DB.prepare('SELECT * FROM public_sets ORDER BY published_at DESC').all();
      return json({ sets: results.map(row => presentSet(row, user)) });
    }
    if (pathname === '/api/public-structures' && request.method === 'GET') {
      const { results = [] } = await env.DB.prepare('SELECT * FROM public_structures ORDER BY updated_at DESC').all();
      return json({ structures: results.map(row => presentStructure(row, user)) });
    }
    if (pathname === '/api/public-structures' && request.method === 'POST') {
      if (!user) return json({ error: 'Войди в аккаунт, чтобы публиковать структуру' }, 401);
      if (user.role !== 'teacher') return json({ error: 'Публиковать учебные структуры могут только преподаватели' }, 403);
      const body = await bodyJson(request), role = body.targetRole === 'teacher' ? 'teacher' : 'student';
      const structure = sanitizeStructure(body.structure), pathKey = JSON.stringify(structure.path);
      let existing = null;
      if (body.publicationId) {
        existing = await env.DB.prepare('SELECT * FROM public_structures WHERE id = ?').bind(String(body.publicationId)).first();
        if (existing && existing.owner_key !== user.usernameKey) return json({ error: 'Обновить публикацию может только её автор' }, 403);
      }
      if (!existing || existing.target_role !== role) existing = await env.DB.prepare('SELECT * FROM public_structures WHERE owner_key = ? AND path_key = ? AND target_role = ?').bind(user.usernameKey, pathKey, role).first();
      const id = existing?.id || crypto.randomUUID(), version = (existing?.version || 0) + 1, updatedAt = new Date().toISOString();
      await env.DB.prepare(`INSERT INTO public_structures (id, owner_key, author, target_role, version, updated_at, path_key, structure_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET author=excluded.author, target_role=excluded.target_role,
        version=excluded.version, updated_at=excluded.updated_at, path_key=excluded.path_key, structure_json=excluded.structure_json`)
        .bind(id, user.usernameKey, user.nickname || user.username, role, version, updatedAt, pathKey, JSON.stringify(structure)).run();
      const row = await env.DB.prepare('SELECT * FROM public_structures WHERE id = ?').bind(id).first();
      return json({ structure: presentStructure(row, user) }, 201);
    }
    const structureDelete = pathname.match(/^\/api\/public-structures\/([^/]+)$/);
    if (structureDelete && request.method === 'DELETE') {
      if (!user) return json({ error: 'Войди в аккаунт' }, 401);
      if (user.role !== 'teacher') return json({ error: 'Снимать структуру может только преподаватель' }, 403);
      const id = decodeURIComponent(structureDelete[1]);
      const row = await env.DB.prepare('SELECT owner_key FROM public_structures WHERE id = ?').bind(id).first();
      if (!row) return json({ error: 'Публикация структуры не найдена' }, 404);
      if (row.owner_key !== user.usernameKey) return json({ error: 'Снимать публикацию может только её автор' }, 403);
      await env.DB.prepare('DELETE FROM public_structures WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }
    if (pathname === '/api/public-sets' && request.method === 'POST') {
      if (!user) return json({ error: 'Войди в аккаунт, чтобы публиковать наборы' }, 401);
      const body = await bodyJson(request), modes = [...new Set((Array.isArray(body.modes) ? body.modes : []).filter(x => ['cards', 'learn', 'test'].includes(x)))];
      if (!modes.length) return json({ error: 'Выбери хотя бы один режим публикации' }, 400);
      const targetRole = user.role === 'teacher' && body.targetRole === 'student' ? 'student' : user.role === 'teacher' ? 'teacher' : 'student';
      const set = sanitizeSet(body.set);
      const existing = await env.DB.prepare('SELECT id FROM public_sets WHERE owner_key = ? AND source_set_id = ? AND target_role = ?').bind(user.usernameKey, set.id, targetRole).first();
      const id = existing?.id || crypto.randomUUID(), publishedAt = new Date().toISOString();
      await env.DB.prepare(`INSERT INTO public_sets (id, source_set_id, owner_key, author, author_role, target_role, modes_json, set_json, published_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET author=excluded.author, author_role=excluded.author_role,
        target_role=excluded.target_role, modes_json=excluded.modes_json, set_json=excluded.set_json, published_at=excluded.published_at`)
        .bind(id, set.id, user.usernameKey, user.nickname || user.username, user.role === 'teacher' ? 'teacher' : 'student', targetRole, JSON.stringify(modes), JSON.stringify(set), publishedAt).run();
      const row = await env.DB.prepare('SELECT * FROM public_sets WHERE id = ?').bind(id).first();
      return json({ set: presentSet(row, user) }, 201);
    }
    const setDelete = pathname.match(/^\/api\/public-sets\/([^/]+)$/);
    if (setDelete && request.method === 'DELETE') {
      if (!user) return json({ error: 'Войди в аккаунт' }, 401);
      const id = decodeURIComponent(setDelete[1]);
      const row = await env.DB.prepare('SELECT owner_key FROM public_sets WHERE id = ?').bind(id).first();
      if (!row) return json({ error: 'Публикация не найдена' }, 404);
      if (row.owner_key !== user.usernameKey) return json({ error: 'Снимать публикацию может только её автор' }, 403);
      await env.DB.prepare('DELETE FROM public_sets WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }
    return json({ error: 'Не найдено' }, 404);
  } catch (error) {
    return json({ error: error?.message || 'Не удалось обработать публикацию' }, 400);
  }
}



const corsHeaders = origin => new Headers({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '600',
  'Vary': 'Origin',
});

export async function onRequest(context) {
  const { request } = context;
  const origin = request.headers.get('Origin') || '';
  const trusted = allowedOrigins.has(origin);
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: trusted ? corsHeaders(origin) : undefined });
  }
  const response = await handleRequest(context);
  if (!trusted) return response;
  const headers = new Headers(response.headers);
  for (const [name, value] of corsHeaders(origin)) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
