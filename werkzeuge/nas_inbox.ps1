<#
  Tagesbuddy – NAS-Inbox
  Kopiert neue Dateien aus dem OneDrive-Ordner „NAS-Inbox“ auf ein NAS (z. B. Buffalo
  LinkStation ohne Cloud-Sync). Läuft auf einem Windows-PC, auf dem die OneDrive-App
  mit demselben Microsoft-Konto angemeldet ist.

  Es wird nur KOPIERT: Vorhandene Dateien auf dem NAS werden nie überschrieben, und
  im OneDrive wird nichts gelöscht.

  Einmalig einrichten (PowerShell, normale Rechte):
    powershell -ExecutionPolicy Bypass -File nas_inbox.ps1 -Einrichten -Ziel "\\LS220D692\Inbox"

  Danach läuft die Kopie alle 15 Minuten von selbst (Windows-Aufgabenplanung).
  Sofort von Hand:   powershell -ExecutionPolicy Bypass -File nas_inbox.ps1
  Entfernen:         powershell -ExecutionPolicy Bypass -File nas_inbox.ps1 -Entfernen
#>
param(
    [string]$Ziel,                         # z. B. \\LS220D692\Inbox oder \\192.168.178.20\Inbox
    [string]$Quelle,                       # Standard: <OneDrive>\NAS-Inbox
    [int]$Minuten = 15,
    [switch]$Einrichten,
    [switch]$Entfernen
)
$ErrorActionPreference = 'Stop'
$AufgabenName = 'Tagesbuddy NAS-Inbox'
$DatenOrdner  = Join-Path $env:LOCALAPPDATA 'Tagesbuddy'
$ConfigDatei  = Join-Path $DatenOrdner 'nas_inbox.json'
$LogDatei     = Join-Path $DatenOrdner 'nas_inbox.log'
New-Item -ItemType Directory -Force -Path $DatenOrdner | Out-Null

function Schreibe-Log([string]$Text) {
    $Zeile = '{0:yyyy-MM-dd HH:mm:ss}  {1}' -f (Get-Date), $Text
    Add-Content -Path $LogDatei -Value $Zeile -Encoding UTF8
    Write-Host $Zeile
    # Log klein halten: nur die letzten 2000 Zeilen behalten
    $Alle = Get-Content -Path $LogDatei -Encoding UTF8
    if ($Alle.Count -gt 2000) { $Alle | Select-Object -Last 2000 | Set-Content -Path $LogDatei -Encoding UTF8 }
}

function Finde-OneDrive {
    foreach ($Kandidat in @($env:OneDriveConsumer, $env:OneDrive, (Join-Path $env:USERPROFILE 'OneDrive'))) {
        if ($Kandidat -and (Test-Path -LiteralPath $Kandidat)) { return $Kandidat }
    }
    return $null
}

# --------------------------------------------------------------------- Entfernen
if ($Entfernen) {
    if (Get-ScheduledTask -TaskName $AufgabenName -ErrorAction SilentlyContinue) {
        Unregister-ScheduledTask -TaskName $AufgabenName -Confirm:$false
        Write-Host "Aufgabe '$AufgabenName' entfernt."
    } else { Write-Host "Keine Aufgabe '$AufgabenName' vorhanden." }
    exit 0
}

# --------------------------------------------------------------------- Einstellungen
$Config = @{}
if (Test-Path -LiteralPath $ConfigDatei) {
    (Get-Content -LiteralPath $ConfigDatei -Raw -Encoding UTF8 | ConvertFrom-Json).PSObject.Properties |
        ForEach-Object { $Config[$_.Name] = $_.Value }
}
if (-not $Ziel)   { $Ziel   = $Config['Ziel'] }
if (-not $Quelle) { $Quelle = $Config['Quelle'] }
if (-not $Quelle) {
    $OneDrive = Finde-OneDrive
    if (-not $OneDrive) { throw 'OneDrive-Ordner nicht gefunden. Ist die OneDrive-App mit dem Microsoft-Konto angemeldet?' }
    $Quelle = Join-Path $OneDrive 'NAS-Inbox'
}
if (-not $Ziel) { throw 'Kein Ziel angegeben. Beispiel: -Ziel "\\LS220D692\Inbox"' }

