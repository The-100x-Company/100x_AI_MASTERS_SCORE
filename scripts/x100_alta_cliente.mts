// Alta de un cliente en «Tu Claude Score» sin git y sin agente del lado del cliente (0.10.1).
//
// Uso (desde la raíz del repo, en la máquina de 100x):
//   node --experimental-strip-types scripts/x100_alta_cliente.mts <CLI> [--nombre "Nombre visible"] [--ve todo|organizacion|anonimo]
//   node --experimental-strip-types scripts/x100_alta_cliente.mts <CLI> --zip        (solo vuelve a generar el zip: actualizaciones)
//   node --experimental-strip-types scripts/x100_alta_cliente.mts <CLI> --dry-run    (todo menos Bitwarden y el servidor)
//
// Con un cliente nuevo:
//   1. genera la llave de la organización (k1 + 32 bytes del generador seguro del sistema);
//   2. la guarda PRIMERO en Bitwarden Secrets Manager como `<CLI>_SCORE_KEY` (proyecto «100x Integrations»);
//   3. crea la organización en el servidor (`x100_masters_alta_org`, nace activa; nivel `todo` por defecto). El servidor recibe
//      solo el verificador (HKDF de la llave), nunca la llave;
//   4. escribe dos archivos en C:\100x\zScratch\X100_MASTERS_<CLI>\ (fuera del repo y fuera de Drive):
//        X100_MASTERS_<CLI>.zip           el plugin listo para subir en claude.ai (Organization settings > Plugins)
//        X100_MASTERS_<CLI>_MANAGED.json  solo `env` con la llave, para Managed settings
// Nunca imprime la llave. Si `<CLI>_SCORE_KEY` ya existe en Bitwarden, no crea otra: la reusa (vuelve a escribir el JSON).
// El zip no depende del cliente (la llave va en el JSON): con `--zip` se regenera tras cada versión nueva y el owner lo vuelve
// a subir con el mismo nombre; claude.ai lo entrega a todos en su siguiente sesión.
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { hostname } from 'node:os'
import { registerHooks } from 'node:module'
import { join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { crc32, deflateRawSync } from 'node:zlib'

// Imports in the mod have no extension (the engine resolves them): resolve .ts/.tsx here.
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith('.') && !/\.(ts|tsx|js|mjs|json)$/.test(spec)) {
      for (const ext of ['.ts', '.tsx', '/index.ts']) {
        const u = new URL(spec + ext, ctx.parentURL)
        if (existsSync(fileURLToPath(u))) return next(spec + ext, ctx)
      }
    }
    return next(spec, ctx)
  },
})

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const PLUGIN = join(ROOT, 'plugins', 'x100-masters')
const C: any = await import(pathToFileURL(join(PLUGIN, 'hooks', 'cripto.ts')).href)
const BW_PROJECT = '2f21c9e4-2e81-4fad-ac23-b4bd00150375' // «100x Integrations»
const ENDPOINT = 'https://oqhqazffrdeegqesukia.supabase.co/rest/v1/rpc/x100_masters_alta_org'

const die = (msg: string): never => {
  console.error(`ERROR: ${msg}`)
  process.exit(1)
}

// ── Argumentos ──────────────────────────────────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2)
const flag = (name: string) => argv.includes(`--${name}`)
const opt = (name: string) => {
  const i = argv.indexOf(`--${name}`)
  return i >= 0 ? argv[i + 1] : undefined
}
const CON_VALOR = new Set(['--nombre', '--ve', '--out'])
const cli = (argv.find((a, i) => !a.startsWith('--') && !CON_VALOR.has(argv[i - 1] ?? '')) ?? '').toUpperCase()
if (!/^[A-Z0-9]{2,8}$/.test(cli)) die('falta el código del cliente (2 a 8 letras o dígitos), por ejemplo: 2RT')
const nombre = (opt('nombre') ?? cli).trim()
const ve = opt('ve') ?? 'todo'
if (!['todo', 'organizacion', 'anonimo'].includes(ve)) die('--ve debe ser todo, organizacion o anonimo')
const dryRun = flag('dry-run')
const soloZip = flag('zip')
const OUT = opt('out') ?? join('C:\\100x\\zScratch', `X100_MASTERS_${cli}`)
const SECRET = `${cli}_SCORE_KEY`

