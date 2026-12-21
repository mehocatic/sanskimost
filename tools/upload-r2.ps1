# Nastavlja upload plocica 3D mape na R2 (bucket karta-sanski-most, folder tiles/).
# Kljucevi se unose u terminalu, ostaju samo u memoriji i ne snimaju se na disk.
# Vec preneseni fajlovi se preskacu, pa se skripta moze prekinuti i pokrenuti ponovo.
param([switch]$Probno)
$ErrorActionPreference = 'Stop'

$rclone = Join-Path $env:TEMP 'sanskimost-rclone-cli\rclone-v1.76.1-windows-amd64\rclone.exe'
if (-not (Test-Path $rclone)) {
    $naden = Get-Command rclone -ErrorAction SilentlyContinue
    if (-not $naden) { throw 'rclone nije pronadjen. Instaliraj: winget install Rclone.Rclone' }
    $rclone = $naden.Source
}

function Read-Tajno([string]$poruka) {
    $s = Read-Host $poruka -AsSecureString
    $p = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($p).Trim() }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p) }
}

$env:RCLONE_CONFIG_MAPA_TYPE = 's3'
$env:RCLONE_CONFIG_MAPA_PROVIDER = 'Cloudflare'
$endpoint = (Read-Host 'S3 endpoint (https://....r2.cloudflarestorage.com)').Trim()
if ($endpoint -notmatch '^(https://[0-9a-f]{32}(\.eu)?\.r2\.cloudflarestorage\.com)(/.*)?$') {
    throw 'To nije R2 endpoint. Kopiraj adresu sa stranice novog tokena, pocinje sa https:// i zavrsava sa .r2.cloudflarestorage.com'
}
$endpoint = $Matches[1]
$id = Read-Tajno 'Access Key ID'
if ($id -notmatch '^[0-9a-f]{32}$') { throw 'To nije Access Key ID (32 znaka: brojevi i slova a-f).' }
$tajna = Read-Tajno 'Secret Access Key'
if ($tajna -notmatch '^[0-9a-f]{64}$') { throw 'To nije Secret Access Key (64 znaka: brojevi i slova a-f).' }
$env:RCLONE_CONFIG_MAPA_ENDPOINT = $endpoint
$env:RCLONE_CONFIG_MAPA_ACCESS_KEY_ID = $id
$env:RCLONE_CONFIG_MAPA_SECRET_ACCESS_KEY = $tajna

$cilj = 'mapa:karta-sanski-most/tiles'
$opcije = @('--transfers', '64', '--checkers', '32', '--fast-list', '--checksum',
    '--s3-no-check-bucket', '--s3-no-head', '--stats', '30s', '--stats-one-line', '--log-level', 'NOTICE', '--progress')

$opcije += @('--retries', '10', '--retries-sleep', '30s', '--low-level-retries', '30')
if ($Probno) { $opcije += '--dry-run' }
try {
    # Pločice svih slojeva dolaze iz jedinstvenog izvora općine.
    $opcina = 'C:\Projekti\mapa-opcina\public\mapa'
    $podaci = 'C:\Projekti\3D mapa Sanskog Mosta\public\mapa'
    $posebni = @('objekti.json', 'objekti-dodatni.json', 'svjetla.json', 'slojevi.json')
    foreach ($ime in @('opcina.json', 'ostro.json', 'grad.json', 'grad-rub-225.dzi')) {
        if (-not (Test-Path -LiteralPath (Join-Path $opcina $ime) -PathType Leaf)) { throw "Nedostaje $ime u $opcina" }
    }
    foreach ($ime in $posebni) {
        if (-not (Test-Path -LiteralPath (Join-Path $podaci $ime) -PathType Leaf)) { throw "Nedostaje $ime u $podaci" }
    }
    $iskljuci = @()
    foreach ($ime in $posebni) { $iskljuci += @('--exclude', "/$ime") }
    & $rclone copy $opcina $cilj @iskljuci @opcije
    if ($LASTEXITCODE -ne 0) { throw "Slanje pločica nije uspjelo (kod $LASTEXITCODE)" }
    foreach ($ime in $posebni) {
        & $rclone copyto (Join-Path $podaci $ime) "$cilj/$ime" @opcije
        if ($LASTEXITCODE -ne 0) { throw "Slanje $ime nije uspjelo (kod $LASTEXITCODE)" }
    }
    if (-not $Probno) { & $rclone size $cilj --fast-list }
}
finally {
    Remove-Item Env:RCLONE_CONFIG_MAPA_* -ErrorAction SilentlyContinue
}
