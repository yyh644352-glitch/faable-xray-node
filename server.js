// Faable 免费档不能用 Dockerfile：用 Node.js 包装器在运行时下载 Xray 并启动。
// 平台注入 $PORT，Xray 监听 0.0.0.0:$PORT，VLESS+WS，TLS 由平台前端处理。
const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || '8080';
const XRAY_DIR = path.join(__dirname, '.xray');
const XRAY_BIN = path.join(XRAY_DIR, 'xray');

function sh(cmd) {
  execSync(cmd, { stdio: 'inherit' });
}

if (!fs.existsSync(XRAY_BIN)) {
  console.log('[wrapper] downloading Xray...');
  fs.mkdirSync(XRAY_DIR, { recursive: true });
  sh(`cd ${XRAY_DIR} && curl -L -o xray.zip https://github.com/XTLS/Xray-core/releases/download/v25.10.15/Xray-linux-64.zip && unzip -o xray.zip xray && chmod +x xray && rm -f xray.zip geoip.dat geosite.dat`);
  console.log('[wrapper] Xray downloaded');
}

const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
config.inbounds[0].port = parseInt(PORT, 10);
fs.writeFileSync(path.join(XRAY_DIR, 'config.json'), JSON.stringify(config));

console.log(`[wrapper] starting Xray on 0.0.0.0:${PORT}`);
const xray = spawn(XRAY_BIN, ['run', '-config', path.join(XRAY_DIR, 'config.json')], { stdio: 'inherit' });
xray.on('exit', (code) => {
  console.log(`[wrapper] Xray exited with code ${code}`);
  process.exit(code || 0);
});