# --------------------------------------------------------------------- Einrichten
if ($Einrichten) {
    Write-Host "Quelle (OneDrive): $Quelle"
    Write-Host "Ziel (NAS):        $Ziel"
    if (-not (Test-Path -LiteralPath $Quelle)) {
        throw "Der Ordner '$Quelle' fehlt. Bitte in der OneDrive-App prüfen, ob 'NAS-Inbox' synchronisiert wird (Einstellungen > Konto > Ordner auswählen)."
    }
    # Dateien dauerhaft lokal halten (sonst nur Platzhalter bei „Dateien bei Bedarf“)
    try { & attrib.exe +P -U "$Quelle" /S /D | Out-Null } catch { }

    if (-not (Test-Path -LiteralPath $Ziel)) {
        Write-Host 'Das NAS-Ziel ist nicht erreichbar oder verlangt eine Anmeldung.'
        $Server = ([uri]$Ziel).Host
        if (-not $Server) { $Server = ($Ziel.TrimStart('\') -split '\\')[0] }
        $Anmeldung = Get-Credential -Message "Benutzer und Passwort für das NAS ($Server)"
        $Klartext = $Anmeldung.GetNetworkCredential().Password
        & cmdkey.exe "/add:$Server" "/user:$($Anmeldung.UserName)" "/pass:$Klartext" | Out-Null
        $Klartext = $null
        if (-not (Test-Path -LiteralPath $Ziel)) {
            throw "Ziel '$Ziel' weiterhin nicht erreichbar. Gibt es den freigegebenen Ordner 'Inbox' auf dem NAS? Notfalls die IP-Adresse statt des Namens verwenden."
        }
        Write-Host "Anmeldung für $Server in der Windows-Anmeldeinformationsverwaltung gespeichert."
    }

    @{ Ziel = $Ziel; Quelle = $Quelle } | ConvertTo-Json | Set-Content -LiteralPath $ConfigDatei -Encoding UTF8

    $Skript = $PSCommandPath
    $Aktion = New-ScheduledTaskAction -Execute 'powershell.exe' `
        -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$Skript`""
    $Ausloeser = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) `
        -RepetitionInterval (New-TimeSpan -Minutes $Minuten)
    $Einst = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries `
        -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
    Register-ScheduledTask -TaskName $AufgabenName -Action $Aktion -Trigger $Ausloeser -Settings $Einst `
        -Description 'Tagesbuddy: kopiert neue Dateien aus OneDrive\NAS-Inbox auf das NAS (nur hinzufügen, nie überschreiben).' `
        -Force | Out-Null
    Write-Host "Aufgabe '$AufgabenName' angelegt: alle $Minuten Minuten. Erster Lauf jetzt:"
}

# --------------------------------------------------------------------- Kopieren
if (-not (Test-Path -LiteralPath $Quelle)) { Schreibe-Log "FEHLER: Quelle fehlt: $Quelle"; exit 2 }
if (-not (Test-Path -LiteralPath $Ziel))   { Schreibe-Log "FEHLER: NAS nicht erreichbar: $Ziel"; exit 3 }

# /E   Unterordner mit   /XC /XN /XO  nur Dateien kopieren, die am Ziel noch fehlen (nie überschreiben)
# /FFT NAS-Zeitstempel tolerieren   /R:2 /W:10  kurze Wiederholung   /NP /NDL /NJH /NJS  knappe Ausgabe
$Ausgabe = & robocopy.exe "$Quelle" "$Ziel" /E /XC /XN /XO /FFT /R:2 /W:10 /NP /NDL /NJH /NJS
$Code = $LASTEXITCODE
$Neu = @($Ausgabe | Where-Object { $_ -match '\S' } | ForEach-Object { ($_ -split "`t")[-1].Trim() } | Where-Object { $_ })
if ($Code -ge 8) {
    Schreibe-Log "FEHLER: robocopy-Code $Code"
    $Ausgabe | ForEach-Object { Schreibe-Log "  $_" }
    exit $Code
}
if ($Neu.Count -gt 0) {
    Schreibe-Log "$($Neu.Count) neue Datei(en) auf das NAS kopiert:"
    $Neu | ForEach-Object { Schreibe-Log "  + $_" }
}
exit 0