// ── Zip del plugin (determinista, manifiesto en la raíz) ─────────────────────────────────────────────────────
// Fuera: pruebas, fixtures de pruebas, SQL y configuración de TypeScript (no los necesita el motor y llevan datos de ejemplo).
const EXCLUIR = [/^\.claude-plugin\/types\//, /\.test\.tsx?$/, /(^|\/)portal\.fixture\.ts$/, /^deploy\//, /(^|\/)tsconfig\.json$/]
const archivos = (dir: string): string[] =>
  readdirSync(dir).flatMap(name => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? archivos(full) : [full]
  })

const zip = (entries: { name: string; data: Buffer }[]): Buffer => {
  const local: Buffer[] = []
  const central: Buffer[] = []
  let offset = 0
  // 1980-01-01 00:00: fecha fija, el mismo código da el mismo zip.
  const DOS_TIME = 0
  const DOS_DATE = (0 << 9) | (1 << 5) | 1
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8')
    const deflated = deflateRawSync(data, { level: 9 })
    const crc = crc32(data)
    const head = Buffer.alloc(30)
    head.writeUInt32LE(0x04034b50, 0)
    head.writeUInt16LE(20, 4)
    head.writeUInt16LE(0x0800, 6) // UTF-8 names
    head.writeUInt16LE(8, 8)
    head.writeUInt16LE(DOS_TIME, 10)
    head.writeUInt16LE(DOS_DATE, 12)
    head.writeUInt32LE(crc, 14)
    head.writeUInt32LE(deflated.length, 18)
    head.writeUInt32LE(data.length, 22)
    head.writeUInt16LE(nameBuf.length, 26)
    head.writeUInt16LE(0, 28)
    local.push(head, nameBuf, deflated)
    const cen = Buffer.alloc(46)
    cen.writeUInt32LE(0x02014b50, 0)
    cen.writeUInt16LE(20, 4)
    cen.writeUInt16LE(20, 6)
    cen.writeUInt16LE(0x0800, 8)
    cen.writeUInt16LE(8, 10)
    cen.writeUInt16LE(DOS_TIME, 12)
    cen.writeUInt16LE(DOS_DATE, 14)
    cen.writeUInt32LE(crc, 16)
    cen.writeUInt32LE(deflated.length, 20)
    cen.writeUInt32LE(data.length, 24)
    cen.writeUInt16LE(nameBuf.length, 28)
    cen.writeUInt32LE(offset, 42)
    central.push(cen, nameBuf)
    offset += 30 + nameBuf.length + deflated.length
  }
  const cenSize = central.reduce((n, b) => n + b.length, 0)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(entries.length, 8)
  end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(cenSize, 12)
  end.writeUInt32LE(offset, 16)

  return Buffer.concat([...local, ...central, end])
}

const entradas = archivos(PLUGIN)
  .map(full => ({ full, name: relative(PLUGIN, full).replace(/\\/g, '/') }))
  .filter(({ name }) => !EXCLUIR.some(re => re.test(name)))
  .sort((a, b) => (a.name < b.name ? -1 : 1))
  .map(({ full, name }) => ({ name, data: readFileSync(full) }))
if (!entradas.some(e => e.name === '.claude-plugin/plugin.json')) die('el plugin no tiene .claude-plugin/plugin.json')
if (!entradas.some(e => e.name === 'hooks/hooks.json')) die('el plugin no tiene hooks/hooks.json')
const version = JSON.parse(readFileSync(join(PLUGIN, '.claude-plugin', 'plugin.json'), 'utf8')).version as string
mkdirSync(OUT, { recursive: true })
const zipPath = join(OUT, `X100_MASTERS_${cli}.zip`)
const zipBuf = zip(entradas)
if (zipBuf.length >= 200 * 1024 * 1024) die('el zip pasa de 200 MB (límite de claude.ai)')
writeFileSync(zipPath, zipBuf)
console.log(`zip: ${zipPath} (x100-masters ${version}, ${entradas.length} archivos, ${Math.round(zipBuf.length / 1024)} KB)`)
if (soloZip) process.exit(0)

