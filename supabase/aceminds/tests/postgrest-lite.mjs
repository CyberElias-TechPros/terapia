// ============================================================
// A small stand-in for the two Supabase services the `cbt` function talks to, backed by
// the in-process test database (PGlite):
//
//   /rest/v1/<table>      the PostgREST subset that supabase-js sends for our queries
//   /rest/v1/rpc/<fn>     database functions
//   /auth/v1/user         "who is this token?"
//
// It exists so the function can be run for real in tests, against the real schema, without
// a Supabase project. It is NOT a general PostgREST: anything it does not understand is an
// HTTP 501 with the reason, so an unsupported query fails the test instead of passing by
// accident.
//
// Faithful where it matters to our code:
//   - at most 1,000 rows per response (Supabase's default), so paging is exercised
//   - embedded resources follow foreign keys, `!inner` and embedded filters restrict rows
//   - Postgres errors come back with their SQLSTATE in `code` (e.g. 23505)
//   - a user token runs as role `authenticated` with auth.uid() set, so row-level
//     security and function grants apply; the service key bypasses them
// ============================================================
import http from 'node:http'

const MAX_ROWS = 1000
const RESERVED = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'])

class Unsupported extends Error {}
class HttpError extends Error {
  constructor(status, body) {
    super(body.message)
    this.status = status
    this.body = body
  }
}

const ident = (name) => {
  if (!/^[a-z_][a-z0-9_]*$/i.test(name)) throw new Unsupported(`identifier: ${name}`)
  return `"${name}"`
}

/** Split on commas that are not inside brackets or quotes. */
function splitTop(text) {
  const out = []
  let depth = 0
  let quoted = false
  let cur = ''
  for (const ch of text) {
    if (ch === '"') quoted = !quoted
    if (!quoted && ch === '(') depth++
    if (!quoted && ch === ')') depth--
    if (!quoted && ch === ',' && depth === 0) {
      out.push(cur)
      cur = ''
    } else cur += ch
  }
  if (cur.trim()) out.push(cur)
  return out.map((s) => s.trim()).filter(Boolean)
}

function parseSelect(text) {
  return splitTop(text || '*').map((item) => {
    const embed = item.match(/^(?:(\w+):)?(\w+)((?:!\w+)*)\((.*)\)$/s)
    if (embed) {
      const flags = embed[3].split('!').filter(Boolean)
      return {
        kind: 'embed',
        alias: embed[1] ?? embed[2],
        rel: embed[2],
        inner: flags.includes('inner'),
        hint: flags.find((f) => f !== 'inner' && f !== 'left') ?? null,
        items: parseSelect(embed[4]),
      }
    }
    if (item === '*') return { kind: 'star' }
    const col = item.match(/^(?:(\w+):)?(\w+)$/)
    if (!col) throw new Unsupported(`select item: ${item}`)
    return { kind: 'col', alias: col[1] ?? col[2], name: col[2] }
  })
}

