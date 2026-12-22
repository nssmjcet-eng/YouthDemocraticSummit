$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$env:YDS_REHEARSAL = 'true'
$env:VITE_YDS_REHEARSAL = 'true'
$env:MONGODB_DB_NAME = 'yds_rehearsal_dec2026'
$env:FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
node --env-file-if-exists=.env ./node_modules/vite/bin/vite.js dev --host 127.0.0.1 --port 3123 --strictPort