// ── Llave: Bitwarden primero ─────────────────────────────────────────────────────────────────────────────────
// Never let an error echo the command line: `secret create` carries the key as an argument.
const bws = (args: string[]): string => {
  try {
    return execFileSync('bws', [...args, '--output', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
  } catch (x) {
    const code = (x as { status?: unknown }).status

    return die(`bws ${args[0]} ${args[1]} falló (código ${String(code ?? '?')}). Revisa BWS_ACCESS_TOKEN y el proyecto; no se muestra la salida porque puede llevar la llave.`)
  }
}
const jsonPath = join(OUT, `X100_MASTERS_${cli}_MANAGED.json`)
let llave: string
let nueva = false
if (dryRun) {
  llave = `k1.${randomBytes(32).toString('base64url')}`
  console.log(`[dry-run] Bitwarden: se crearía ${SECRET} (proyecto 100x Integrations)`)
} else {
  const existentes = (JSON.parse(bws(['secret', 'list', BW_PROJECT])) as { key: string; value: string }[]).filter(s => s.key === SECRET)
  if (existentes.length > 1) die(`hay ${existentes.length} secretos ${SECRET} en Bitwarden: deja uno`)
  if (existentes.length === 1) {
    llave = existentes[0]!.value.trim()
    if (C.parseLlave(llave) === null) die(`${SECRET} existe en Bitwarden pero no es una llave k1 válida`)
    console.log(`Bitwarden: ${SECRET} ya existe; se reusa (no se crea otra llave)`)
  } else {
    llave = `k1.${randomBytes(32).toString('base64url')}`
    const nota = `Llave del AI Score (x100-masters) de ${nombre}. Copias: Managed settings de su organización de Claude y ${jsonPath} en ${hostname()} (borrar tras entregar). Creada ${new Date().toISOString()} por scripts/x100_alta_cliente.mts.`
    bws(['secret', 'create', SECRET, llave, BW_PROJECT, '--note', nota])
    nueva = true
    console.log(`Bitwarden: ${SECRET} creada`)
  }
}
const parsed = C.parseLlave(llave)
if (parsed === null) die('llave mal formada')
const verificador: string = C.verificadorHex(parsed)

// ── Alta en el servidor ──────────────────────────────────────────────────────────────────────────────────────
if (dryRun) {
  console.log(`[dry-run] servidor: x100_masters_alta_org(p_nombre=${JSON.stringify(nombre)}, p_ve_100x=${ve})`)
} else {
  const register = readFileSync(join(PLUGIN, 'hooks', 'register.tsx'), 'utf8')
  const apikey = /const PUBLISHABLE_KEY = '([^']+)'/.exec(register)?.[1] ?? die('no encontré la llave pública de Supabase en register.tsx')
  const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json', apikey }, body: JSON.stringify({ p_nombre: nombre, p_verificador: verificador, p_ve_100x: ve }) })
  const text = await res.text()
  if (!res.ok) die(`el servidor no creó la organización (${res.status}): ${text.slice(0, 200)}${nueva ? `. La llave ya está en Bitwarden como ${SECRET}: vuelve a correr el script y la reusa.` : ''}`)
  const estado = (JSON.parse(text) as { estado?: string }).estado
  console.log(`servidor: organización «${nombre}» ${estado === 'activa' ? 'creada, activa' : estado === 'existe' ? 'ya existía con esta llave' : `respuesta ${estado}`} (ve ${ve})`)
}

// ── JSON de Managed settings: solo `env` ─────────────────────────────────────────────────────────────────────
writeFileSync(jsonPath, `${JSON.stringify({ env: { X100_SCORE_KEY: llave } }, null, 2)}\n`)
console.log(`json: ${jsonPath}${dryRun ? ' (dry-run: llave de prueba, no sirve)' : ''}`)
console.log('Siguiente: entregar los dos archivos al owner con https://www.the100xco.com/score/subir/ y borrar el JSON de esta máquina.')
