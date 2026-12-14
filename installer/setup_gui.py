import os
import sys
import json
import zipfile
import threading
import subprocess
import webview


def resource_path(relative_path: str) -> str:
    base = getattr(sys, "_MEIPASS", os.path.abspath(os.path.dirname(__file__)))
    return os.path.join(base, relative_path)


def create_shortcut(target_exe: str, shortcut_path: str, working_dir: str) -> None:
    ps_script = (
        "$s = (New-Object -ComObject WScript.Shell).CreateShortcut('{sc}');"
        "$s.TargetPath = '{tgt}';"
        "$s.WorkingDirectory = '{wd}';"
        "$s.Description = 'Gruhastha Household Finance Management';"
        "$s.Save()"
    ).format(
        sc=shortcut_path.replace("'", "''"),
        tgt=target_exe.replace("'", "''"),
        wd=working_dir.replace("'", "''"),
    )
    subprocess.run(
        ["powershell", "-NoProfile", "-WindowStyle", "Hidden", "-Command", ps_script],
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        check=False,
    )


SETUP_HTML = r"""<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Gruhastha 1.0.1 Setup</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; }
    body {
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
      background: radial-gradient(circle at top left, rgba(255,255,255,0.06), transparent 55%), #090A0D;
      color: #F3F3F4;
      height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 28px 30px 24px;
      overflow: hidden;
    }
    .brand {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .logo {
      display: inline-flex;
      align-items: baseline;
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: #F3F3F4;
    }
    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #10B981;
      margin-left: 3px;
      box-shadow: 0 0 10px rgba(16, 185, 129, 0.9);
    }
    .version-pill {
      font-size: 11px;
      font-weight: 600;
      color: #92939C;
      background: #14151B;
      border: 1px solid #25262D;
      padding: 4px 10px;
      border-radius: 999px;
    }
    .subtitle {
      font-size: 13px;
      color: #92939C;
      margin-top: 6px;
      line-height: 1.45;
    }
    .card {
      background: radial-gradient(circle at top left, rgba(255,255,255,0.05), transparent 65%), #14151B;
      border: 1px solid #25262D;
      border-radius: 18px;
      padding: 16px 18px;
      margin-top: 18px;
    }
    .label {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #92939C;
      margin-bottom: 8px;
      display: block;
    }
    .path-row {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    input[type="text"] {
      flex: 1;
      background: #090A0D;
      border: 1px solid #25262D;
      border-radius: 12px;
      padding: 10px 12px;
      color: #F3F3F4;
      font-size: 12.5px;
      outline: none;
      transition: border-color 0.2s ease;
    }
    input[type="text"]:focus {
      border-color: #4B4E5C;
    }
    .browse-btn {
      background: #1B1D25;
      color: #F3F3F4;
      border: 1px solid #2D303B;
      border-radius: 12px;
      padding: 10px 14px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s ease, border-color 0.2s ease;
    }
    .browse-btn:hover {
      background: #252833;
      border-color: #3F4352;
    }
    .checks {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 16px;
    }
    .check-item {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 13px;
      color: #D1D2D8;
      cursor: pointer;
    }
    .check-item input {
      width: 16px;
      height: 16px;
      accent-color: #10B981;
      cursor: pointer;
    }
    .progress-wrap {
      margin-top: 18px;
    }
    .progress-track {
      height: 6px;
      width: 100%;
      background: #14151B;
      border: 1px solid #25262D;
      border-radius: 999px;
      overflow: hidden;
    }
    .progress-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #10B981, #34D399);
      border-radius: 999px;
      transition: width 0.2s ease;
    }
    .status {
      font-size: 12px;
      color: #92939C;
      margin-top: 8px;
      min-height: 18px;
    }
    .status.error { color: #F87171; }
    .status.success { color: #34D399; }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 16px;
    }
    .btn-ghost {
      background: transparent;
      color: #92939C;
      border: 1px solid #25262D;
      border-radius: 999px;
      padding: 10px 20px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .btn-ghost:hover { color: #F3F3F4; border-color: #3D404D; }
    .btn-primary {
      background: linear-gradient(180deg, #FFFFFF 0%, #E5E7EB 100%);
      color: #090A0D;
      border: none;
      border-radius: 999px;
      padding: 10px 26px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 4px 16px rgba(255,255,255,0.12);
      transition: transform 0.15s ease, opacity 0.2s ease;
    }
    .btn-primary:hover { opacity: 0.92; }
    .btn-primary:active { transform: scale(0.97); }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
  </style>
</head>
<body>
  <div>
    <div class="brand">
      <div class="logo">Gruhastha<span class="dot"></span></div>
      <span class="version-pill">v1.0.1 Installer</span>
    </div>
    <p class="subtitle">Extract and install Gruhastha Household Finance Management on your Windows PC.</p>

    <div class="card">
      <label class="label">Destination Folder</label>
      <div class="path-row">
        <input type="text" id="installDir" />
        <button class="browse-btn" id="browseBtn" onclick="pickFolder()">Browse</button>
      </div>
    </div>

    <div class="checks">
      <label class="check-item">
        <input type="checkbox" id="desktopChk" checked />
        <span>Create Desktop shortcut</span>
      </label>
      <label class="check-item">
        <input type="checkbox" id="launchChk" checked />
        <span>Launch Gruhastha 1.0.1 after installation</span>
      </label>
    </div>

    <div class="progress-wrap">
      <div class="progress-track">
        <div class="progress-fill" id="progressFill"></div>
      </div>
      <div class="status" id="statusText">Ready to install</div>
    </div>
  </div>

  <div class="actions">
    <button class="btn-ghost" id="cancelBtn" onclick="window.pywebview.api.close_app()">Cancel</button>
    <button class="btn-primary" id="installBtn" onclick="startInstall()">Install</button>
  </div>

  <script>
    window.addEventListener('pywebviewready', async () => {
      const defDir = await window.pywebview.api.get_default_dir();
      document.getElementById('installDir').value = defDir;
    });

    async function pickFolder() {
      const current = document.getElementById('installDir').value;
      const chosen = await window.pywebview.api.browse_folder(current);
      if (chosen) document.getElementById('installDir').value = chosen;
    }

    async function startInstall() {
      const dir = document.getElementById('installDir').value.trim();
      const desktop = document.getElementById('desktopChk').checked;
      const launch = document.getElementById('launchChk').checked;
      if (!dir) {
        setStatus('Please choose an installation folder.', 0, 'error');
        return;
      }
      document.getElementById('installBtn').disabled = true;
      document.getElementById('browseBtn').disabled = true;
      await window.pywebview.api.start_install(dir, desktop, launch);
    }

    function setStatus(text, pct, cls = '') {
      const st = document.getElementById('statusText');
      st.textContent = text;
      st.className = 'status ' + cls;
      document.getElementById('progressFill').style.width = pct + '%';
    }

    function enableButtons() {
      document.getElementById('installBtn').disabled = false;
      document.getElementById('browseBtn').disabled = false;
    }
  </script>
</body>
</html>
"""


