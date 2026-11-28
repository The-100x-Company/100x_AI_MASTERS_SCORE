# Publica un mod de ism-mods para todo ISMO. Windows PowerShell 5.1.
# Uso:  .\scripts\0A_PUBLICAR.ps1 -Mod x100-masters [-DryRun]
# Antes: subir "version" en plugins\<mod>\.claude-plugin\plugin.json y dejar todo commiteado en main.
# Publicar = mover la rama `release`. El JSON de Managed settings apunta a esa rama y NO cambia nunca.
# Cada computadora recibe la version nueva en su siguiente sesion (hasta ~10 min despues del primer mensaje)
# o con /reload-plugins. Sin version nueva en plugin.json no se actualiza nadie.
param(
    [Parameter(Mandatory = $true)][string]$Mod,
    [switch]$DryRun
)
# PS 5.1 turns a native command's stderr into an error under Stop, so native exit codes are checked by hand.
$ErrorActionPreference = 'Continue'
Set-Location (Split-Path $PSScriptRoot -Parent)
$repo = 'The-100x-Company/ISM_APP_CLAUDEMODS'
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

# 1. Estado: rama main, arbol limpio, repo coherente.
$branch = (git rev-parse --abbrev-ref HEAD).Trim()
if ($branch -ne 'main') { Stop-Estado "Estas en '$branch'. Publica solo desde main." }
if ((git status --porcelain)) { Stop-Estado 'Hay cambios sin commit. Commitea antes de publicar.' }
python -I scripts/build.py --check
if ($LASTEXITCODE -ne 0) { Stop-Publicar 'scripts/build.py --check fallo.' }

# 2. La version tiene que ser nueva respecto a la que ya esta en release.
if (-not (Test-Path $manifest)) { Stop-Publicar "No existe $manifest." }
$version = (Get-Content $manifest -Raw | ConvertFrom-Json).version
$tag = "$Mod-v$version"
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
Invoke-Git push origin main
Invoke-Git push origin main:refs/heads/release
Invoke-Git tag $tag
Invoke-Git push origin $tag

# 4. Nota de release (solo registro; nadie la descarga).
if (-not $DryRun) {
    gh release create $tag --repo $repo --title $tag --notes "$Mod $version" 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { Write-Host "Aviso: el release $tag no se pudo crear (la publicacion ya esta hecha)." }
}

if ($DryRun) { Write-Host '[dry-run] no se publico nada.'; exit 0 }
Write-Host "Listo: $tag publicado en release. Managed settings no se toca. Prueba: /reload-plugins en una sesion."
