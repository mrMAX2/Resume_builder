---
name: verify-resume-studio
description: Drive the Resume Studio web editor in a fresh browser and verify scoring, section order, persistence, and print rendering.
---

# Verify Resume Studio

## Launch

From the project root run `npm.cmd ci` and `npm.cmd run build`. Start `npm.cmd run dev -- --host 127.0.0.1 --port 4173 --strictPort` in its own command session. Wait for Vite to report the local URL. A fresh browser context opens with the example résumé and needs no login.

## Doctor

Run `(Invoke-WebRequest http://127.0.0.1:4173/).Content` and confirm it contains `<title>Resume Studio</title>` and `/src/main.ts`. Use the Vite session you started. Abort if the port belongs to another run.

## Drive

Use the Playwright script below with Microsoft Edge installed. It drives the app through browser controls and starts with empty local storage.

```powershell
$verifyDir = Join-Path $env:TEMP 'resume-studio-verify'
npm.cmd install --prefix $verifyDir --no-audit --no-fund playwright-core
$env:RESUME_VERIFY_PACKAGE = Join-Path $verifyDir 'node_modules/playwright-core'
$env:RESUME_VERIFY_BROWSER = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
$env:RESUME_VERIFY_EVIDENCE = Join-Path $verifyDir 'evidence'
node .cursor/skills/verify-resume-studio/verify.cjs
```

## Evidence

Keep console output and the desktop and mobile screenshots in `RESUME_VERIFY_EVIDENCE`. Use the features index for additional checks. Capture the action and result, and reload to confirm changes persist.

## Cleanup

Stop the Vite command session you started with Ctrl+C. The script closes its disposable browser in a finally block. Retain the evidence directory.
