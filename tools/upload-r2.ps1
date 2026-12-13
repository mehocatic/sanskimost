# Nastavlja upload plocica 3D mape na R2 (bucket karta-sanski-most, folder tiles/).
# Kljucevi se unose u terminalu, ostaju samo u memoriji i ne snimaju se na disk.
# Vec preneseni fajlovi se preskacu, pa se skripta moze prekinuti i pokrenuti ponovo.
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
$opcije = @('--transfers', '64', '--checkers', '32', '--fast-list', '--size-only',
    '--s3-no-check-bucket', '--s3-no-head', '--stats', '30s', '--stats-one-line', '--log-level', 'NOTICE', '--progress')

$opcije += @('--retries', '10', '--retries-sleep', '30s', '--low-level-retries', '30')
try {
    # Redoslijed je bitan: prvo grad, pa opcina bez prepisivanja istih imena.
    # Ako nestane interneta, skripta ceka i pokusava ponovo (kljucevi ostaju u memoriji).
    $izvori = @(
        @{ Naziv = 'grada'; Putanja = 'C:\Projekti\3D mapa Sanskog Mosta\public\mapa'; Dodatno = @() },
        @{ Naziv = 'opcine'; Putanja = 'C:\Projekti\mapa-opcina\public\mapa'; Dodatno = @('--ignore-existing') }
    )
    foreach ($i in $izvori) {
        $uspjelo = $false
        for ($pokusaj = 1; $pokusaj -le 60 -and -not $uspjelo; $pokusaj++) {
            & $rclone copy $i.Putanja $cilj @($i.Dodatno) @opcije
            if ($LASTEXITCODE -eq 0) { $uspjelo = $true }
            else {
                Write-Host "Upload $($i.Naziv) nije uspio (kod $LASTEXITCODE), pokusaj $pokusaj. Ponovo za 2 minute..." -ForegroundColor Yellow
                Start-Sleep -Seconds 120
            }
        }
        if (-not $uspjelo) { throw "Upload $($i.Naziv) nije uspio ni nakon 60 pokusaja." }
    }
    & $rclone size $cilj --fast-list
}
finally {
    Remove-Item Env:RCLONE_CONFIG_MAPA_* -ErrorAction SilentlyContinue
}
