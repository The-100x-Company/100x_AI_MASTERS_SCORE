# Publica un mod de ism-mods para todo ISMO. Windows PowerShell 5.1.
# Uso:  .\scripts\0A_PUBLICAR.ps1 -Mod x100-masters [-DryRun]
# Antes: subir "version" en plugins\<mod>\.claude-plugin\plugin.json y dejar todo commiteado en main.
# Publicar = mover la rama `release`. El JSON de Managed settings apunta a esa rama y NO cambia nunca.
# Cada computadora recibe la version nueva en su siguiente sesion (hasta ~10 min despues del primer mensaje)
# o con /reload-plugins. Sin version nueva en plugin.json no se actualiza nadie.
param(
    [Parameter(Mandatory = $true)][string]$Mod,
    [switch]$DryRun,
    # Motivo escrito para publicar con la rubrica vencida (un arreglo urgente). Queda en la nota de release.
    [string]$RubricaVencida = ''
)
# PS 5.1 turns a native command's stderr into an error under Stop, so native exit codes are checked by hand.
$ErrorActionPreference = 'Continue'
Set-Location (Split-Path $PSScriptRoot -Parent)
$repo = 'The-100x-Company/100x_AI_MASTERS_SCORE'
$manifest = "plugins/$Mod/.claude-plugin/plugin.json"

function Stop-Publicar([string]$Message) { Write-Host "ERROR: $Message"; exit 1 }
# En -DryRun los fallos de estado solo avisan, para poder ensayar desde cualquier rama.
function Stop-Estado([string]$Message) { if ($DryRun) { Write-Host "[dry-run] aviso: $Message" } else { Stop-Publicar $Message } }
function Invoke-Git {
    param([Parameter(ValueFromRemainingArguments = $true)][string[]]$GitArgs)
    if ($DryRun) { Write-Host "[dry-run] git $($GitArgs -join ' ')"; return }
    & git @GitArgs
    if ($LASTEXITCODE -ne 0) { Stop-Publicar "git $($GitArgs -join ' ') fallo." }
}

# PS 5.1: un comando que no existe no cambia $LASTEXITCODE, asi que la revision de abajo pasaria de largo. Se resuelven antes.
$claude = $null
if ($env:CLAUDE_CODE_EXECPATH -and (Test-Path -LiteralPath $env:CLAUDE_CODE_EXECPATH -PathType Leaf)) { $claude = $env:CLAUDE_CODE_EXECPATH }
if (-not $claude) { $claude = Get-Command claude -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source }
if (-not $claude) { Stop-Publicar 'No encuentro claude: ni CLAUDE_CODE_EXECPATH ni PATH. No se publico nada.' }
$python = Get-Command python -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source
if (-not $python) { Stop-Publicar 'No encuentro python en el PATH. No se publico nada.' }

# 1. Estado: rama main, arbol limpio, repo coherente.
$branch = (git rev-parse --abbrev-ref HEAD).Trim()
if ($branch -ne 'main') { Stop-Estado "Estas en '$branch'. Publica solo desde main." }
if ((git status --porcelain)) { Stop-Estado 'Hay cambios sin commit. Commitea antes de publicar.' }
& $python -I scripts/build.py --check
if ($LASTEXITCODE -ne 0) { Stop-Publicar 'scripts/build.py --check fallo.' }
# 0.11: nada se publica sin sus pruebas (release llega sola a todos los equipos).
& $claude plugin validate .
if ($LASTEXITCODE -ne 0) { Stop-Publicar 'claude plugin validate fallo.' }
# instala/ (catalogo por URL y zip, sin git) sale del mismo mod.
if ($Mod -eq 'x100-masters') {
    & $python -I scripts/instala.py --check
    if ($LASTEXITCODE -ne 0) { Stop-Publicar 'instala/ no esta al dia.' }
}
# El de la raiz solo mira el catalogo; el del mod revisa su manifiesto, sus hooks y sus tipos.
& $claude plugin validate "plugins/$Mod"
if ($LASTEXITCODE -ne 0) { Stop-Publicar "claude plugin validate plugins/$Mod fallo." }
& $claude plugin test "plugins/$Mod"
if ($LASTEXITCODE -ne 0) { Stop-Publicar "Las pruebas de $Mod fallaron. No se publico nada." }

# 1b. La rubrica de los evaluadores tiene fecha: vencida, no se publica (hooks/vigencia.ts).
$vigencia = "plugins/$Mod/hooks/vigencia.ts"
if (Test-Path $vigencia) {
    $texto = Get-Content $vigencia -Raw
    if ($texto -notmatch "RUBRICA_REVISADA = '(\d{4}-\d{2}-\d{2})'") { Stop-Publicar "$vigencia no trae RUBRICA_REVISADA." }
    $revisada = [datetime]::ParseExact($Matches[1], 'yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture)
    if ($texto -notmatch 'VENCE_DIAS = (\d+)') { Stop-Publicar "$vigencia no trae VENCE_DIAS." }
    $dias = ((Get-Date).Date - $revisada).Days
    if ($dias -gt [int]$Matches[1]) {
        if ($RubricaVencida -eq '') { Stop-Publicar "La rubrica se reviso hace $dias dias. Revisa $vigencia o publica con -RubricaVencida 'motivo'." }
        Write-Host "Aviso: rubrica revisada hace $dias dias. Motivo: $RubricaVencida"
    }
}

# 2. La version tiene que ser nueva respecto a la que ya esta en release.
if (-not (Test-Path $manifest)) { Stop-Publicar "No existe $manifest." }
$version = (Get-Content $manifest -Raw | ConvertFrom-Json).version
$tag = "$Mod-v$version"
$versionTs = "plugins/$Mod/hooks/version.ts"
if ((Test-Path $versionTs) -and -not ((Get-Content $versionTs -Raw) -match "VERSION = '$([regex]::Escape($version))'")) { Stop-Publicar "version.ts no dice $version." }
git fetch origin --tags --quiet
$old = git show "origin/release:$manifest" 2>$null
if ($LASTEXITCODE -eq 0 -and $old) {
    $oldVersion = ($old -join "`n" | ConvertFrom-Json).version
    if ($oldVersion -eq $version) { Stop-Publicar "release ya tiene $Mod $version. Sube la version en plugin.json." }
    Write-Host "$Mod $oldVersion -> $version"
} else {
    Write-Host "$Mod $version (primera publicacion: se crea la rama release)"
}

# 3. Codigo a main, release (avance rapido, sin --force) y etiqueta de respaldo.
# La etiqueta va antes que release: el catalogo de release lee el zip de esa etiqueta.
Invoke-Git push origin main
Invoke-Git tag $tag
Invoke-Git push origin $tag
Invoke-Git push origin main:refs/heads/release

# 4. Nota de release (solo registro; nadie la descarga).
if (-not $DryRun) {
    gh release create $tag --repo $repo --title $tag --notes "$Mod $version $(if ($RubricaVencida) { "(rubrica vencida: $RubricaVencida)" })" 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { Write-Host "Aviso: el release $tag no se pudo crear (la publicacion ya esta hecha)." }
}

if ($DryRun) { Write-Host '[dry-run] no se publico nada.'; exit 0 }
Write-Host "Listo: $tag publicado en release. Managed settings no se toca. Prueba: /reload-plugins en una sesion."
