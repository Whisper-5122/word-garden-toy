import { readFile, readdir, lstat } from 'node:fs/promises';
import { resolve, dirname, relative, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const docs = resolve(root, 'docs');
const mount = '/word-garden-toy/';
const origin = 'https://release-check.invalid';
const failures = [];
const checkedReferences = new Set();
const files = [];
const textTypes = new Set(['.js', '.mjs', '.html', '.css', '.json', '.txt', '.md']);
const privatePart = /^(?:\.runtime|\.env(?:\..*)?|\.git|\.cache|node_modules|evidence|backups?|outputs?|dist|\.DS_Store)$/i;
const privateFile = /(?:\.(?:sqlite(?:-[a-z]+)?|db|pem|key|log|zip)$|(?:admin[-_]?key|qa[-_]?cookie)|(?:^|[-_])(?:records?|backup|session|family-export)(?:[-_.]))/i;
const secretPatterns = [
  [/-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/g, '私钥内容'],
  [/\b(?:gh[pousr]_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{25,})\b/g, 'GitHub 凭据'],
  [/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, '云访问密钥'],
  [/(?:api[_-]?key|secret|adminKey|parentToken)\s*[:=]\s*["'][A-Za-z0-9_+/-]{25,}["']/gi, '疑似硬编码凭据'],
  [/(?:\/Users\/|\/Volumes\/)[^\s"'<>]+/g, '本机绝对路径'],
];

function fail(file, source, index, message) {
  const line = source ? source.slice(0, index).split('\n').length : 1;
  failures.push(`${relative(root, file).split(sep).join('/')}:${line}: ${message}`);
}

async function walk(dir) {
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const path = resolve(dir, item.name);
    if (item.isSymbolicLink()) { fail(path, '', 0, '发布目录禁止符号链接'); continue; }
    if (privatePart.test(item.name) || privateFile.test(item.name)) fail(path, '', 0, '发布目录包含私密或非发布文件');
    if (item.isDirectory()) await walk(path); else if (item.isFile()) files.push(path);
  }
}

async function checkReference(value, file, source, index, kind = 'resource') {
  if (!value || value.startsWith('#') || /^(?:data|blob):/i.test(value)) return;
  if (value.includes('${') || /[<>]/.test(value)) return;
  if (kind === 'link' && /^(?:https?:|mailto:)/i.test(value)) return;
  let url;
  try { url = new URL(value, `${origin}${mount}${relative(docs, file).split(sep).join('/')}`); }
  catch { fail(file, source, index, `无效资源路径 ${value}`); return; }
  if (url.origin !== origin) { fail(file, source, index, `静态页面不应加载外部资源 ${value}`); return; }
  if (!url.pathname.startsWith(mount)) { fail(file, source, index, `路径跳出了 ${mount}：${value}`); return; }
  const target = resolve(docs, decodeURIComponent(url.pathname.slice(mount.length)));
  if (!(target === docs || target.startsWith(docs + sep))) { fail(file, source, index, `路径越界 ${value}`); return; }
  const refKey = `${file}:${value}`;
  if (checkedReferences.has(refKey)) return;
  checkedReferences.add(refKey);
  try {
    const info = await lstat(target);
    if (info.isSymbolicLink()) throw new Error('symlink');
    if (info.isDirectory()) await lstat(resolve(target, 'index.html'));
  } catch { fail(file, source, index, `找不到本地资源 ${value}`); }
}

function scanSecrets(file, source) {
  for (const [pattern, label] of secretPatterns) {
    pattern.lastIndex = 0;
    for (const match of source.matchAll(pattern)) fail(file, source, match.index, `发现${label}（不显示内容）`);
  }
}

async function inspect(file) {
  if (!textTypes.has(extname(file))) return;
  const source = await readFile(file, 'utf8');
  scanSecrets(file, source);
  // Detect actual networking entry points, not localApi('/api/...') strings.
  if (/\.(?:m?js|html)$/.test(file)) {
    const network = /\b(?:fetch|sendBeacon|WebSocket|EventSource|XMLHttpRequest|importScripts)\s*\(|\[\s*["'](?:fetch|sendBeacon|WebSocket|EventSource|XMLHttpRequest)["']\s*\]/g;
    for (const match of source.matchAll(network)) fail(file, source, match.index, '静态本地记录版本禁止网络数据调用；请检查真实调用点');
  }
  if (/\.(?:m?js)$/.test(file)) {
    const imports = /\b(?:import|export)\s+(?:[^;\n]*?\s+from\s*)?["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']/g;
    for (const match of source.matchAll(imports)) {
      const specifier = match[1] || match[2];
      if (!specifier.startsWith('.') && !specifier.startsWith('/')) fail(file, source, match.index, `浏览器模块不能直接加载包名 ${specifier}`);
      else await checkReference(specifier, file, source, match.index);
    }
  }
  // HTML also appears inside JS template strings. Dynamic expressions are tested in the browser.
  const attributes = /(?<![\w-])(src|href|poster|action)\s*=\s*["']([^"']+)["']/g;
  for (const match of source.matchAll(attributes)) {
    if (match[1] === 'action' && match[2] !== '#') fail(file, source, match.index, '静态版本不应通过表单上传数据');
    else await checkReference(match[2], file, source, match.index, match[1] === 'href' ? 'link' : 'resource');
  }
  for (const match of source.matchAll(/url\(\s*["']?([^\s)'";]+)["']?\s*\)/g)) await checkReference(match[1], file, source, match.index);
  // Literal media paths in JS constants and new Audio/new URL calls.
  const literals = /(["'`])((?:\.?\.?\/)?(?:audio|motion|characters|docs)\/[^"'`\n]+|\.?\.?\/[^"'`\n]+\.(?:js|mjs|css|png|jpe?g|svg|webp|mp[34]|m4a|html)(?:[?#][^"'`\n]*)?)\1/g;
  for (const match of source.matchAll(literals)) {
    const value = match[2];
    if (value.startsWith('/') && !value.startsWith(mount)) fail(file, source, match.index, `根绝对路径不适配项目站：${value}`);
    if (value.includes('${')) continue;
    if (/\.[a-z0-9]+(?:[?#]|$)/i.test(value)) await checkReference(value, file, source, match.index);
    else if (/(?:^|\/)motion\//.test(value)) {
      await checkReference(`${value}.mp4`, file, source, match.index);
      await checkReference(`${value}-poster.png`, file, source, match.index);
    }
  }
}

try {
  await walk(docs);
  if (!files.includes(resolve(docs, 'index.html'))) fail(resolve(docs, 'index.html'), '', 0, '缺少入口');
  for (const file of files) await inspect(file);
  const manifestFile = resolve(docs, 'audio/manifest.json');
  if (files.includes(manifestFile)) {
    const source = await readFile(manifestFile, 'utf8');
    try {
      const manifest = JSON.parse(source);
      for (const item of Object.values(manifest.prompts || {})) {
        if (typeof item.file !== 'string') { fail(manifestFile, source, 0, '语音清单项目缺少文件名'); continue; }
        await checkReference(`./${item.file}`, manifestFile, source, source.indexOf(item.file));
      }
    } catch { fail(manifestFile, source, 0, '语音清单不是有效 JSON'); }
  }
  // Once this directory is a repository, also reject already tracked private files.
  let gitRoot = '';
  try { gitRoot = execFileSync('git', ['-C', root, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch {}
  if (resolve(gitRoot || '/') === root) {
    const tracked = execFileSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
    for (const path of tracked) {
      if (path.split('/').some(part => privatePart.test(part) || privateFile.test(part))) fail(resolve(root, path), '', 0, 'Git 已追踪私密或非发布文件，.gitignore 不会自动移除它');
    }
  }
} catch (error) {
  failures.push(`检查无法完成：${error.message}`);
}

if (failures.length) {
  console.error(`静态发布检查失败（${failures.length}项）：\n${[...new Set(failures)].join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`静态发布检查通过：${files.length}个文件，${checkedReferences.size}条本地引用，项目路径 ${mount}。`);
  console.log('未发现发布目录私密文件或网络数据调用；动态交互与真机访问仍需浏览器验收。');
}
