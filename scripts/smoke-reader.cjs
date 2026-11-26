// Exercise the shared reader with a simulated mobile bridge in Chromium.
// This does not replace SAF/WebView testing on an Android device.
const { app, BrowserWindow } = require("electron");
const { createServer } = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");
const assert = require("node:assert/strict");
// The whole run takes about 100 seconds; each step still has its own 10-second limit.
const deadlineTimer = setTimeout(() => { console.error("Reader smoke test timed out"); app.exit(1); }, 180000);

const root = path.resolve(__dirname, "..");
const { createSamplePdf } = require("./sample-pdf.cjs");
const samplePdf = createSamplePdf();
const { createSampleDocx, createSampleHwp, createSampleHwpx } = require("./sample-documents.cjs");
let server;
let temp;
app.whenReady().then(async () => {
  temp = await fs.mkdtemp(path.join(os.tmpdir(), "mins-reader-smoke-"));
  const zip = new (require("jszip"))();
  zip.file("mimetype", "application/epub+zip");
  zip.file("META-INF/container.xml", '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  zip.file("book.opf", '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">mobile-smoke</dc:identifier><dc:title>EPUB 검사</dc:title><dc:language>ko</dc:language><meta property="dcterms:modified">2026-09-26T00:00:00Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="one" href="one.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="one"/></spine></package>');
  zip.file("nav.xhtml", '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>목차</title></head><body><nav epub:type="toc"><ol><li><a href="one.xhtml">첫 장</a></li></ol></nav></body></html>');
  zip.file("one.xhtml", '<html xmlns="http://www.w3.org/1999/xhtml"><head><title>첫 장</title></head><body><h1>EPUB 읽기 검사</h1>' + '<p>안드로이드에서도 책을 읽고 위치를 복원합니다.</p>'.repeat(100) + '</body></html>');
  const epub = await zip.generateAsync({ type: "base64" });
  const docx = (await createSampleDocx()).toString("base64");
  const hwp = createSampleHwp().toString("base64");
  // Without the table and footnote, whose sample records hwpjs's parser rejects: opens in page view.
  const hwpPages = createSampleHwp({ paragraphCount: 60, styled: true, controls: false }).toString("base64");
  const hwpx = (await createSampleHwpx()).toString("base64");
  const { computeBookId } = await import("../src/core/books.js");
  const bookId = computeBookId(Buffer.from(epub, "base64"));
  await fs.writeFile(path.join(temp, "preload.cjs"), `
    const content = '# 모바일 읽기 검사\\n\\n' + Array.from({ length: 120 }, (_, i) => '문단 ' + i + ' — 한글 문서를 읽습니다.\\n\\n').join('');
    const document = { path: '/app/documents/test.md', name: '한글 문서.md', content, viewMode: 'view' };
    const epubBytes = Uint8Array.from(atob('${epub}'), value => value.charCodeAt(0)).buffer;
    const epubFile = { path: '/app/documents/test.epub', name: '검사.epub', bytes: epubBytes, size: epubBytes.byteLength };
    ${process.env.READER_BINARY_SMOKE ? "" : `epubFile.epubUrl = window.location.origin + '/_epub/'; epubFile.bookId = '${bookId}'; delete epubFile.bytes;`}
    // The assertions below check Korean UI text; English is checked separately at the end.
    if (!localStorage.getItem("minsepubviewer.language")) localStorage.setItem("minsepubviewer.language", "ko");
    // PDF.js comes from the mobile build output, as on Android (run npm run build:mobile first).
    window.MINS_PDFJS_BASE = '/dist/mobile/vendor/pdfjs/';
    // READER_NO_CSS_ROUND=1 acts like a WebView before Chrome 125 for the PDF page size: CSS round() is not
    // supported and a size written with it ends up as auto (the page box then collapses to 0 height).
    ${process.env.READER_NO_CSS_ROUND ? "const cssSupports = CSS.supports.bind(CSS); CSS.supports = (...args) => String(args.join(' ')).includes('round(') ? false : cssSupports(...args); const collapseRound = () => { const sheet = window.document.createElement('style'); sheet.textContent = '[style*=\\'round(\\'] { width: auto !important; height: auto !important; }'; window.document.head.append(sheet); }; if (window.document.head) collapseRound(); else addEventListener('DOMContentLoaded', collapseRound);" : ""}
    window.MINS_DOCX_PREVIEW_URL = '/dist/mobile/vendor/docx-preview/docx-preview.min.js';
    window.MINS_MAMMOTH_URL = '/dist/mobile/vendor/mammoth/mammoth.browser.min.js';
    window.MINS_PAKO_URL = '/dist/mobile/vendor/pako/pako_inflate.min.js';
    window.MINS_DOC_FONT_URL = '/dist/mobile/vendor/fonts';
    window.MINS_HWP_WASM_URL = '/dist/mobile/vendor/hwp/hwp_core.wasm';
    const docxBytes = Uint8Array.from(atob('${docx}'), value => value.charCodeAt(0)).buffer;
    // Binary HWP 5.0 is read by the built-in text-and-table reader on the phone.
    const hwpBytes = Uint8Array.from(atob('${hwp}'), value => value.charCodeAt(0)).buffer;
    const hwpxBytes = Uint8Array.from(atob('${hwpx}'), value => value.charCodeAt(0)).buffer;
    const hwpPagesBytes = Uint8Array.from(atob('${hwpPages}'), value => value.charCodeAt(0)).buffer;
    const pdfFile = { path: '/app/documents/sample.pdf', name: 'sample.pdf', size: ${samplePdf.length}, pdfUrl: window.location.origin + '/_pdf/sample.pdf', type: 'application/pdf' };
    window.minsePlatform = {
      kind: 'android', isMobile: true, storage: window.localStorage,
      log() {}, flush: async () => {},
      openMarkdownFile: async () => ({ ...document }),
      openEpubFile: async () => ({ ...epubFile }),
      // The toolbar's 파일 열기 uses openFile; tests choose Markdown with window.__nextOpenKind.
      openFile: async () => {
        const kind = window.__nextOpenKind;
        window.__nextOpenKind = '';
        if (kind === 'markdown') return { kind, document: { ...document } };
        if (kind === 'pdf') return { kind, file: { ...pdfFile } };
        if (kind === 'docx') return { kind: 'document', file: { path: '/app/documents/sample.docx', name: 'sample.docx', size: docxBytes.byteLength, bytes: docxBytes.slice(0) } };
        if (kind === 'hwp') return { kind: 'document', file: { path: '/app/documents/old.hwp', name: 'old.hwp', size: hwpBytes.byteLength, bytes: hwpBytes.slice(0) } };
        if (kind === 'hwpPages') return { kind: 'document', file: { path: '/app/documents/pages.hwp', name: 'pages.hwp', size: hwpPagesBytes.byteLength, bytes: hwpPagesBytes.slice(0) } };
        if (kind === 'hwpx') return { kind: 'document', file: { path: '/app/documents/new.hwpx', name: 'new.hwpx', size: hwpxBytes.byteLength, bytes: hwpxBytes.slice(0) } };
        return { kind: 'epub', file: { ...epubFile } };
      },
      setFullscreen: async enabled => { window.__immersive = enabled; },
      onExternalDocument: callback => {
        window.__external = callback;
        if (sessionStorage.getItem('incoming-file')) {
          sessionStorage.removeItem('incoming-file');
          return callback({kind:'markdown',document:{...document,path:'/app/documents/shared.md',name:'shared.md',content:'# 공유 받은 문서',viewMode:'view'}});
        }
      },
      openRecentFile: async (path) => path.endsWith('.pdf') ? { kind: 'pdf', file: { ...pdfFile } } : path.endsWith('.epub') ? { kind: 'epub', file: { ...epubFile } } : { kind: 'markdown', document: { ...document } },
      getRecentFiles: async () => [{ path: document.path, name: document.name }, { path: epubFile.path, name: epubFile.name }],
      onBackground(callback) { window.__background = callback; },
      onBackButton(callback) { window.__back = callback; },
      saveMarkdownFile: async ({content}) => ({ name: document.name, path: document.path }),
      exportTextFile: async ({ content, fileName }) => { window.__exported = { content, fileName }; return true; },
      // Sync file in memory: window.__syncText is the "cloud" copy another device also writes.
      chooseSyncFile: async () => ({ ref: 'content://cloud/sync.json', name: 'sync.json' }),
      readSyncFile: async () => (window.__syncText ? { text: window.__syncText } : { missing: true }),
      writeSyncFile: async (ref, text) => { window.__syncText = text; },
      exit: async () => {},
    };
  `);
  const mime = { ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".html": "text/html", ".xhtml": "application/xhtml+xml", ".xml": "application/xml", ".opf": "application/xml" };
  server = createServer(async (request, response) => {
    const url = new URL(request.url, "http://localhost");
    if (url.pathname === "/_pdf/sample.pdf") {
      response.setHeader("Content-Type", "application/pdf");
      response.end(samplePdf);
      return;
    }
    if (url.pathname.startsWith("/_epub/")) {
      const entry = zip.file(url.pathname.slice("/_epub/".length));
      if (!entry) { response.writeHead(404).end(); return; }
      response.setHeader("Content-Type", mime[path.extname(url.pathname)] || "application/octet-stream");
      response.end(await entry.async("nodebuffer"));
      return;
    }
    const file = path.resolve(root, url.pathname === "/" ? "web/index.html" : `.${url.pathname}`);
    if (!file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
    try {
      response.setHeader("Content-Type", mime[path.extname(file)] || "application/octet-stream");
      let content = await fs.readFile(file);
      if (file === path.join(root, "web/index.html")) content = content.toString().replace('</head>', '<link rel="stylesheet" href="/web/mobile.css"></head>').replace('<body>', '<body class="platform-android">');
      response.end(content);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const win = new BrowserWindow({ width: 412, height: 860, useContentSize: true, show: false, webPreferences: {
    preload: path.join(temp, "preload.cjs"), contextIsolation: false, sandbox: false, backgroundThrottling: false, partition: `smoke-${Date.now()}`
  } });
  const errors = [];
  win.webContents.on("will-prevent-unload", (event) => event.preventDefault());
  win.webContents.on("console-message", (event) => {
    if (event.level === "error") { errors.push(event.message); console.error(event.message); }
  });
  const run = (code) => win.webContents.executeJavaScript(code, true);
  win.webContents.debugger.attach("1.3");
  const touch = async (from, to = from) => {
    const send = (type, point) => win.webContents.debugger.sendCommand("Input.dispatchTouchEvent", {
      type, touchPoints: point ? [{ x: point.x, y: point.y, id: 0, radiusX: 2, radiusY: 2, force: 1 }] : []
    });
    // Queue the whole gesture before waiting for Chromium's acknowledgement.
    // A hidden window can delay touch acknowledgements by a second.
    const pending = [send("touchStart", from)];
    await new Promise(resolve => setTimeout(resolve, 25));
    if (to !== from) for (let i = 1; i <= 5; i++) {
      pending.push(send("touchMove", { x: from.x + (to.x - from.x) * i / 5, y: from.y + (to.y - from.y) * i / 5 }));
      await new Promise(resolve => setTimeout(resolve, 15));
    }
    pending.push(send("touchEnd"));
    await Promise.all(pending);
  };
  // Both taps are queued before waiting for acknowledgements so they arrive within the double-tap window.
  const doubleTap = async (point) => {
    const send = (type) => win.webContents.debugger.sendCommand("Input.dispatchTouchEvent", {
      type, touchPoints: type === "touchEnd" ? [] : [{ x: point.x, y: point.y, id: 0, radiusX: 2, radiusY: 2, force: 1 }]
    });
    const pending = [];
    for (const type of ["touchStart", "touchEnd", "touchStart", "touchEnd"]) {
      pending.push(send(type));
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    await Promise.all(pending);
  };
  const waitFor = async (expression) => {
    const deadline = Date.now() + 10000;
    while (!await run(expression)) {
      if (Date.now() > deadline) throw new Error(`Timeout: ${expression}`);
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  };
  await win.loadURL(`http://127.0.0.1:${server.address().port}/`);
  console.log("Reader page loaded");
  await waitFor("!!window.__back");
  await run(`document.body.classList.add('platform-android'); const css = document.createElement('link'); css.rel='stylesheet'; css.href='/web/mobile.css'; document.head.append(css); window.__nextOpenKind = 'markdown'; document.querySelector('#openFileButton').click()`);
  await waitFor("document.querySelector('#markdownViewer .toastui-editor-contents h1')?.textContent === '모바일 읽기 검사'");
  await run("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
  assert.equal(await run("document.body.classList.contains('sidebar-collapsed') && document.body.classList.contains('settings-collapsed')"), true);
  await run("document.querySelector('#markdownViewer').scrollTop = 600; window.__background()");
  const position = await run("JSON.parse(localStorage.getItem('minsepubviewer.position:/app/documents/test.md')).scrollTop");
  console.log("Saved Markdown position:", position);
  assert.ok(position > 0, "Markdown reading position was saved");
  assert.deepEqual(await run("JSON.parse(localStorage.getItem('minsepubviewer.markdown-drafts'))"), [], "Reading alone must not mark the source modified");
  await Promise.all([new Promise((resolve) => win.webContents.once("did-finish-load", resolve)), win.reload()]);
  console.log("Reader reloaded");
  await waitFor("document.querySelector('#markdownViewer .toastui-editor-contents h1')?.textContent === '모바일 읽기 검사'");
  await waitFor("document.querySelector('#markdownViewer').scrollTop > 0");
  console.log("Reading position restored");
  await run("document.querySelector('#markdownViewer').scrollTop = 940; document.querySelector('.document-tab.is-active button[title=\"탭 닫기\"]').click()");
  await waitFor("document.querySelectorAll('.document-tab').length === 0");
  await Promise.all([new Promise((resolve) => win.webContents.once("did-finish-load", resolve)), win.reload()]);
  await waitFor("!!window.__back");
  // With no document open the welcome screen shows the app version.
  assert.match(await run("document.querySelector('#welcomeVersion').textContent"), /^v\d+\.\d+\.\d+$/);
  assert.equal(await run("document.title + '/' + document.querySelector('#reader h1').textContent"), "모두리더/모두리더");
  await run("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
  await fs.mkdir(path.join(root, "build"), { recursive: true });
  await fs.writeFile(path.join(root, "build/mobile-welcome-smoke.png"), (await win.webContents.capturePage()).toPNG());
  await run("document.querySelector('#recentFilesButton').click()");
  await waitFor("document.querySelectorAll('.recent-file-item').length === 2");
  await run("document.querySelectorAll('.recent-file-item')[0].click()");
  await waitFor("document.querySelector('#markdownViewer')?.scrollTop >= 930");
  await run(`document.body.classList.add('platform-android'); const css = document.createElement('link'); css.rel='stylesheet'; css.href='/web/mobile.css'; document.head.append(css);`);
  await run("document.querySelector('#leftPanelToggle').click()");
  assert.equal(await run("document.body.classList.contains('sidebar-collapsed')"), false);
  await run("window.__back()");
  assert.equal(await run("document.body.classList.contains('sidebar-collapsed')"), true);
  await fs.mkdir(path.join(root, "build"), { recursive: true });
  await fs.writeFile(path.join(root, "build/mobile-smoke.png"), (await win.webContents.capturePage()).toPNG());
  // About dialog from the ☰ menu: version, HWP notice and the open-source licenses.
  await run("document.querySelector('#mobileMenu').click(); [...document.querySelectorAll('.mobile-menu button')].find(b => b.textContent === '앱 정보 및 오픈소스 라이선스').click()");
  await waitFor("document.querySelector('.about-dialog')?.open && document.querySelectorAll('.about-licenses details').length > 10");
  assert.equal(await run("document.querySelector('.mobile-menu').open"), false);
  assert.match(await run("document.querySelector('.about-dialog').textContent"), /버전 \d+\.\d+\.\d+.*한\/글 문서 파일\(\.hwp\) 공개 문서.*PDF\.js.*Apache-2\.0/s);
  await run("document.querySelector('.about-licenses details').open = true; document.querySelector('.about-licenses').scrollIntoView(); new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
  await fs.writeFile(path.join(root, "build/about-smoke.png"), (await win.webContents.capturePage()).toPNG());
  await run("document.querySelector('.about-header button').click()");
  assert.equal(await run("document.querySelector('.about-dialog').open"), false);
  await run("document.querySelector('#newMarkdownButton').click()");
  await waitFor("document.querySelectorAll('.document-tab').length === 2");
  await run("window.__background()");
  assert.equal(await run("JSON.parse(localStorage.getItem('minsepubviewer.markdown-drafts')).length"), 1);
  await Promise.all([new Promise((resolve) => win.webContents.once("did-finish-load", resolve)), win.reload()]);
  await waitFor("document.querySelectorAll('.document-tab').length === 2");
  await run("[...document.querySelectorAll('.document-tab-label')].find(el => el.textContent.includes('untitled.md')).click()");
  await waitFor("document.querySelector('#markdownViewer')?.textContent.includes('새 Markdown 문서')");
  await run("window.confirm = () => false; window.__back()");
  assert.equal(await run("document.querySelectorAll('.document-tab').length"), 2, "Cancel keeps the draft open");
  await run("let answers = [false, true]; window.confirm = () => answers.shift(); window.__back()");
  await waitFor("document.querySelectorAll('.document-tab').length === 1");
  assert.deepEqual(await run("JSON.parse(localStorage.getItem('minsepubviewer.markdown-drafts'))"), []);
  await run("document.querySelector('#openBookButton').click()");
  const epubLocation = "JSON.parse(localStorage.getItem('minsepubviewer.library')).books.find(book => book.filePath === '/app/documents/test.epub')?.lastLocation";
  await waitFor(`(${epubLocation} || '').startsWith('epubcfi(')`);
  // New documents open in continuous scrolling; the page-mode checks below switch this book (and the
  // documents opened after it, which take its settings) to page mode first.
  assert.equal(await run("document.querySelector('#continuousModeButton').getAttribute('aria-pressed')"), "true", "Documents open in continuous scrolling by default");
  await run("document.querySelector('#paginatedModeButton').click()");
  await waitFor("document.querySelector('#paginatedModeButton').getAttribute('aria-pressed') === 'true'");
  await new Promise((resolve) => setTimeout(resolve, 800));
  await waitFor(`(${epubLocation} || '').startsWith('epubcfi(')`);
  const firstLocation = await run(epubLocation);
  const controls = await run("(()=>{const r = document.querySelector('#mobileNextButton').getBoundingClientRect(); return { x:r.x+r.width/2, y:r.y+r.height/2, visible:r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth };})()");
  assert.ok(controls.visible, "Mobile page buttons must be inside the visible viewport");
  await touch(controls);
  await waitFor(`${epubLocation} !== ${JSON.stringify(firstLocation)}`);
  await run("window.__background()");
  const nextLocation = await run(epubLocation);
  const area = await run("(()=>{const r=document.querySelector('#reader').getBoundingClientRect();return {left:r.left,top:r.top,width:r.width,height:r.height};})()");
  const middle = { x: area.left + area.width / 2, y: area.top + area.height / 2 };
  const tapTop = { x: middle.x, y: area.top + area.height * 0.15 };
  const tapBottom = { x: middle.x, y: area.top + area.height * 0.85 };
  await touch(tapBottom);
  await waitFor(`${epubLocation} !== ${JSON.stringify(nextLocation)}`);
  let current = await run(epubLocation);
  await touch(tapTop);
  await waitFor(`${epubLocation} !== ${JSON.stringify(current)}`);
  for (const offset of [{ x: -100, y: 0 }, { x: 100, y: 0 }, { x: 0, y: -100 }, { x: 0, y: 100 }]) {
    current = await run(epubLocation);
    await touch(middle, { x: middle.x + offset.x, y: middle.y + offset.y });
    await waitFor(`${epubLocation} !== ${JSON.stringify(current)}`);
  }
  await run("document.querySelector('#mobileBookmarkButton').click()");
  assert.equal(await run("JSON.parse(localStorage.getItem('minsepubviewer.library')).books.find(book => book.filePath === '/app/documents/test.epub').bookmarks.length"), 1);
  await run("window.__background()");
  const restoredLocation = await run(epubLocation);
  const restoredPageLabel = await run("document.querySelector('#mobilePageLabel').textContent");
  await Promise.all([new Promise((resolve) => win.webContents.once("did-finish-load", resolve)), win.reload()]);
  await waitFor("!!document.querySelector('#reader iframe')?.contentDocument?.querySelector('h1')");
  await waitFor(`document.querySelector('#mobilePageLabel').textContent === ${JSON.stringify(restoredPageLabel)} && !document.querySelector('#mobilePrevButton').disabled`);
  assert.equal(await run(epubLocation), restoredLocation, "EPUB CFI survives restart");
  await run("document.querySelector('.document-tab.is-active button[title=\"탭 닫기\"]').click()");
  await waitFor("document.querySelectorAll('.document-tab').length === 0");
  await Promise.all([new Promise((resolve) => win.webContents.once("did-finish-load", resolve)), win.reload()]);
  await waitFor("!!window.__back");
  await run("document.querySelector('#recentFilesButton').click()");
  await waitFor("document.querySelectorAll('.recent-file-item').length === 2");
  await run("document.querySelectorAll('.recent-file-item')[1].click()");
  await waitFor("!!document.querySelector('#reader iframe')?.contentDocument?.querySelector('h1')");
  await waitFor(`document.querySelector('#mobilePageLabel').textContent === ${JSON.stringify(restoredPageLabel)} && !document.querySelector('#mobilePrevButton').disabled`);
  assert.equal(await run(epubLocation), restoredLocation, "Recent EPUB reopens at its last reading position");
  // Reading settings panel: X button stays reachable, a tap beside the panel closes it.
  const settingsOpen = "!document.body.classList.contains('settings-collapsed')";
  const settingsClose = "(()=>{const r=document.querySelector('#settingsCloseButton').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,visible:r.width>=40&&r.right<=innerWidth};})()";
  await run("document.querySelector('#rightPanelToggle').click()");
  assert.equal(await run(settingsOpen), true);
  await run("document.querySelector('.settings').scrollTop = 400; new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
  let closeButton = await run(settingsClose);
  assert.ok(closeButton.visible, "Settings close button is visible");
  assert.equal(await run(`document.elementFromPoint(${closeButton.x}, ${closeButton.y}).closest('#settingsCloseButton') !== null`), true, "Close button stays on top after scrolling the panel");
  await fs.writeFile(path.join(root, "build/mobile-settings-smoke.png"), (await win.webContents.capturePage()).toPNG());
  await touch(closeButton);
  await waitFor("document.body.classList.contains('settings-collapsed')");
  await run("document.querySelector('#rightPanelToggle').click()");
  assert.equal(await run(settingsOpen), true);
  await touch({ x: 12, y: middle.y });
  await waitFor("document.body.classList.contains('settings-collapsed')");
  // ☰ menu: icon rows in groups, a switch changes in place, the current view mode is marked.
  // A hidden window does not advance CSS animations, so the sheet's opening animation is finished by hand.
  await run("document.querySelector('#mobileMenu').click(); document.getAnimations().forEach(animation => animation.finish()); new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
  assert.equal(await run("(()=>{const r=document.querySelector('.mobile-menu').getBoundingClientRect();return Math.abs(r.bottom-innerHeight)<1;})()"), true, "Menu sheet sits on the bottom edge");
  assert.deepEqual(await run("[...document.querySelectorAll('.mobile-menu-section h3')].map(el => el.textContent)"), ["보기", "문서", "앱"]);
  assert.equal(await run("[...document.querySelectorAll('.mobile-menu-row')].every(el => el.querySelector('.mobile-menu-icon svg') && !el.textContent.includes(':'))"), true);
  assert.equal(await run("document.querySelectorAll('.mobile-menu .mobile-segment button[aria-pressed=\"true\"]').length"), 1);
  const progressSwitch = "[...document.querySelectorAll('.mobile-menu [role=switch]')].find(el => el.textContent === '전체 화면 진행 표시')";
  const progressBefore = await run(`${progressSwitch}.getAttribute('aria-checked')`);
  await fs.writeFile(path.join(root, "build/mobile-menu-smoke.png"), (await win.webContents.capturePage()).toPNG());
  const setTheme = value => run(`(()=>{const select=document.querySelector('#theme');select.value='${value}';select.dispatchEvent(new Event('change'));return new Promise(resolve=>setTimeout(resolve,400));})()`);
  const themeBefore = await run("document.querySelector('#theme').value");
  await setTheme("dark");
  assert.equal(await run("getComputedStyle(document.querySelector('.mobile-menu')).backgroundColor"), "rgb(31, 35, 39)", "Menu sheet follows the dark theme");
  await fs.writeFile(path.join(root, "build/mobile-menu-dark-smoke.png"), (await win.webContents.capturePage()).toPNG());
  await setTheme(themeBefore);
  await run(`${progressSwitch}.click()`);
  assert.equal(await run("document.querySelector('.mobile-menu').open"), true, "A switch leaves the menu open");
  assert.notEqual(await run(`${progressSwitch}.getAttribute('aria-checked')`), progressBefore);
  assert.equal(await run("localStorage.getItem('minsepubviewer.fullscreen-progress')"), progressBefore === "true" ? "false" : "true");
  await run(`${progressSwitch}.click()`);
  await touch({ x: 200, y: 20 });
  await waitFor("!document.querySelector('.mobile-menu').open");
  // Continuous mode: plain scrolling moves the reading position.
  await run("document.querySelector('#continuousModeButton').click()");
  const epubScroller = "document.querySelector('#reader .epub-container')";
  await waitFor(`(e => e && e.scrollHeight > e.clientHeight + 100)(${epubScroller})`);
  await new Promise((resolve) => setTimeout(resolve, 500));
  const beforeScroll = await run(epubLocation);
  await run(`(e => { e.scrollTop += e.clientHeight * 2; })(${epubScroller})`);
  await waitFor(`${epubLocation} !== ${JSON.stringify(beforeScroll)}`);
  await run("document.querySelector('#paginatedModeButton').click()");
  await waitFor("!!document.querySelector('#reader iframe')?.contentDocument?.querySelector('h1') && !document.querySelector('#reader .epub-container')?.style.overflowY?.includes('scroll')");
  await new Promise((resolve) => setTimeout(resolve, 500));
  assert.ok(await run("Math.abs(document.querySelector('#reader').getBoundingClientRect().bottom - document.querySelector('.mobile-reader-navigation').getBoundingClientRect().top) < 2"), 'Reader must fill the space down to navigation');
  await run("document.querySelector('#mobileFullscreen').click()");
  await waitFor("document.body.classList.contains('mobile-fullscreen') && window.__immersive");
  await waitFor("document.querySelector('#reader').clientHeight >= innerHeight - 2");
  const fullArea = await run("(()=>{const r=document.querySelector('#reader').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()");
  // A single tap in the middle is left for selection and highlights; a double tap leaves full screen.
  await touch(fullArea);
  await new Promise((resolve) => setTimeout(resolve, 500));
  assert.ok(await run("document.body.classList.contains('mobile-fullscreen')"), "A single middle tap keeps full screen");
  await doubleTap(fullArea);
  await waitFor("!document.body.classList.contains('mobile-fullscreen')");
  // during: checked while both fingers are still down, so zoom must follow the fingers live.
  const pinch = async (start, end, selector = '#reader', during = null) => {
    const center = await run(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
    const send = (type, gap) => win.webContents.debugger.sendCommand('Input.dispatchTouchEvent', {type,touchPoints:gap ? [{x:center.x-gap/2,y:center.y,id:0},{x:center.x+gap/2,y:center.y,id:1}] : []});
    const pending = [send('touchStart',start)];
    for(let i=1;i<=5;i++) { await new Promise(r=>setTimeout(r,20)); pending.push(send('touchMove',start+(end-start)*i/5)); }
    await Promise.all(pending);
    if (during) await waitFor(during);
    await send('touchEnd',0);
  };
  const font = "JSON.parse(localStorage.getItem('minsepubviewer.library')).books.find(book => book.filePath === '/app/documents/test.epub').settings.fontSize";
  const beforeFont = await run(font);
  await pinch(80,120,'#reader',"/scale\\(1\\.[1-9]/.test(document.querySelector('#reader').style.transform)");
  await waitFor(`${font} > ${beforeFont} && !document.querySelector('#reader').style.transform`);
  const enlarged = await run(font);
  await run("document.querySelector('#mobileNextButton').click()");
  assert.equal(await run(font), enlarged, 'Font survives page turn');
  await run("window.__background()");
  await Promise.all([new Promise(resolve=>win.webContents.once('did-finish-load',resolve)),win.reload()]);
  await waitFor("document.querySelector('#mobilePageLabel')?.textContent.includes('장')");
  assert.equal(await run(font), enlarged, 'Font survives restart');
  await waitFor(`parseFloat(getComputedStyle(document.querySelector('#reader iframe').contentDocument.body).fontSize) === ${enlarged}`);
  await pinch(120,80);
  await waitFor(`${font} < ${enlarged}`);
  await run("document.querySelector('#mobileFullscreen').click(); window.__background()");
  await Promise.all([new Promise(resolve=>win.webContents.once('did-finish-load',resolve)),win.reload()]);
  await waitFor("document.body.classList.contains('mobile-fullscreen') && window.__immersive && document.querySelector('#reader iframe')");
  await fs.writeFile(path.join(root, 'build/mobile-fullscreen-smoke.png'), (await win.webContents.capturePage()).toPNG());
  await run('window.__back()');
  await waitFor("!document.body.classList.contains('mobile-fullscreen')");
  await run("window.__nextOpenKind = 'markdown'; document.querySelector('#openFileButton').click()");
  await waitFor("document.querySelector('#markdownViewer')?.textContent.includes('모바일 읽기 검사')");
  const mdFont = "JSON.parse(localStorage.getItem('minsepubviewer.reading-settings:/app/documents/test.md') || '{}').fontSize";
  await pinch(80,120,'#markdownViewer');
  await waitFor(`${mdFont} > 18`);
  const savedMdFont = await run(mdFont);
  await run('window.__background()');
  await Promise.all([new Promise(resolve=>win.webContents.once('did-finish-load',resolve)),win.reload()]);
  await waitFor("document.querySelector('#markdownViewer')?.textContent.includes('모바일 읽기 검사')");
  assert.equal(await run(mdFont), savedMdFont, 'Markdown font survives restart');
  assert.ok(await run("parseFloat(getComputedStyle(document.querySelector('#markdownViewer .toastui-editor-contents')).fontSize) > 16"), 'Markdown rendered font enlarged');
  await run("document.querySelector('#mobileOpenFile').click()");
  await waitFor("document.querySelector('#mobilePageLabel')?.textContent.includes('장')");
  await run("document.querySelector('#mobileDocuments').click()");
  await waitFor("document.querySelectorAll('.mobile-document-row').length === 2");
  assert.ok(await run("!!document.querySelector('.mobile-menu-header .mobile-menu-close svg') && document.querySelectorAll('.mobile-document-close[aria-label=\"이 문서 닫기\"]').length === 2 && document.querySelectorAll('.mobile-document-row.is-active').length === 1"), "Open documents popup shows icon buttons and the active document");
  await run("document.querySelector('.mobile-menu').close()");
  await run("document.querySelector('#mobileRecent').click()");
  await waitFor("document.querySelectorAll('.recent-file-item').length === 2 && document.querySelector('#recentFilesMenu').getBoundingClientRect().height > 0");
  await run("document.querySelector('#mobileRecent').click()");
  await fs.writeFile(path.join(root, "build/mobile-epub-smoke.png"), (await win.webContents.capturePage()).toPNG());
  await waitFor("typeof window.__external === 'function'");
  await run("window.__external({kind:'markdown',document:{path:'/app/documents/shared.md',name:'shared.md',content:'# 공유 받은 문서',viewMode:'view'}})");
  await waitFor("document.querySelector('#markdownViewer')?.textContent.includes('공유 받은 문서')");
  await run("document.querySelector('#mobileOpenFile').click()");
  await waitFor("document.querySelector('#mobilePageLabel')?.textContent.includes('장')");
  await run("window.__background(); sessionStorage.setItem('incoming-file','1')");
  await Promise.all([new Promise(resolve=>win.webContents.once('did-finish-load',resolve)),win.reload()]);
  await waitFor("document.querySelector('#markdownViewer')?.textContent.includes('공유 받은 문서')");
  assert.ok(await run("document.querySelector('.document-tab.is-active').textContent.includes('shared.md')"), 'Incoming document takes priority after session restoration');
  await run("window.__nextOpenKind = 'pdf'; document.querySelector('#mobileOpenFile').click()");
  await waitFor("document.body.classList.contains('pdf-mode') && document.querySelector('#mobilePageLabel').textContent === '1 / 3' && document.querySelector('#pdfViewer .page canvas')");
  // The page box has a height (PDF.js sizes it with CSS round(), or calc() where round() is missing).
  await waitFor("document.querySelector('#pdfViewer .page').getBoundingClientRect().height > 100 && document.querySelector('#pdfViewer .page canvas').getBoundingClientRect().height > 100");
  // The checks below are written for page mode (new documents open in continuous scrolling).
  if (await run("document.querySelector('#paginatedModeButton').getAttribute('aria-pressed') !== 'true'")) {
    await run("document.querySelector('#paginatedModeButton').click()");
    await waitFor("document.querySelector('#paginatedModeButton').getAttribute('aria-pressed') === 'true' && document.querySelector('#mobilePageLabel').textContent === '1 / 3'");
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  const pdfBox = await run("(() => { const r = document.querySelector('#pdfContainer').getBoundingClientRect(); return { x: r.left + r.width / 2, top: r.top + r.height * 0.15, bottom: r.top + r.height * 0.85 }; })()");
  await touch({ x: pdfBox.x, y: pdfBox.bottom });
  await waitFor("document.querySelector('#mobilePageLabel').textContent === '2 / 3'");
  const pdfScale = "parseFloat(getComputedStyle(document.querySelector('#pdfViewer')).getPropertyValue('--scale-factor'))";
  const beforePdfScale = await run(pdfScale);
  await pinch(80,140,'#pdfContainer',`${pdfScale} > ${beforePdfScale} * 1.3`);
  // A zoomed page is taller than the screen: a bottom tap scrolls one screen instead of toggling full screen.
  await waitFor("document.querySelector('#pdfContainer').scrollHeight > document.querySelector('#pdfContainer').clientHeight + 50");
  await run("document.querySelector('#pdfContainer').scrollTop = 0");
  // A tap right after a scroll only stops it (fling), so let the scroll settle first.
  await run("new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
  await new Promise((resolve) => setTimeout(resolve, 400));
  await touch({ x: pdfBox.x, y: pdfBox.bottom });
  await waitFor("document.querySelector('#pdfContainer').scrollTop > 30");
  assert.ok(await run("!document.body.classList.contains('mobile-fullscreen') && document.querySelector('#mobilePageLabel').textContent === '2 / 3'"), "Bottom tap on a zoomed PDF page scrolls within the page");
  // At the end of the page the next bottom tap turns the page; a top tap goes back to the end of page 2.
  await touch({ x: pdfBox.x, y: pdfBox.bottom });
  await waitFor("document.querySelector('#mobilePageLabel').textContent === '3 / 3'");
  await touch({ x: pdfBox.x, y: pdfBox.top });
  await waitFor("document.querySelector('#mobilePageLabel').textContent === '2 / 3'");
  // The bottom bar offers the text fitted to the screen for PDFs.
  assert.ok(await run("!document.querySelector('#mobileViewButton').hidden && document.querySelector('#mobileViewButton').textContent === '글자 맞춤'"), "PDF shows the fit-text switch in the bottom bar");
  // A tap that lands while the page is still moving (a fling) only stops it and does not turn the page.
  await run("new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
  await new Promise((resolve) => setTimeout(resolve, 800));
  const flingTop = await run("(c => { for (let i = 1; i <= 4; i += 1) { c.scrollTop = i * 4; c.dispatchEvent(new Event('scroll')); } return c.scrollTop; })(document.querySelector('#pdfContainer'))");
  await touch({ x: pdfBox.x, y: pdfBox.bottom });
  await new Promise((resolve) => setTimeout(resolve, 500));
  assert.ok(await run(`document.querySelector('#mobilePageLabel').textContent === '2 / 3' && Math.abs(document.querySelector('#pdfContainer').scrollTop - ${flingTop}) < 2`), "A tap during a fling does not page or scroll");
  // Eye-comfort theme: paper colours, grey page pictures, then back to light.
  await new Promise((resolve) => setTimeout(resolve, 400));
  await run("(t => { t.value = 'paper'; t.dispatchEvent(new Event('change')); })(document.querySelector('#theme'))");
  await waitFor("document.body.classList.contains('theme-paper') && document.querySelector('#pdfViewer .page canvas')");
  assert.ok(await run("getComputedStyle(document.querySelector('#pdfViewer .page canvas')).filter.includes('grayscale') && getComputedStyle(document.body).getPropertyValue('--reader-bg').trim() === '#ebe7de'"), "Eye-comfort theme greys the PDF page and uses paper colours");
  await new Promise((resolve) => setTimeout(resolve, 1200));
  await run("new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
  await fs.writeFile(path.join(root, "build/mobile-pdf-paper-smoke.png"), (await win.webContents.capturePage()).toPNG());
  await run("(t => { t.value = 'light'; t.dispatchEvent(new Event('change')); })(document.querySelector('#theme'))");
  await waitFor("!document.body.classList.contains('theme-paper') && document.querySelector('#pdfViewer .page canvas')");
  await new Promise((resolve) => setTimeout(resolve, 400));
  // Scrolling: a swipe in the middle of a tall page only scrolls; pushing past its end turns the page.
  const swipeUp = () => touch({ x: pdfBox.x, y: pdfBox.bottom }, { x: pdfBox.x, y: pdfBox.top });
  const swipeDown = () => touch({ x: pdfBox.x, y: pdfBox.top }, { x: pdfBox.x, y: pdfBox.bottom });
  await new Promise((resolve) => setTimeout(resolve, 300));
  await run("(c => { c.scrollTop = (c.scrollHeight - c.clientHeight) / 2; })(document.querySelector('#pdfContainer'))");
  await new Promise((resolve) => setTimeout(resolve, 300));
  await swipeUp();
  await new Promise((resolve) => setTimeout(resolve, 600));
  assert.equal(await run("document.querySelector('#mobilePageLabel').textContent"), "2 / 3", "A swipe inside a tall PDF page scrolls it");
  await run("(c => { c.scrollTop = c.scrollHeight; })(document.querySelector('#pdfContainer'))");
  // Deliver the scroll event of the scroll set above (hidden test windows hold it until the next frame).
  await run("new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
  await new Promise((resolve) => setTimeout(resolve, 400));
  await swipeUp();
  await waitFor("document.querySelector('#mobilePageLabel').textContent === '3 / 3'");
  await run("document.querySelector('#pdfContainer').scrollTop = 0");
  // Deliver the scroll event of the scroll set above (hidden test windows hold it until the next frame).
  await run("new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
  await new Promise((resolve) => setTimeout(resolve, 400));
  await swipeDown();
  await waitFor("document.querySelector('#mobilePageLabel').textContent === '2 / 3'");
  await pinch(140,80,'#pdfContainer');
  await waitFor(`${pdfScale} < ${beforePdfScale} * 1.1`);
  await run("window.__background()");
  await Promise.all([new Promise(resolve=>win.webContents.once('did-finish-load',resolve)),win.reload()]);
  await waitFor("document.body.classList.contains('pdf-mode') && document.querySelector('#mobilePageLabel').textContent === '2 / 3'");
  // Continuous mode: plain scrolling moves through the pages.
  await run("document.querySelector('#continuousModeButton').click()");
  await waitFor("document.querySelector('#pdfContainer').scrollHeight > document.querySelector('#pdfContainer').clientHeight + 300");
  await run("(c => { c.scrollTop = c.scrollHeight; })(document.querySelector('#pdfContainer'))");
  await waitFor("document.querySelector('#mobilePageLabel').textContent === '3 / 3'");
  await run("document.querySelector('#paginatedModeButton').click()");
  await run("window.__nextOpenKind = 'docx'; document.querySelector('#mobileOpenFile').click()");
  await waitFor("document.body.classList.contains('doc-mode') && document.querySelector('#docFrame').contentDocument?.querySelector('h1, p')?.textContent === 'DOCX 검사 문서' && /^1 \\/ \\d+$/.test(document.querySelector('#mobilePageLabel').textContent)");
  // Tap paging applies in page mode; earlier steps may have left continuous scrolling on.
  await run("document.querySelector('#paginatedModeButton').click()");
  const docBox = await run("(() => { const r = document.querySelector('#docFrame').getBoundingClientRect(); return { x: r.left + r.width / 2, top: r.top + r.height * 0.15, bottom: r.top + r.height * 0.85 }; })()");
  await touch({ x: docBox.x, y: docBox.bottom });
  await waitFor("/^2 \\/ \\d+$/.test(document.querySelector('#mobilePageLabel').textContent)");
  // Swiping (scrolling) also pages in a converted document.
  await touch({ x: docBox.x, y: docBox.bottom }, { x: docBox.x, y: docBox.bottom - 300 });
  await waitFor("/^3 \\/ \\d+$/.test(document.querySelector('#mobilePageLabel').textContent)");
  const docZoom = "Number(document.querySelector('#docFrame').contentDocument.body.style.zoom || 1)";
  const beforeDocZoom = await run(docZoom);
  await pinch(80,120,'#docFrame',"/scale\\(1\\.[1-9]/.test(document.querySelector('#docFrame').style.transform)");
  await waitFor(`${docZoom} > ${beforeDocZoom} && !document.querySelector('#docFrame').style.transform`);
  await run("window.__nextOpenKind = 'hwp'; document.querySelector('#mobileOpenFile').click()");
  await waitFor("document.body.classList.contains('doc-mode') && document.querySelector('#docFrame').contentDocument?.querySelector('p')?.textContent === 'HWP 5.0 검사 문서' && document.querySelector('#docFrame').contentDocument.querySelector('td[colspan=\"2\"]')?.textContent === '병합된 머리 칸'");
  // The bundled Korean fonts load from the mobile build inside the document frame.
  assert.equal(await run("Promise.all(['400 16px \"Nanum Gothic\"', '700 16px \"Nanum Myeongjo\"'].map(font => document.querySelector('#docFrame').contentDocument.fonts.load(font, '한글'))).then(sets => sets.map(set => set.length).join(','))"), "1,1", "Bundled Nanum fonts load in converted documents");
  // HWP original page view: the sample's table records are too short for hwpjs, so it falls back to
  // the reflowed view; a sample without them opens with its pages shrunk to the screen width.
  const docText = "document.querySelector('#docFrame').contentDocument";
  await waitFor("!document.querySelector('#hwpPagesButton').hidden && document.querySelector('#hwpPagesButton').getAttribute('aria-pressed') === 'false'");
  await run("document.querySelector('#hwpPagesButton').click()");
  await waitFor(`document.querySelector('#bookMeta').textContent.includes('원본 쪽 보기 실패') && ${docText}?.querySelector('td[colspan="2"]')?.textContent === '병합된 머리 칸'`);
  await run("window.__nextOpenKind = 'hwpPages'; document.querySelector('#mobileOpenFile').click()");
  await waitFor(`${docText}?.body.classList.contains('is-layout') && ${docText}.querySelector('.hpa') && ${docText}.body.textContent.includes('HWP 문단 60') && document.querySelector('#hwpPagesButton').getAttribute('aria-pressed') === 'true'`);
  // The page is shrunk to the width, then scaled by the reading zoom (enlarged by the pinch above).
  const fit = await run(`(() => { const doc = ${docText}; const page = doc.querySelector('.hpa'); return { zoom: Number(doc.body.style.zoom), reading: parseInt(document.querySelector('#zoomLabel').textContent) / 100, page: page.offsetWidth, width: doc.documentElement.clientWidth, meta: document.querySelector('#bookMeta').textContent }; })()`);
  const fitted = fit.page * fit.zoom / fit.reading;
  // The zoom label is rounded to whole percents, hence the tolerance.
  assert.ok(fit.zoom / fit.reading < 0.8 && Math.abs(fitted - (fit.width - 12)) < fit.width * 0.04, `HWP pages fit the phone width: ${JSON.stringify(fit)}`);
  assert.match(fit.meta, /원본 쪽 모양/);
  await run("document.querySelector('#hwpPagesButton').click()");
  await waitFor(`${docText}?.body.classList.contains('is-flow') && ${docText}.querySelector('p')?.textContent === 'HWP 5.0 검사 문서' && document.querySelector('#hwpPagesButton').getAttribute('aria-pressed') === 'false'`);
  await run("window.__nextOpenKind = 'hwpx'; document.querySelector('#mobileOpenFile').click()");
  await waitFor("document.body.classList.contains('doc-mode') && document.querySelector('#docFrame').contentDocument?.querySelector('p')?.textContent === 'HWPX 검사 문서' && document.querySelector('#docFrame').contentDocument.querySelector('td')?.textContent === 'HWPX 표'");
  // Reading records out to a file and back in from another device's file.
  await run("document.querySelector('#exportRecordsButton').click()");
  await waitFor("window.__exported?.fileName?.startsWith('MinsReader-records-') && JSON.parse(window.__exported.content).library.books.length > 0");
  await run(`(() => {
    const data = JSON.parse(window.__exported.content);
    data.library.books.push({ bookId: 'other-device-book', title: '다른 기기 책', filePath: '/storage/x.epub', lastLocation: 'epubcfi(/6/4)', highlights: [{ id: 'far', range: 'r', quote: 'q' }] });
    window.confirm = () => true;
    const input = document.querySelector('#importRecordsInput');
    const transfer = new DataTransfer();
    transfer.items.add(new File([JSON.stringify(data)], 'records.json', { type: 'application/json' }));
    input.files = transfer.files;
    input.dispatchEvent(new Event('change'));
  })()`);
  await waitFor("/새 책 1권, 갱신 0권, 주석 1개/.test(document.querySelector('#recordsStatus').textContent) && JSON.parse(localStorage.getItem('minsepubviewer.library')).books.some((book) => book.bookId === 'other-device-book' && book.filePath === '')");
  // Sync file: created here, then another device adds a book and deletes the imported highlight.
  await run("document.querySelector('#syncCreateButton').click()");
  await waitFor("window.__syncText && JSON.parse(window.__syncText).library.books.some((book) => book.bookId === 'other-device-book') && !document.querySelector('#syncNowButton').hidden && /sync\\.json/.test(document.querySelector('#syncStatus').textContent)");
  await run(`(() => {
    const data = JSON.parse(window.__syncText);
    data.library.books.push({ bookId: 'synced-book', title: '동기화 책', lastLocation: 'pdf:page=9', updatedAt: new Date().toISOString() });
    data.library.books.find((book) => book.bookId === 'other-device-book').highlights = [];
    data.deleted = { ...data.deleted, far: new Date().toISOString() };
    window.__syncText = JSON.stringify(data);
    document.querySelector('#syncNowButton').click();
  })()`);
  await waitFor("(() => { const books = JSON.parse(localStorage.getItem('minsepubviewer.library')).books; const other = books.find((book) => book.bookId === 'other-device-book'); return books.some((book) => book.bookId === 'synced-book') && other && other.highlights.length === 0 && JSON.parse(window.__syncText).library.books.some((book) => book.bookId === 'synced-book'); })()");
  await run("const select = document.querySelector('#languageSelect'); select.value = 'en'; select.dispatchEvent(new Event('change'))");
  await waitFor("document.documentElement.lang === 'en' && document.querySelector('#mobileOpenFile').textContent === 'Open file' && document.querySelector('#bookmarksTab').textContent === 'Bookmarks' && document.querySelector('#mobilePrevButton').textContent === 'Prev'");
  await Promise.all([new Promise(resolve=>win.webContents.once('did-finish-load',resolve)),win.reload()]);
  await waitFor("document.documentElement.lang === 'en' && document.querySelector('#saveMarkdownButton')?.textContent === 'Save' && document.querySelector('#mobileRecent').textContent === 'Continue'");
  assert.deepEqual(errors, []);
  console.log("PASS: EPUB/MD position and font restore, live pinch zoom (EPUB, MD, PDF, DOCX), fullscreen with double tap (single middle tap kept for selection), PDF tap scrolling when zoomed, scroll/swipe paging in EPUB (continuous), PDF (page and continuous) and DOCX, documents popup icons, full reader height, recent/open documents menus, page gestures, bookmarks, draft recovery, PDF by URL with tap paging and resume, DOCX tap paging, HWP 5.0 (reflowed, original pages fitted to the width, fallback) and HWPX on the phone, reading records export/import and sync file, and Korean/English UI switch (simulated native bridge).");
  win.destroy();
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  clearTimeout(deadlineTimer);
  if (server) server.close();
  if (temp && path.resolve(temp).startsWith(path.resolve(os.tmpdir()) + path.sep) && path.basename(temp).startsWith("mins-reader-smoke-")) {
    await fs.rm(temp, { recursive: true, force: true });
  }
  app.exit(process.exitCode || 0);
});
