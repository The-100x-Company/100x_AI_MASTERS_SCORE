# Handover hilo B · Instalador sin versión (x100-masters)

Rama `claude/masters-installer-d0ff7c`. Nada publicado, nada de Managed settings tocado.

## Qué se hizo

- `deploy/managed-settings.ism-mods.json`: marketplace `github` con rama `release` y `autoUpdate: true`. Sin versión, url ni hash. Se pega **una vez**.
- `.claude-plugin/marketplace.json` de la raíz: ya existía y sirve tal cual (rutas relativas `./plugins/<mod>`, sin `version` en las entradas). No se tocó el marketplace local `x100-mods-local`.
- `scripts/build.py`: ya no arma zips. `python -I scripts/build.py --check` valida que cada plugin listado exista, tenga `version` en `plugin.json` y que el JSON de `deploy/` coincida con las constantes.
- `scripts/0A_PUBLICAR.ps1` (PS 5.1): exige estar en `main` con árbol limpio, corre `build.py --check`, exige versión nueva frente a `origin/release`, empuja `main`, mueve `release` (sin `--force`), crea tag `<mod>-v<version>` y un release de GitHub solo como nota. `-DryRun` ensaya sin publicar.
- Borrado `deploy/managed-settings.x100-org-badge.json` (obsoleto). README y guías `docs/0C_*`, `docs/0D_*` (ES y EN) actualizados: el prompt corto no cambia.

## JSON final (se pega una vez en Managed settings, fusionado con lo que haya)

```json
{
  "extraKnownMarketplaces": {
    "ism-mods": {
      "source": { "source": "github", "repo": "The-100x-Company/ISM_APP_CLAUDEMODS", "ref": "release" },
      "autoUpdate": true
    }
  },
  "enabledPlugins": { "x100-masters@ism-mods": true }
}
```

## Publicar en 3 pasos

1. Subir `version` en `plugins/x100-masters/.claude-plugin/plugin.json`; commit en `main`.
2. `.\scripts\0A_PUBLICAR.ps1 -Mod x100-masters`.
3. Cada computadora la recibe en su siguiente sesión (hasta ~10 min tras el primer mensaje) o con `/reload-plugins`.

## Primera vez (orden importa)

1. Integrar la ronda en `main` y subir `version` (la 0.5.4 ya tiene tag).
2. Correr `0A_PUBLICAR.ps1`: crea la rama `release`.
3. **Solo entonces** pegar el JSON en Managed settings. Antes de eso `ref: release` no existe y el clon falla.
4. Proteger `release` en GitHub (solo owners, sin force-push). Comando no ejecutado: `gh api -X PUT repos/The-100x-Company/ISM_APP_CLAUDEMODS/branches/release/protection` con el cuerpo que se decida.

## Fuentes

- Versión: `plugin.json` gana sobre la entrada del marketplace; sin `version` cada commit es una versión; con `version` fijada, un commit sin subirla no actualiza a nadie. Docs: https://code.claude.com/docs/en/plugins/loading (“How Claude Code computes the version”).
- Fuentes de marketplace `github`/`git` con `ref` (rama, tag o SHA) y `autoUpdate` en la entrada de `extraKnownMarketplaces`: https://code.claude.com/docs/en/plugin-marketplaces, `/plugins/loading` (“Which marketplaces and plugins auto-update”). Los marketplaces ajenos a los oficiales no se actualizan solos por defecto: por eso `autoUpdate: true` va explícito. El binario 2.1.332 lo confirma (“Synced autoUpdate from settings”).
- Rutas relativas en `marketplace.json` funcionan con fuente `github`/`git` (no con `url`).
- Auto-actualización: tras el primer mensaje, espera aleatoria de hasta 10 min, refresca y baja la versión; se aplica con `/reload-plugins` o al reiniciar.

## Prueba aislada (CLAUDE_CONFIG_DIR temporal, CLI 2.1.332)

- `marketplace add The-100x-Company/ISM_APP_CLAUDEMODS#main` + `install x100-masters@ism-mods`: clonó de GitHub real e instaló 0.5.4.
- Repo git local servido por HTTP (`git http-backend`), marketplace `git` con `ref: release`, plugin instalado en 0.5.4, **settings.json sin cambios entre pasos**:
  - commit en `release` sin subir `version` → `plugin update`: «already at the latest version (0.5.4)».
  - commit subiendo a 0.5.5 → `marketplace update` + `plugin update`: «updated from 0.5.4 to 0.5.5»; caché con 0.5.4 y 0.5.5.
- `claude plugin validate .` y `plugins/x100-masters`: pasan. `0A_PUBLICAR.ps1 -DryRun` corre en PS 5.1.

**Sin probar** (necesita sesión iniciada; la config aislada no tiene login): que el arranque de una sesión materialice solo el marketplace declarado en Managed settings y dispare la auto-actualización de fondo. Con CLI sin login `plugin install` no materializa lo declarado. Probar en la máquina de Tomás tras pegar el JSON: `/plugin` debe listar `ism-mods` y, tras una publicación de prueba, `/reload-plugins` mostrar la versión nueva.

## Riesgos

- **Push a `release` = producción para toda ISMO** (ejecuta código en cada computadora). `main` no publica por sí solo: hace falta `release` y versión nueva. Proteger `release` y limitar quién empuja.
- **Requiere `git` en cada computadora** (clona por HTTPS). El esquema anterior (`archive`) no lo pedía. Verificar en una máquina ISMO sin git (`git --version`) y en el app de escritorio; si falta, no hay alternativa sin versión (el `archive` exige sha256 fijo).
- **Migración desde el marketplace inline `ism-mods`** (`source: settings`): el JSON nuevo usa el mismo nombre con otra fuente. Probar en una máquina antes de decir «listo» en el resto; si choca, reiniciar y revisar `/plugin`.
- Repo público: cualquiera ve lo que se publica (ya era así con el release).
- Rollback: no existe «bajar versión»; se revierte el código y se sube una versión nueva (0.5.N+1) con el contenido anterior.
- Fusionar el JSON con lo que ya haya en Managed settings: una sola fuente administrada gana; no pisar claves ajenas. `strictKnownMarketplaces` no se incluyó (restringiría otros marketplaces de la organización): decisión de Tomás.
