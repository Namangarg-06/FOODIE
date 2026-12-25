Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

# Clear VS Code debugger hooks so pnpm/node never trigger spawn EPERM
Remove-Item Env:\NODE_OPTIONS -ErrorAction SilentlyContinue
Remove-Item Env:\VSCODE_INSPECTOR_OPTIONS -ErrorAction SilentlyContinue

$form = New-Object System.Windows.Forms.Form
$form.Text = "BiteRoute - One-Click Launcher"
$form.Size = New-Object System.Drawing.Size(540, 440)
$form.StartPosition = "CenterScreen"
$form.FormBorderStyle = "FixedDialog"
$form.MaximizeBox = $false
$form.BackColor = [System.Drawing.Color]::FromArgb(248, 250, 252)

$header = New-Object System.Windows.Forms.Panel
$header.Dock = "Top"
$header.Height = 68
$header.BackColor = [System.Drawing.Color]::FromArgb(14, 124, 102)
$form.Controls.Add($header)

$title = New-Object System.Windows.Forms.Label
$title.Text = "BiteRoute Launcher"
$title.ForeColor = [System.Drawing.Color]::White
$title.Font = New-Object System.Drawing.Font("Segoe UI", 16, [System.Drawing.FontStyle]::Bold)
$title.Location = New-Object System.Drawing.Point(20, 12)
$title.AutoSize = $true
$header.Controls.Add($title)

$subtitle = New-Object System.Windows.Forms.Label
$subtitle.Text = "Click RUN below to start API (4000), Admin (3000) & Website (3001)"
$subtitle.ForeColor = [System.Drawing.Color]::FromArgb(209, 250, 229)
$subtitle.Font = New-Object System.Drawing.Font("Segoe UI", 9)
$subtitle.Location = New-Object System.Drawing.Point(22, 42)
$subtitle.AutoSize = $true
$header.Controls.Add($subtitle)

$logBox = New-Object System.Windows.Forms.TextBox
$logBox.Multiline = $true
$logBox.ReadOnly = $true
$logBox.ScrollBars = "Vertical"
$logBox.Location = New-Object System.Drawing.Point(20, 195)
$logBox.Size = New-Object System.Drawing.Size(485, 190)
$logBox.Font = New-Object System.Drawing.Font("Consolas", 9)
$logBox.BackColor = [System.Drawing.Color]::FromArgb(16, 26, 23)
$logBox.ForeColor = [System.Drawing.Color]::FromArgb(226, 232, 240)
$form.Controls.Add($logBox)

function Write-Log([string]$msg) {
    $ts = (Get-Date).ToString("HH:mm:ss")
    $logBox.AppendText("[$ts] $msg`r`n")
    $logBox.SelectionStart = $logBox.Text.Length
    $logBox.ScrollToCaret()
    [System.Windows.Forms.Application]::DoEvents()
}

$btnRun = New-Object System.Windows.Forms.Button
$btnRun.Text = "RUN BITEROUTE (Setup + Start All)"
$btnRun.Location = New-Object System.Drawing.Point(20, 86)
$btnRun.Size = New-Object System.Drawing.Size(485, 48)
$btnRun.BackColor = [System.Drawing.Color]::FromArgb(14, 124, 102)
$btnRun.ForeColor = [System.Drawing.Color]::White
$btnRun.FlatStyle = "Flat"
$btnRun.Font = New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)
$btnRun.Cursor = [System.Windows.Forms.Cursors]::Hand
$form.Controls.Add($btnRun)

$btnWeb = New-Object System.Windows.Forms.Button
$btnWeb.Text = "Open Website (3001)"
$btnWeb.Location = New-Object System.Drawing.Point(20, 146)
$btnWeb.Size = New-Object System.Drawing.Size(155, 36)
$btnWeb.Add_Click({ Start-Process "http://localhost:3001" })
$form.Controls.Add($btnWeb)

$btnAdmin = New-Object System.Windows.Forms.Button
$btnAdmin.Text = "Open Admin (3000)"
$btnAdmin.Location = New-Object System.Drawing.Point(185, 146)
$btnAdmin.Size = New-Object System.Drawing.Size(155, 36)
$btnAdmin.Add_Click({ Start-Process "http://localhost:3000" })
$form.Controls.Add($btnAdmin)

$btnApi = New-Object System.Windows.Forms.Button
$btnApi.Text = "Open API Docs (4000)"
$btnApi.Location = New-Object System.Drawing.Point(350, 146)
$btnApi.Size = New-Object System.Drawing.Size(155, 36)
$btnApi.Add_Click({ Start-Process "http://localhost:4000/docs" })
$form.Controls.Add($btnApi)

