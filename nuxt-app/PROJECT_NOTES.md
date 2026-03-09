Project Notes

Project
- Server: root@192.168.50.106
- Project root: /root/openclaw-simple-set/nuxt-app
- Site: http://192.168.50.106/
- Promo page: http://192.168.50.106/promo

Runtime
- Process manager: systemd
- Service name: openclaw-simple-set.service
- App bind: 127.0.0.1:3000
- Nginx proxies port 80 to 127.0.0.1:3000

Current Status
- Nuxt app is deployed in production mode, not via temporary pnpm run dev.
- Promo page exists and supports PNG download.
- OpenClaw MiniMax fallback models were removed; only MiniMax-M2.5 is kept.

Common Commands
- Check service:
  ssh root@192.168.50.106 'systemctl status openclaw-simple-set.service --no-pager -l'
- Restart service:
  ssh root@192.168.50.106 'systemctl restart openclaw-simple-set.service'
- Tail service log:
  ssh root@192.168.50.106 'journalctl -u openclaw-simple-set.service -f'
- Rebuild and restart:
  ssh root@192.168.50.106 'cd /root/openclaw-simple-set/nuxt-app && pnpm build && systemctl restart openclaw-simple-set.service'

Safe File Editing Patterns
Use these patterns first. They are more reliable than nested quoted one-liners.

1. Replace a whole file from local to remote
Recommended for medium or large edits.

cat <<'EOF' | ssh root@192.168.50.106 'cat > /root/openclaw-simple-set/nuxt-app/app/pages/promo.vue'
...full file content...
EOF

2. Run a small Python edit script remotely
Recommended for one-line or targeted replacements.

cat <<'EOF' | ssh root@192.168.50.106 'python3 -'
from pathlib import Path
path = Path('/root/openclaw-simple-set/nuxt-app/app/pages/promo.vue')
text = path.read_text()
text = text.replace('old', 'new')
path.write_text(text)
print('updated')
EOF

3. Build and restart after changes
ssh root@192.168.50.106 'cd /root/openclaw-simple-set/nuxt-app && pnpm build && systemctl restart openclaw-simple-set.service'

Patterns To Avoid
- Nesting Python triple quotes inside shell-quoted SSH one-liners.
- Passing long Vue or HTML strings directly inside python3 -c.
- Complex zsh commands with unescaped brackets, stars, or multiline template content.

Goal For Future Sessions
- Default assumption: continue modifying the Nuxt project at /root/openclaw-simple-set/nuxt-app.
- Do not re-debug deployment unless explicitly requested.