class SetupAPI:
    def __init__(self) -> None:
        self.window = None

    def get_default_dir(self) -> str:
        return os.path.join(
            os.environ.get("LOCALAPPDATA", os.path.expanduser("~")),
            "Programs",
            "Gruhastha",
        )

    def browse_folder(self, current: str) -> str:
        if not self.window:
            return ""
        res = self.window.create_file_dialog(
            webview.FOLDER_DIALOG,
            directory=current if os.path.exists(current) else os.path.expanduser("~"),
        )
        if res and len(res) > 0:
            return os.path.join(res[0], "Gruhastha")
        return ""

    def close_app(self) -> None:
        if self.window:
            self.window.destroy()

    def _emit(self, text: str, pct: int, cls: str = "") -> None:
        if self.window:
            self.window.evaluate_js(f"setStatus({json.dumps(text)}, {pct}, {json.dumps(cls)})")

    def start_install(self, target_dir: str, create_desktop: bool, launch_after: bool) -> None:
        threading.Thread(
            target=self._run_install,
            args=(target_dir, create_desktop, launch_after),
            daemon=True,
        ).start()

    def _run_install(self, target_dir: str, create_desktop: bool, launch_after: bool) -> None:
        try:
            payload = resource_path("Gruhastha-1.0.1-payload.zip")
            if not os.path.exists(payload):
                raise FileNotFoundError("Embedded payload archive not found.")

            os.makedirs(target_dir, exist_ok=True)
            with zipfile.ZipFile(payload, "r") as zf:
                members = zf.infolist()
                total = max(1, len(members))
                for idx, member in enumerate(members, start=1):
                    zf.extract(member, target_dir)
                    if idx % 20 == 0 or idx == total:
                        pct = int((idx / total) * 90)
                        self._emit(f"Extracting files ({idx}/{total})...", pct)

            exe_path = os.path.join(target_dir, "Gruhastha 1.0.1.exe")
            if not os.path.exists(exe_path):
                raise FileNotFoundError(f"Executable missing after extraction: {exe_path}")

            self._emit("Creating shortcuts...", 95)

            start_menu_dir = os.path.join(
                os.environ.get("APPDATA", os.path.expanduser("~")),
                "Microsoft",
                "Windows",
                "Start Menu",
                "Programs",
            )
            os.makedirs(start_menu_dir, exist_ok=True)
            create_shortcut(exe_path, os.path.join(start_menu_dir, "Gruhastha 1.0.1.lnk"), target_dir)

            if create_desktop:
                desktop_dir = os.path.join(os.path.expanduser("~"), "Desktop")
                os.makedirs(desktop_dir, exist_ok=True)
                create_shortcut(exe_path, os.path.join(desktop_dir, "Gruhastha 1.0.1.lnk"), target_dir)

            self._emit("Installation complete!", 100, "success")

            if launch_after:
                subprocess.Popen([exe_path], cwd=target_dir)
                threading.Timer(0.6, self.close_app).start()
        except Exception as exc:
            self._emit(f"Failed: {exc}", 0, "error")
            if self.window:
                self.window.evaluate_js("enableButtons()")


def main() -> None:
    api = SetupAPI()
    win = webview.create_window(
        title="Gruhastha 1.0.1 Setup",
        html=SETUP_HTML,
        js_api=api,
        width=560,
        height=420,
        resizable=False,
        background_color="#090A0D",
    )
    api.window = win
    webview.start()


if __name__ == "__main__":
    main()
