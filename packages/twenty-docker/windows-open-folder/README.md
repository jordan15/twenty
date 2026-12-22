# "Open folder" helper for the Twenty folder-path field

The Text field option **Folder path** shows an **Open** button. Browsers cannot
open a local folder from an `https` page via `file://` (security sandbox), so
the button triggers a custom protocol, **`openfoldercrm://`**, that a small
Windows registry handler maps to Windows Explorer.

- **Where the handler is installed:** on each **Windows client** that needs the
  Open button to work (not on the server).
- **Without the handler:** the Open button does nothing; users can still use the
  **Copy** button and paste the path into Explorer.

> Earlier versions of `openfoldercrm.reg` never opened anything and ran the link
> as PowerShell code. Reinstall on every machine where one was imported.

## How it works

1. In the browser, the Open button navigates a hidden iframe to
   `openfoldercrm://<url-encoded-absolute-path>`.
2. Windows looks up the `openfoldercrm` protocol in the registry and runs
   `wscript.exe openfoldercrm.js` with the full URL as argument.
3. The script decodes the path and opens it in Windows Explorer. It opens
   existing folders only, never files, and shows a message when the folder is
   missing or not reachable from that machine.

## Install on one machine

From this folder, without admin rights:

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

Add `-AllUsers` from an elevated prompt to install for every user of the machine.

Test from the Run dialog (Win+R): `openfoldercrm://C%3A%5CWindows`. Then click
**Open** in Twenty: the browser asks once for permission. Its "always allow"
checkbox is only offered when Twenty is served over `https` (or `localhost`).

## Fleet deployment via GPO (recommended)

First copy `openfoldercrm.js` to `C:\Program Files\OpenFolderCRM\` on each
machine (**Computer Configuration → Preferences → Windows Settings → Files**).
`openfoldercrm.reg` points to that location and writes to `HKLM`, so it applies
to every user on the machine. Two common options for the registry part:

### Option 1 — Group Policy Preferences (no scripts)

1. Put `openfoldercrm.reg` on a share readable by the target computers
   (e.g. `\\server\netlogon\openfoldercrm.reg`).
2. Open **Group Policy Management**, edit a GPO linked to the OU that contains
   the target **computers**.
3. Go to **Computer Configuration → Preferences → Windows Settings → Registry**.
4. Right-click → **New → Registry Wizard**, browse a reference machine where the
   `.reg` was already imported, and select the `openfoldercrm` keys — or add the
   keys/values manually to mirror the `.reg`. Set the action to **Update**.
5. Apply the GPO; clients pick it up on the next Group Policy refresh
   (`gpupdate /force` to test immediately).

### Option 2 — Startup script that imports the .reg

1. Place `openfoldercrm.reg` on a share readable by the computer accounts.
2. In the GPO: **Computer Configuration → Policies → Windows Settings →
   Scripts (Startup/Shutdown) → Startup → Add**.
3. Use `reg.exe` with:
   - Script name: `reg.exe`
   - Parameters: `import \\server\netlogon\openfoldercrm.reg`

   (Startup scripts run as SYSTEM, which can write `HKLM`.)
4. Reboot a test machine (or `gpupdate /force` then re-run the script) to apply.

## Changing the protocol name

If you rename the scheme, keep these places in sync:
- `OPEN_FOLDER_PROTOCOL` in
  `packages/twenty-front/src/modules/object-record/record-field/ui/meta-types/display/utils/buildOpenFolderProtocolUrl.ts`,
- the registry key name in `openfoldercrm.reg` and `install.ps1`, and
- the prefix removed in `openfoldercrm.js`.
