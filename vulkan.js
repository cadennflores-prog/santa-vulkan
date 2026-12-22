/* vulkan.js - the "Play on Vulkan" page in Settings. A website cannot switch a browser to Vulkan or
   start a program, so this packs the game and a small launcher into a zip for Windows PCs. */
const VULKAN_BAT = String.raw`@echo off
rem Starts Santa's Trip Around the World in its own window, with graphics running on Vulkan.
rem It uses Chrome, or Edge if Chrome is not installed. It does not change your normal browser.
cd /d "%~dp0"
if not exist "game\index.html" (
  echo Please unzip the whole folder first, then open this file again.
  pause
  exit /b
)
set "B="
for %%P in (
  "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
  "%LocalAppData%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
) do if not defined B if exist "%%~P" set "B=%%~P"
if not defined B (
  echo Could not find Chrome or Edge on this PC.
  pause
  exit /b
)
start "" "%B%" --user-data-dir="%LocalAppData%\SantaVulkanGame" --use-gl=angle --use-angle=vulkan --force_high_performance_gpu --disable-background-networking --no-first-run --no-default-browser-check --start-maximized --app="file:///%~dp0game/index.html"
`;
const VULKAN_README = `Santa's Trip Around the World - PC version for Vulkan

1. Unzip the whole folder.
2. Double-click Play-With-Vulkan.bat
3. In the game open Settings. Graphics API should say Vulkan (WebGL 2).

Your PC needs Chrome or Edge, and a graphics card driver with Vulkan.
If it is slow or will not start, update your graphics driver,
or play the normal version instead (game/index.html).
`;

// the website for the Vulkan version. Change this if you move it
const VULKAN_SITE = 'https://santa-vulkan.vercel.app/';

const Vulkan = {
  onSite: () => location.hostname === new URL(VULKAN_SITE).hostname,
  // the normal site gets a link to the Vulkan site. The Vulkan site and the PC version get the setup page
  setup() {
    const here = this.onSite() || location.protocol === 'file:', win = this.isWindows(); $('goVulkan').href = VULKAN_SITE; $('goVulkan').hidden = !win || here; $('oVulkan').hidden = !win || !here;
    if (this.onSite()) { const on = this.running(), i = R3.be.name === 'webgl' ? R3.be.info() : 'WebGPU'; $('vkNow').hidden = false; $('vkNow').textContent = on ? (R3.be.slow ? 'Vulkan is on, but without your graphics card.' : 'Vulkan is on.') : 'Your browser is using ' + (i || 'its own choice') + ' right now.'; $('vkTitle').hidden = on || !win; }
  },
  isWindows: () => /Windows/.test(navigator.userAgent),
  running: () => R3.be.name === 'webgl' && /Vulkan/i.test(R3.be.info()),
  // what the page should say, and if the download button makes sense here
  open() {
    let t = 'A website cannot turn on Vulkan in your browser. This downloads the same game with a launcher that asks Chrome or Edge to use it.', can = true;
    if (this.running() && !R3.be.slow) { t = 'You are already playing on Vulkan!'; can = false; }
    else if (location.protocol === 'file:') { t = 'Close the game and open Play-With-Vulkan.bat to play on Vulkan. Your graphics driver needs to support it.'; can = false; }
    else if (window.self !== window.top) { t = 'Downloads are blocked on this page. Open the game on its own website and press this button there.'; can = false; }
    $('vkText').textContent = t; $('vkGet').hidden = $('vkSteps').hidden = !can; $('vkGet').disabled = false; $('vkGet').textContent = 'Download Vulkan version'; UI.show('vulkan');
  },
  crc(d) {
    if (!this.table) { this.table = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; this.table[i] = c; } }
    let c = -1; for (let i = 0; i < d.length; i++) c = this.table[(c ^ d[i]) & 255] ^ c >>> 8; return (c ^ -1) >>> 0;
  },
  // a plain zip file: files is a list of [name, bytes]
  zip(files) {
    const enc = new TextEncoder(), now = new Date(), time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, day = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate(), out = [], dir = []; let at = 0, size = 0;
    for (const [name, data] of files) {
      const n = enc.encode(name), head = (central) => { const h = new DataView(new ArrayBuffer(central ? 46 : 30)); let p = 0; const w2 = v => { h.setUint16(p, v, true); p += 2; }, w4 = v => { h.setUint32(p, v, true); p += 4; }; w4(central ? 0x02014b50 : 0x04034b50); if (central) w2(20); w2(20); w2(0x800); w2(0); w2(time); w2(day); w4(this.crc(data)); w4(data.length); w4(data.length); w2(n.length); w2(0); if (central) { w2(0); w2(0); w2(0); w4(0); w4(at); } return new Uint8Array(h.buffer); };
      dir.push(head(true), n); size += 46 + n.length; out.push(head(false), n, data); at += 30 + n.length + data.length;
    }
    const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
    return new Blob([...out, ...dir, new Uint8Array(e.buffer)], { type: 'application/zip' });
  },
  async download() {
    const b = $('vkGet'); b.disabled = true; b.textContent = 'Packing the game...';
    try {
      const enc = new TextEncoder(), get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return new Uint8Array(await r.arrayBuffer()); };
      // the page itself plus every script and style of the game that it uses
      const names = [...document.querySelectorAll('script[src], link[rel=stylesheet]')].map(e => e.getAttribute('src') || e.getAttribute('href')).filter(u => !/^(https?:)?\/\//.test(u) && !u.startsWith('/') && !u.includes('..'));
      const crlf = s => enc.encode(s.replace(/\n/g, '\r\n')), root = 'Santa-Game-Vulkan-PC/', parts = await Promise.all([get(location.pathname), ...names.map(get)]);
      const files = [[root + 'Play-With-Vulkan.bat', crlf(VULKAN_BAT)], [root + 'READ-ME.txt', crlf(VULKAN_README)], ...['index.html', ...names.map(n => n.split('?')[0])].map((n, i) => [root + 'game/' + n, parts[i]])];
      const a = document.createElement('a'); a.href = URL.createObjectURL(this.zip(files)); a.download = 'Santa-Game-Vulkan-PC.zip'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      b.textContent = 'Downloaded! Download again';
    } catch (e) { console.warn(e); b.textContent = 'That did not work. Try again'; }
    b.disabled = false;
  }
};