export async function createBackend(db) {
  // ---------- what the database looks like ----------
  const columns = new Map() // table -> Map(column -> cast type)
  const fks = [] // { child, childCol, parent, parentCol, name }
  async function introspect() {
    columns.clear()
    fks.length = 0
    const cols = await db.query(
      `select c.relname as t, a.attname as c, format_type(a.atttypid, null) as ty
       from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind in ('r', 'v') and a.attnum > 0 and not a.attisdropped`,
    )
    for (const r of cols.rows) {
      if (!columns.has(r.t)) columns.set(r.t, new Map())
      columns.get(r.t).set(r.c, r.ty)
    }
    const rel = await db.query(
      `select con.conname as name, c.relname as child, a.attname as child_col, p.relname as parent, pa.attname as parent_col
       from pg_constraint con
       join pg_class c on c.oid = con.conrelid join pg_namespace n on n.oid = c.relnamespace
       join pg_class p on p.oid = con.confrelid join pg_namespace pn on pn.oid = p.relnamespace
       join pg_attribute a on a.attrelid = con.conrelid and a.attnum = con.conkey[1]
       join pg_attribute pa on pa.attrelid = con.confrelid and pa.attnum = con.confkey[1]
       where con.contype = 'f' and array_length(con.conkey, 1) = 1 and n.nspname = 'public' and pn.nspname = 'public'`,
    )
    for (const r of rel.rows) fks.push({ name: r.name, child: r.child, childCol: r.child_col, parent: r.parent, parentCol: r.parent_col })
  }
  await introspect()

  const typeOf = (table, col) => {
    const ty = columns.get(table)?.get(col)
    if (!ty) throw new HttpError(400, { code: '42703', message: `column ${table}.${col} does not exist` })
    return ty
  }
  const assertTable = (table) => {
    if (!columns.has(table)) {
      throw new HttpError(404, { code: 'PGRST205', message: `Could not find the table 'public.${table}' in the schema cache` })
    }
  }

  /** How `rel` hangs off `table`: one parent row, or many child rows. */
  function relationship(table, rel, hint) {
    const match = (fk) => !hint || fk.childCol === hint || fk.name === hint
    const one = fks.find((fk) => fk.child === table && fk.parent === rel && match(fk))
    if (one) return { many: false, fk: one }
    const many = fks.find((fk) => fk.child === rel && fk.parent === table && match(fk))
    if (many) return { many: true, fk: many }
    throw new HttpError(400, {
      code: 'PGRST200',
      message: `Could not find a relationship between '${table}' and '${rel}' in the schema cache`,
    })
  }

  // ---------- SQL building ----------
  function makeCtx() {
    const params = []
    let n = 0
    return {
      params,
      alias: () => `t${++n}`,
      /** A value cast to the column's own type, so comparisons use the right operators. */
      value(v, type) {
        if (v === null || v === undefined) return 'null'
        if (type.endsWith('[]')) {
          const list = Array.isArray(v) ? v : [v]
          params.push(`{${list.map((x) => (x === null ? 'NULL' : `"${String(x).replace(/(["\\])/g, '\\$1')}"`)).join(',')}}`)
        } else if (type === 'json' || type === 'jsonb') {
          params.push(JSON.stringify(v))
        } else {
          params.push(typeof v === 'object' ? JSON.stringify(v) : String(v))
        }
        return `$${params.length}::${type}`
      },
    }
  }

  function projection(ctx, table, a, items) {
    const pairs = []
    let star = false
    for (const item of items) {
      if (item.kind === 'star') {
        star = true
      } else if (item.kind === 'col') {
        typeOf(table, item.name)
        pairs.push(`'${item.alias}', ${a}.${ident(item.name)}`)
      } else {
        assertTable(item.rel)
        const { many, fk } = relationship(table, item.rel, item.hint)
        const b = ctx.alias()
        const inner = projection(ctx, item.rel, b, item.items)
        pairs.push(
          many
            ? `'${item.alias}', (select coalesce(jsonb_agg(${inner}), '[]'::jsonb) from ${ident(item.rel)} ${b} where ${b}.${ident(fk.childCol)} = ${a}.${ident(fk.parentCol)})`
            : `'${item.alias}', (select ${inner} from ${ident(item.rel)} ${b} where ${b}.${ident(fk.parentCol)} = ${a}.${ident(fk.childCol)})`,
        )
      }
    }
    const built = `jsonb_build_object(${pairs.join(', ')})`
    if (star) return pairs.length ? `(to_jsonb(${a}) || ${built})` : `to_jsonb(${a})`
    return built
  }

  function condition(ctx, table, a, col, raw) {
    let text = raw
    let negate = false
    if (text.startsWith('not.')) {
      negate = true
      text = text.slice(4)
    }
    const dot = text.indexOf('.')
    const op = dot === -1 ? text : text.slice(0, dot)
    const val = dot === -1 ? '' : text.slice(dot + 1)
    const type = typeOf(table, col)
    const lhs = `${a}.${ident(col)}`
    const simple = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=' }
    let sql
    if (simple[op]) sql = `${lhs} ${simple[op]} ${ctx.value(val, type)}`
    else if (op === 'like' || op === 'ilike') sql = `${lhs}::text ${op} ${ctx.value(val.replace(/\*/g, '%'), 'text')}`
    else if (op === 'is') {
      if (!['null', 'true', 'false'].includes(val)) throw new Unsupported(`is.${val}`)
      sql = `${lhs} is ${val}`
    } else if (op === 'in') {
      const list = splitTop(val.replace(/^\(/, '').replace(/\)$/, '')).map((x) => x.replace(/^"(.*)"$/s, '$1'))
      sql = list.length ? `${lhs} in (${list.map((x) => ctx.value(x, type)).join(', ')})` : 'false'
    } else throw new Unsupported(`operator: ${op}`)
    return negate ? `not (${sql})` : sql
  }

  /** WHERE for a request: its filters, plus what `!inner` embeds and embedded filters demand. */
  function where(ctx, table, a, query, items) {
    const conds = []
    const embedded = new Map() // rel -> [conditions on it]
    for (const [key, raw] of query) {
      if (RESERVED.has(key)) continue
      if (key === 'or' || key === 'and') throw new Unsupported(`logical operator: ${key}`)
      if (key.includes('.')) {
        const [rel, col, ...rest] = key.split('.')
        if (rest.length) throw new Unsupported(`nested embedded filter: ${key}`)
        if (!embedded.has(rel)) embedded.set(rel, [])
        embedded.get(rel).push([col, raw])
      } else conds.push(condition(ctx, table, a, key, raw))
    }
    for (const item of items) {
      if (item.kind !== 'embed') continue
      const filters = embedded.get(item.alias) ?? embedded.get(item.rel) ?? []
      embedded.delete(item.alias)
      embedded.delete(item.rel)
      if (!item.inner) {
        // Without !inner an embedded filter only trims the embedded rows. Our code never
        // relies on that, and silently getting it wrong would hide a bug.
        if (filters.length) throw new Unsupported(`filter on embedded '${item.rel}' without !inner`)
        continue
      }
      const { many, fk } = relationship(table, item.rel, item.hint)
      const b = ctx.alias()
      const join = many
        ? `${b}.${ident(fk.childCol)} = ${a}.${ident(fk.parentCol)}`
        : `${b}.${ident(fk.parentCol)} = ${a}.${ident(fk.childCol)}`
      const extra = filters.map(([col, raw]) => condition(ctx, item.rel, b, col, raw))
      conds.push(`exists (select 1 from ${ident(item.rel)} ${b} where ${[join, ...extra].join(' and ')})`)
    }
    if (embedded.size) throw new Unsupported(`filter on '${[...embedded.keys()][0]}' which is not selected`)
    return conds.length ? ` where ${conds.join(' and ')}` : ''
  }

  function orderBy(table, a, text) {
    if (!text) return ''
    const parts = splitTop(text).map((part) => {
      if (part.includes('(')) throw new Unsupported(`order by embedded resource: ${part}`)
      const [col, ...mods] = part.split('.')
      typeOf(table, col)
      let sql = `${a}.${ident(col)}`
      if (mods.includes('desc')) sql += ' desc'
      if (mods.includes('nullsfirst')) sql += ' nulls first'
      if (mods.includes('nullslast')) sql += ' nulls last'
      return sql
    })
    return ` order by ${parts.join(', ')}`
  }

  // ---------- running a statement as the caller ----------
  async function run(caller, fn) {
    if (caller.role === 'service_role') return fn(db)
    return db.transaction(async (tx) => {
      await tx.query(`select set_config('test.uid', $1, true)`, [caller.uid ?? ''])
      await tx.exec(`set local role ${caller.role}`)
      return fn(tx)
    })
  }

  function pgError(e) {
    const code = e.code ?? 'XX000'
    const status = code === '23505' || code === '23503' ? 409 : code === '42501' ? 403 : 400
    return new HttpError(status, { code, message: e.message, details: e.detail ?? null, hint: e.hint ?? null })
  }

  // ---------- REST ----------
  async function rest(method, table, query, headers, body, caller) {
    assertTable(table)
    const prefer = String(headers.prefer ?? '')
    const wantsObject = String(headers.accept ?? '').includes('vnd.pgrst.object')
    const items = parseSelect(query.get('select') ?? '*')
    const ctx = makeCtx()
    const a = ctx.alias()
    const respond = (rows, status, extraHeaders = {}) => {
      if (wantsObject) {
        if (rows.length !== 1) {
          throw new HttpError(406, {
            code: 'PGRST116',
            message: 'JSON object requested, multiple (or no) rows returned',
            details: `The result contains ${rows.length} rows`,
          })
        }
        return { status, headers: extraHeaders, body: rows[0] }
      }
      return { status, headers: extraHeaders, body: rows }
    }

    if (method === 'GET' || method === 'HEAD') {
      const filter = where(ctx, table, a, query, items)
      const limit = Math.min(Number(query.get('limit') ?? MAX_ROWS) || 0, MAX_ROWS)
      const offset = Number(query.get('offset') ?? 0) || 0
      const proj = projection(ctx, table, a, items)
      const sql = `select ${proj} as row from ${ident(table)} ${a}${filter}${orderBy(table, a, query.get('order'))} limit ${limit} offset ${offset}`
      return run(caller, async (q) => {
        const rows = method === 'HEAD' ? [] : (await q.query(sql, ctx.params)).rows.map((r) => r.row)
        const extra = {}
        if (prefer.includes('count=exact')) {
          const total = (await q.query(`select count(*)::int as n from ${ident(table)} ${a}${filter}`, ctx.params)).rows[0].n
          extra['Content-Range'] = rows.length ? `${offset}-${offset + rows.length - 1}/${total}` : `*/${total}`
        }
        if (method === 'HEAD') return { status: 200, headers: extra, body: null }
        return respond(rows, 200, extra)
      })
    }

    const returning = prefer.includes('return=representation')

    if (method === 'POST') {
      const list = Array.isArray(body) ? body : [body]
      if (!list.length) return { status: 201, headers: {}, body: returning ? [] : null }
      const cols = [...new Set(list.flatMap((r) => Object.keys(r)))]
      const values = list
        .map((r) => `(${cols.map((c) => (c in r ? ctx.value(r[c], typeOf(table, c)) : 'default')).join(', ')})`)
        .join(', ')
      let conflict = ''
      if (prefer.includes('resolution=')) {
        const target = query.get('on_conflict')
        const on = target ? `(${target.split(',').map((c) => ident(c.trim())).join(', ')})` : ''
        if (prefer.includes('resolution=ignore-duplicates')) conflict = ` on conflict ${on} do nothing`
        else {
          if (!on) throw new Unsupported('upsert without on_conflict')
          conflict = ` on conflict ${on} do update set ${cols.map((c) => `${ident(c)} = excluded.${ident(c)}`).join(', ')}`
        }
      }
      const sql = `with done as (insert into ${ident(table)} (${cols.map(ident).join(', ')}) values ${values}${conflict} returning *)
                   select ${projection(ctx, table, a, items)} as row from done ${a}`
      return run(caller, async (q) => {
        const rows = (await q.query(sql, ctx.params)).rows.map((r) => r.row)
        return returning ? respond(rows, 201) : { status: 201, headers: {}, body: null }
      })
    }

    if (method === 'PATCH' || method === 'DELETE') {
      const b = ctx.alias()
      const filter = where(ctx, table, b, query, [])
      const change =
        method === 'PATCH'
          ? `update ${ident(table)} ${b} set ${Object.keys(body)
              .map((c) => `${ident(c)} = ${ctx.value(body[c], typeOf(table, c))}`)
              .join(', ')}${filter} returning ${b}.*`
          : `delete from ${ident(table)} ${b}${filter} returning ${b}.*`
      const sql = `with done as (${change}) select ${projection(ctx, table, a, items)} as row from done ${a}`
      return run(caller, async (q) => {
        const rows = (await q.query(sql, ctx.params)).rows.map((r) => r.row)
        return returning ? respond(rows, 200) : { status: 204, headers: {}, body: null }
      })
    }
    throw new Unsupported(`method ${method}`)
  }

  async function rpc(name, args, caller) {
    const found = await db.query(
      `select p.oid::regprocedure::text as sig, p.proretset as is_set, p.proargnames as names,
              (select array_agg(format_type(x, null) order by ord) from unnest(p.proargtypes) with ordinality u(x, ord)) as types,
              (t.typtype = 'c' or coalesce(p.proargmodes::text[] && '{t,b,o}', false)) as composite
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_type t on t.oid = p.prorettype
       where n.nspname = 'public' and p.proname = $1`,
      [name],
    )
    const given = Object.keys(args ?? {})
    const fn = found.rows.find((f) => {
      const inputs = (f.names ?? []).slice(0, (f.types ?? []).length)
      return given.every((g) => inputs.includes(g))
    })
    if (!fn) {
      throw new HttpError(404, {
        code: 'PGRST202',
        message: `Could not find the function public.${name}(${given.join(', ')}) in the schema cache`,
      })
    }
    const ctx = makeCtx()
    const inputs = (fn.names ?? []).slice(0, (fn.types ?? []).length)
    const call = `${ident(name)}(${given.map((g) => `${ident(g)} => ${ctx.value(args[g], fn.types[inputs.indexOf(g)])}`).join(', ')})`
    return run(caller, async (q) => {
      if (fn.composite) {
        const rows = (await q.query(`select to_jsonb(x) as row from (select * from ${call}) x`, ctx.params)).rows.map((r) => r.row)
        return { status: 200, headers: {}, body: fn.is_set ? rows : (rows[0] ?? null) }
      }
      const rows = (await q.query(`select to_jsonb(v) as row from ${call} v`, ctx.params)).rows.map((r) => r.row)
      return { status: 200, headers: {}, body: fn.is_set ? rows : (rows[0] ?? null) }
    })
  }

  // ---------- who is calling ----------
  const SERVICE_KEY = 'test-service-key'
  const ANON_KEY = 'test-anon-key'
  const tokenFor = (uid) => `user.${uid}`
  function callerOf(headers) {
    const bearer = String(headers.authorization ?? '').replace(/^Bearer\s+/i, '')
    if (bearer === SERVICE_KEY) return { role: 'service_role' }
    if (bearer.startsWith('user.')) return { role: 'authenticated', uid: bearer.slice(5) }
    return { role: 'anon' }
  }

  // PGlite runs one statement at a time; keep whole requests in order too.
  let chain = Promise.resolve()
  const inOrder = (fn) => {
    const next = chain.then(fn, fn)
    chain = next.catch(() => undefined)
    return next
  }

  const log = []
  async function handle(method, urlText, headers, bodyText) {
    const url = new URL(urlText, 'http://local')
    const path = url.pathname
    if (process.env.LITE_TRACE) console.log('    [lite]', method, urlText.slice(0, 200))
    const body = bodyText ? JSON.parse(bodyText) : null
    try {
      if (path === '/auth/v1/user') {
        const caller = callerOf(headers)
        if (caller.role !== 'authenticated') return { status: 401, headers: {}, body: { code: 401, msg: 'invalid JWT' } }
        const user = (await db.query(`select id, email from auth.users where id::text = $1`, [caller.uid])).rows[0]
        if (!user) return { status: 401, headers: {}, body: { code: 401, msg: 'user not found' } }
        return {
          status: 200,
          headers: {},
          body: { id: user.id, aud: 'authenticated', role: 'authenticated', email: user.email, app_metadata: {}, user_metadata: {}, created_at: '2026-12-01T00:00:00Z' },
        }
      }
      const admin = path.match(/^\/auth\/v1\/admin\/users\/([0-9a-f-]+)$/)
      if (admin && (method === 'DELETE' || method === 'GET')) {
        if (callerOf(headers).role !== 'service_role') return { status: 403, headers: {}, body: { msg: 'not allowed' } }
        const found = (await db.query(`select id, email from auth.users where id::text = $1`, [admin[1]])).rows[0]
        if (!found) return { status: 404, headers: {}, body: { code: 404, msg: 'User not found' } }
        // supabase-js reads the user before deleting it, so both are needed.
        if (method === 'DELETE') await db.query(`delete from auth.users where id::text = $1`, [admin[1]])
        return {
          status: 200,
          headers: {},
          body: method === 'DELETE' ? {} : { id: found.id, aud: 'authenticated', role: 'authenticated', email: found.email, app_metadata: {}, user_metadata: {}, created_at: '2026-12-01T00:00:00Z' },
        }
      }
      const fn = path.match(/^\/rest\/v1\/rpc\/(\w+)$/)
      if (fn) return await inOrder(() => rpc(fn[1], body ?? Object.fromEntries(url.searchParams), callerOf(headers)))
      const table = path.match(/^\/rest\/v1\/(\w+)$/)
      if (table) return await inOrder(() => rest(method, table[1], url.searchParams, headers, body, callerOf(headers)))
      return { status: 404, headers: {}, body: { message: `no route for ${method} ${path}` } }
    } catch (e) {
      if (e instanceof HttpError) return { status: e.status, headers: {}, body: e.body }
      if (e instanceof Unsupported) {
        log.push(`UNSUPPORTED ${method} ${urlText}: ${e.message}`)
        return { status: 501, headers: {}, body: { code: 'TEST501', message: `postgrest-lite does not support ${e.message}` } }
      }
      if (e && typeof e === 'object' && 'code' in e && /^[0-9A-Z]{5}$/.test(String(e.code))) {
        const err = pgError(e)
        return { status: err.status, headers: {}, body: err.body }
      }
      log.push(`CRASH ${method} ${urlText}: ${e?.stack ?? e}`)
      return { status: 500, headers: {}, body: { code: 'TEST500', message: String(e?.message ?? e) } }
    }
  }

  const server = http.createServer((req, res) => {
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', async () => {
      const out = await handle(req.method, req.url, req.headers, Buffer.concat(chunks).toString('utf8'))
      const payload = out.body === null || out.body === undefined ? '' : JSON.stringify(out.body)
      res.writeHead(out.status, { 'Content-Type': 'application/json', ...out.headers })
      res.end(req.method === 'HEAD' ? '' : payload)
    })
  })

  return {
    SERVICE_KEY,
    ANON_KEY,
    tokenFor,
    handle,
    introspect,
    /** Queries the stand-in could not express, and crashes. Must be empty at the end of a test run. */
    problems: log,
    listen: (port) => new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server.address().port))),
    close: () => new Promise((resolve) => server.close(() => resolve())),
  }
}