$btnRun.Add_Click({
    $btnRun.Enabled = $false
    $btnRun.Text = "Starting BiteRoute..."
    try {
        Write-Log "Project folder: $root"

        if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
            Write-Log "ERROR: Node.js not found! Install from https://nodejs.org"
            return
        }

        $pnpmBin = $null
        if (Get-Command pnpm.cmd -ErrorAction SilentlyContinue) {
            $pnpmBin = (Get-Command pnpm.cmd).Source
        } elseif (Get-Command pnpm -ErrorAction SilentlyContinue) {
            $pnpmBin = (Get-Command pnpm).Source
        } else {
            Write-Log "pnpm not found - installing pnpm@9.15.0..."
            Start-Process -Wait -FilePath "npm.cmd" -ArgumentList "install", "-g", "pnpm@9.15.0"
            $prefix = (& npm.cmd config get prefix).Trim()
            if ($prefix -and (Test-Path "$prefix\pnpm.cmd")) {
                $env:Path = "$prefix;$env:Path"
                $pnpmBin = "$prefix\pnpm.cmd"
            }
        }
        if (-not $pnpmBin) {
            Write-Log "ERROR: Could not find pnpm.cmd after install."
            return
        }
        Write-Log "Using pnpm: $pnpmBin"

        if (-not (Test-Path "$root\.env")) {
            Copy-Item "$root\.env.example" "$root\.env"
            Write-Log "Created .env from .env.example"
        } else {
            Write-Log ".env already exists"
        }

        if (Get-Command docker -ErrorAction SilentlyContinue) {
            Write-Log "Starting Docker containers (Postgres, Redis, MinIO, Mailpit)..."
            Start-Process -Wait -NoNewWindow -FilePath "docker" -ArgumentList "compose", "-f", "infra/docker-compose.yml", "up", "-d"
            Write-Log "Docker command finished (make sure Docker Desktop is running)."
        } else {
            Write-Log "WARNING: Docker not found - skipping local containers."
        }

        if (-not (Test-Path "$root\node_modules")) {
            Write-Log "Installing dependencies (new window opened - wait for it to finish)..."
            Start-Process -Wait -FilePath "powershell.exe" -ArgumentList "-NoProfile", "-Command", "Set-Location '$root'; Remove-Item Env:\NODE_OPTIONS -ErrorAction SilentlyContinue; & '$pnpmBin' install"
            Write-Log "Dependency install finished."
        } else {
            Write-Log "node_modules already exists."
        }

        Write-Log "Running Prisma generate & migrations..."
        Start-Process -Wait -FilePath "powershell.exe" -ArgumentList "-NoProfile", "-Command", "Set-Location '$root\packages\db'; Remove-Item Env:\NODE_OPTIONS -ErrorAction SilentlyContinue; & '$pnpmBin' exec prisma generate; if (!(Test-Path 'prisma\migrations')) { & '$pnpmBin' exec prisma migrate dev --name init_biteroute } else { & '$pnpmBin' exec prisma migrate deploy }"

        Write-Log "Launching API (4000), Admin (3000) & Website (3001)..."
        Start-Process powershell.exe -ArgumentList "-NoExit", "-NoProfile", "-Command", "Remove-Item Env:\NODE_OPTIONS -ErrorAction SilentlyContinue; Remove-Item Env:\VSCODE_INSPECTOR_OPTIONS -ErrorAction SilentlyContinue; Set-Location '$root'; `$Host.UI.RawUI.WindowTitle='BiteRoute API (4000)'; & '$pnpmBin' dev:api"
        Start-Process powershell.exe -ArgumentList "-NoExit", "-NoProfile", "-Command", "Remove-Item Env:\NODE_OPTIONS -ErrorAction SilentlyContinue; Remove-Item Env:\VSCODE_INSPECTOR_OPTIONS -ErrorAction SilentlyContinue; Set-Location '$root'; `$Host.UI.RawUI.WindowTitle='BiteRoute Admin (3000)'; & '$pnpmBin' dev:admin"
        Start-Process powershell.exe -ArgumentList "-NoExit", "-NoProfile", "-Command", "Remove-Item Env:\NODE_OPTIONS -ErrorAction SilentlyContinue; Remove-Item Env:\VSCODE_INSPECTOR_OPTIONS -ErrorAction SilentlyContinue; Set-Location '$root'; `$Host.UI.RawUI.WindowTitle='BiteRoute Website (3001)'; & '$pnpmBin' --filter @biteroute/web dev"

        Write-Log "DONE! Wait ~15-30 seconds then click the Open buttons above."
        $btnRun.Text = "STARTED! Click Open Buttons Below"
    } catch {
        Write-Log "ERROR: $($_.Exception.Message)"
        $btnRun.Text = "RETRY - RUN BITEROUTE"
    } finally {
        $btnRun.Enabled = $true
    }
})

Write-Log "Ready. Click the green 'RUN BITEROUTE' button above."
[void]$form.ShowDialog()
