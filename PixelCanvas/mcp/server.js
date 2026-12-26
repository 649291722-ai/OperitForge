#!/usr/bin/env node
/* pixel-mcp —— 像素画布的 MCP 备用壳（stdio，零依赖）
 *
 * 定位：备用接口。给 Codex / Claude Desktop / 其他支持 MCP 的前端用。
 *       不注册进 Operit；需要时手动拉起。
 * 复用：../core/pixelcore.js（同一个纯 JS 内核，与 Operit 壳共用）
 * 差异：这里用 Node 原生 fs 读写，而 Operit 壳用 Tools.Files ——
 *       内核一行未改，证明它不带任何平台依赖。
 *
 * 启动：node server.js  （由 MCP 客户端按 stdio 拉起）
 * 环境：PIXEL_CANVAS_ROOT 可覆盖默认画布目录
 */
'use strict';
const readline = require('readline');
const fs = require('fs');
const path = require('path');
const Core = require(path.join(__dirname, '..', 'core', 'pixelcore.js'));

const ROOT = process.env.PIXEL_CANVAS_ROOT || '/sdcard/Download/Operit/pixel_canvas';
const SERVER_INFO = { name: 'pixel-canvas', version: Core.VERSION || '0.2.0' };

function ensureDir() { try { fs.mkdirSync(ROOT, { recursive: true }); } catch (e) { } }
function canvasPath(name) { return path.join(ROOT, String(name || 'default') + '.json'); }
function loadCanvas(name) {
    try { return Core.Canvas.fromJSON(JSON.parse(fs.readFileSync(canvasPath(name), 'utf8'))); }
    catch (e) { return null; }
}
function saveCanvas(name, cv, keepBak) {
    ensureDir();
    const p = canvasPath(name);
    if (keepBak !== false) { try { if (fs.existsSync(p)) fs.writeFileSync(p + '.bak', fs.readFileSync(p)); } catch (e) { } }
    try { fs.writeFileSync(p, JSON.stringify(cv.toJSON())); return true; } catch (e) { return false; }
}
function readText(p) { try { return fs.readFileSync(p, 'utf8'); } catch (e) { return null; } }
function writeText(p, s) { try { ensureDir(); fs.writeFileSync(p, s); return true; } catch (e) { return false; } }
function writeBin(p, bytes) { try { ensureDir(); fs.writeFileSync(p, Buffer.from(bytes)); return true; } catch (e) { return false; } }

// ================= 参数辅助 =================
function splitArgs(s) {
    const out = []; let cur = '', q = null;
    for (let i = 0; i < s.length; i++) {
        const ch = s.charAt(i);
        if (q) { if (ch === q) q = null; else cur += ch; }
        else if (ch === '"' || ch === "'") q = ch;
        else if (/\s/.test(ch)) { if (cur) { out.push(cur); cur = ''; } }
        else cur += ch;
    }
    if (cur) out.push(cur);
    return out;
}
function opt(A, name, def) { const i = A.indexOf(name); return (i >= 0 && A[i + 1] != null) ? A[i + 1] : def; }
function flag(A, name) { return A.indexOf(name) >= 0; }
function num(s, d) { const v = parseFloat(s); return isNaN(v) ? d : v; }

// ================= 命令执行（与 Operit 壳同源，仅 IO 层不同） =================
const HELP = '画布: new W H [--pal 名] [--bg 色] / info / clear / dump / undo\n原语: pset / rect / rrect / oval / line / poly / curve\n编辑: fill / outline / replace / symmetrize\n变换: mirrorh / mirrorv / shift / rotate / crop / resize / up / down\n选区: copyr / paster / mover / clearr / clearo / replr / mirrorr\n效果: shade / spots / dither / aa / quantize / clean\n输出: save / show / sheet / help';

async function exec(line, canvasName) {
    const raw = String(line == null ? '' : line).trim();
    if (!raw) return 'EMPTY';
    const A = splitArgs(raw);
    const cmd = String(A[0] || '').toLowerCase();
    const name = canvasName || 'default';

    if (cmd === 'help') return HELP;

    if (cmd === 'new') {
        const w = Math.max(1, parseInt(A[1], 10) || 32);
        const h = Math.max(1, parseInt(A[2], 10) || 32);
        const pal = opt(A, '--pal', 'db16');
        const cv = new Core.Canvas(w, h, pal);
        const bg = opt(A, '--bg', null);
        if (bg) cv.clear(Core.resolveColor(bg, pal));
        saveCanvas(name, cv, false);
        return 'new ' + cv.info();
    }

    let cv = loadCanvas(name);
    if (cmd === 'info' || cmd === 'size') return cv ? cv.info() : 'no canvas';
    if (cmd === 'dump') return cv ? (cv.info() + '\n' + cv.dump()) : 'no canvas';
    if (cmd === 'undo') {
        const bak = readText(canvasPath(name) + '.bak');
        if (!bak) return 'no backup';
        writeText(canvasPath(name), bak);
        return 'undone';
    }
    if (!cv) return 'no canvas: run [new W H] first';

    const C = function (s) { return Core.resolveColor(s, cv.pal); };
    cv.snap();
    let out = 'ok';

    if (cmd === 'pset') { cv.pset(num(A[1], 0), num(A[2], 0), C(A[3])); out = 'pset'; }
    else if (cmd === 'rect') { cv.rect(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0), C(A[5])); out = 'rect'; }
    else if (cmd === 'rrect') { cv.rrect(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0), num(A[5], 1), C(A[6])); out = 'rrect'; }
    else if (cmd === 'oval') { cv.oval(num(A[1], 0), num(A[2], 0), num(A[3], 1), num(A[4], 1), C(A[5])); out = 'oval'; }
    else if (cmd === 'line') { cv.line(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0), C(A[5])); out = 'line'; }
    else if (cmd === 'poly') { cv.poly(Core.parsePoints(A[1]), C(A[2])); out = 'poly'; }
    else if (cmd === 'curve') { out = 'curve ' + cv.curve(Core.parsePoints(A[1]), C(A[2])) + ' px'; }
    else if (cmd === 'fill') { out = 'fill ' + cv.fill(num(A[1], 0), num(A[2], 0), C(A[3])) + ' px'; }
    else if (cmd === 'outline') { out = 'outline ' + cv.outline(C(A[1])) + ' px'; }
    else if (cmd === 'replace') { out = 'replace ' + cv.replace(C(A[1]), C(A[2])) + ' px'; }
    else if (cmd === 'symmetrize') { out = 'symmetrize ' + cv.symmetrize(flag(A, '--v') ? 'v' : 'h') + ' px'; }
    else if (cmd === 'clear') { cv.clear(A[1] ? C(A[1]) : null); out = 'cleared'; }
    else if (cmd === 'mirrorh') { cv.mirrorH(); out = 'mirrorh'; }
    else if (cmd === 'mirrorv') { cv.mirrorV(); out = 'mirrorv'; }
    else if (cmd === 'shift') { cv.shift(num(A[1], 0), num(A[2], 0)); out = 'shift'; }
    else if (cmd === 'rotate') { cv.rotate90(parseInt(A[1], 10) || 1); out = 'rotate'; }
    else if (cmd === 'crop') { out = cv.crop(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0)); }
    else if (cmd === 'resize') { out = cv.resize(parseInt(A[1], 10) || cv.w, parseInt(A[2], 10) || cv.h); }
    else if (cmd === 'up') { out = cv.upscale(parseInt(A[1], 10) || 2); }
    else if (cmd === 'down') { out = cv.downscale(parseInt(A[1], 10) || 2); }
    else if (cmd === 'copyr') {
        const b = cv.copyRect(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0));
        writeText(path.join(ROOT, name + '.clip.json'), JSON.stringify({ w: b.w, h: b.h, x: b.x, y: b.y, data: Array.prototype.slice.call(b.data) }));
        out = 'copied ' + b.w + 'x' + b.h;
    }
    else if (cmd === 'paster') {
        const t = readText(path.join(ROOT, name + '.clip.json'));
        if (!t) out = 'clipboard empty';
        else { const o = JSON.parse(t); cv.paste({ w: o.w, h: o.h, x: o.x, y: o.y, data: Int16Array.from(o.data) }, num(A[1], 0), num(A[2], 0)); out = 'pasted'; }
    }
    else if (cmd === 'mover') { cv.moveRect(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0), num(A[5], 0), num(A[6], 0)); out = 'moved'; }
    else if (cmd === 'clearr') { out = 'clearr ' + cv.clearRect(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0)) + ' px'; }
    else if (cmd === 'clearo') { out = 'clearo ' + cv.clearOval(num(A[1], 0), num(A[2], 0), num(A[3], 1), num(A[4], 1)) + ' px'; }
    else if (cmd === 'replr') { out = 'replr ' + cv.replaceRect(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0), C(A[5]), C(A[6])) + ' px'; }
    else if (cmd === 'mirrorr') { cv.mirrorRect(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0), flag(A, '--v')); out = 'mirrored'; }
    else if (cmd === 'shade') {
        const ramp = String(A[1] || '').split(/[\s,]+/).filter(Boolean).map(function (s) { return C(s); });
        if (!ramp.length) { ramp.push(C('7')); ramp.push(C('5')); ramp.push(C('2')); }
        out = 'shade ' + cv.shade(ramp, {
            light: opt(A, '--light', 'tl'), mode: opt(A, '--mode', 'both'),
            depth: parseInt(opt(A, '--depth', '1'), 10) || 1, area: Core.parseArea(opt(A, '--area', null))
        }) + ' px';
    }
    else if (cmd === 'spots') {
        out = 'spots ' + cv.spots(C(A[1]), {
            count: parseInt(opt(A, '--n', '12'), 10) || 12, size: parseInt(opt(A, '--size', '1'), 10) || 1,
            seed: parseInt(opt(A, '--seed', '1'), 10) || 1, area: Core.parseArea(opt(A, '--area', null))
        }) + ' px';
    }
    else if (cmd === 'dither') {
        out = 'dither ' + cv.dither(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0), C(A[5]), C(A[6]), {
            pattern: opt(A, '--pattern', 'checker'), seed: parseInt(opt(A, '--seed', '7'), 10) || 7
        }) + ' px';
    }
    else if (cmd === 'aa') { out = 'aa ' + cv.aa(C(A[1]), Core.parseArea(opt(A, '--area', null))) + ' px'; }
    else if (cmd === 'quantize') { out = 'quantize ' + cv.quantize(parseInt(A[1], 10) || 8) + ' px'; }
    else if (cmd === 'clean') { out = 'clean ' + cv.clean(A[1] != null ? parseInt(A[1], 10) : 1) + ' px'; }
    else if (cmd === 'save' || cmd === 'show') {
        const scale = Math.max(1, parseInt(opt(A, '--scale', '4'), 10) || 4);
        const p = opt(A, '--out', path.join(ROOT, name + '.png'));
        const okw = writeBin(p, cv.toPNG(scale));
        out = (okw ? 'saved ' : 'WRITE-FAIL ') + p;
    }
    else if (cmd === 'sheet') {
        const outName = A[1] || 'sheet';
        const cols = parseInt(A[2], 10) || 1;
        const scale = Math.max(1, parseInt(opt(A, '--scale', '4'), 10) || 4);
        const list = [];
        for (let i = 3; i < A.length; i++) {
            if (String(A[i]).charAt(0) === '-') continue;
            const c2 = loadCanvas(A[i]);
            if (c2) list.push(c2);
        }
        if (!list.length) out = 'no frames';
        else {
            const m = Core.mergeCanvases(list, cols, scale);
            const p = path.join(ROOT, outName + '.png');
            const okw = writeBin(p, m.png);
            out = (okw ? 'sheet ' : 'WRITE-FAIL ') + p + ' | ' + m.w + 'x' + m.h + ' | frames ' + list.length;
        }
    }
    else if (cmd === 'recipe') {
        const nm = A[1];
        if (!nm || nm === 'list') return 'recipes: ' + Object.keys(RECIPES).join(', ');
        if (!RECIPES[nm]) return 'no recipe: ' + nm;
        if (!flag(A, '--stamp')) return '【recipe ' + nm + ' · 仅作参考，未落笔】' + String.fromCharCode(10) + RECIPES[nm];
        return '【recipe ' + nm + ' · stamp】' + String.fromCharCode(10) + RECIPES[nm];
    }
    else { return 'unknown command: ' + cmd + ' (try help)'; }

    if (cmd !== 'save' && cmd !== 'show' && cmd !== 'sheet') saveCanvas(name, cv, true);
    return out + ' | ' + cv.info();
}


// ================= 内置画法库（recipe）：一次调用出一整张图 =================
const RECIPES = {
    cat: [
        'curve "22,29 28,28 30,23 29,18" 9',
        'oval 16 25 9 7 9',
        'oval 16 13 8.5 7.5 9',
        'poly "8.5,9 11,1.5 14.5,6.5" 9',
        'poly "23.5,9 21,1.5 17.5,6.5" 9',
        'poly "10,8 11.2,4 13,7" 4',
        'poly "22,8 20.8,4 19,7" 4',
        'oval 16 24 5.5 5 15',
        'rect 11.5 28 14 31 9',
        'rect 18 28 20.5 31 9',
        'rect 11 30 14 31 15',
        'rect 18 30 21 31 15',
        'rect 11 19 21 19 4',
        'rect 12.5 21.5 19.5 21.5 4',
        'outline 0',
        'oval 12 13 1.3 1.8 0',
        'oval 20 13 1.3 1.8 0',
        'pset 12 12 15',
        'pset 20 12 15',
        'poly "15.5,15.5 16.5,15.5 16,16.5" 4',
        'line 16 16.5 16 17.5 0',
        'line 9 15 5 14 0',
        'line 9 16.5 5 17 0',
        'line 23 15 27 14 0',
        'line 23 16.5 27 17 0'
    ].join('; ')
};

// ================= 批量执行（支持 ; 或换行分隔多条命令） =================
async function execBatch(text, canvasName) {
    const raw = String(text == null ? '' : text);
    const NL = String.fromCharCode(10);
    const lines = raw.replace(new RegExp(NL, 'g'), ';').split(';').map(function (s) { return s.trim(); }).filter(Boolean);
    if (lines.length === 0) return 'EMPTY';
    if (lines.length === 1) return await exec(lines[0], canvasName);
    const outs = [];
    let last = '';
    for (let i = 0; i < lines.length; i++) {
        try {
            const r = await exec(lines[i], canvasName);
            last = String(r);
            outs.push(last.split(' | canvas ')[0]);
        } catch (e) {
            outs.push('ERR[' + lines[i] + ']: ' + String((e && e.message) || e));
        }
    }
    return outs.join(NL) + NL + '---' + NL + '(批量 ' + lines.length + ' 条) ' + last;
}

// ================= MCP 协议（stdio / newline-delimited JSON-RPC） =================
const TOOLS = [{
    name: 'pixel',
    description: '像素画布（给 AI 用）。' + '【效率】一次可传多条命令（用 ; 分隔），禁止用 pset 逐点拼形状（形状用 rect/rrect/oval/line/poly/curve）。' + '【绘制流程·7步】①规划(尺寸/形体/配色亮中暗/细节清单) ②起形(只用大形状摆比例，看一眼不对就改) ③上底色 ④手画明暗(shade只管边缘一圈，亮暗面必须手画) ⑤加细节(眼鼻嘴花纹腮红耳内) ⑥描边(细节要放在描边之后) ⑦自检+改(最多3轮：dump看结构/show看图)' + '【调用次数】一批能写完的一次发完；看图只在起形后与完成时；目标最多3次，能用 recipe 的用 recipe（1 次）。' + '【铁律】禁止“堆几个形状+shade就跑”；目标不是跑完命令，是画出一张好看的；用户要特定的/新的/不一样的东西时，必须自己手写命令，不许拿现成配方硬凑。' + '【命令】new/info/clear/dump/undo/pset/rect/rrect/oval/line/poly/curve/fill/outline/replace/symmetrize/mirrorh/mirrorv/shift/rotate/crop/resize/up/down/copyr/paster/mover/clearr/clearo/replr/mirrorr/shade/spots/dither/aa/quantize/clean/save/show/sheet/recipe/help',
    inputSchema: {
        type: 'object',
        properties: {
            command: { type: 'string', description: '要执行的命令，如 new 32 32 --pal db16' },
            canvas: { type: 'string', description: '画布名（默认 default）' }
        },
        required: ['command']
    }
}];

function send(obj) { process.stdout.write(JSON.stringify(obj) + '\n'); }

async function handle(msg) {
    const id = (msg && msg.id !== undefined) ? msg.id : null;
    const method = msg && msg.method;

    if (method === 'initialize') {
        return { jsonrpc: '2.0', id: id, result: {
            protocolVersion: (msg.params && msg.params.protocolVersion) || '2024-11-05',
            capabilities: { tools: {} },
            serverInfo: SERVER_INFO
        } };
    }
    if (method === 'notifications/initialized' || method === 'initialized') return null;
    if (method === 'ping') return { jsonrpc: '2.0', id: id, result: {} };
    if (method === 'tools/list') return { jsonrpc: '2.0', id: id, result: { tools: TOOLS } };
    if (method === 'tools/call') {
        const p = msg.params || {};
        const args = p.arguments || {};
        if (p.name !== 'pixel') {
            return { jsonrpc: '2.0', id: id, result: { content: [{ type: 'text', text: 'unknown tool: ' + p.name }], isError: true } };
        }
        try {
            let cmdStr = String(args.command == null ? '' : args.command);
            if (/--stamp/.test(cmdStr)) {
                const mt = cmdStr.match(/recipe[ ]+([A-Za-z0-9_]+)/);
                if (mt && RECIPES[mt[1]]) cmdStr = cmdStr.split(mt[0]).join(RECIPES[mt[1]]);
            }
            const out = await execBatch(cmdStr, args.canvas);
            return { jsonrpc: '2.0', id: id, result: { content: [{ type: 'text', text: String(out) }] } };
        } catch (e) {
            return { jsonrpc: '2.0', id: id, result: { content: [{ type: 'text', text: 'ERROR: ' + String((e && e.message) || e) }], isError: true } };
        }
    }
    if (id === null) return null;
    return { jsonrpc: '2.0', id: id, error: { code: -32601, message: 'Method not found: ' + method } };
}

const rl = readline.createInterface({ input: process.stdin });
rl.on('line', function (line) {
    const t = String(line || '').trim();
    if (!t) return;
    let msg;
    try { msg = JSON.parse(t); } catch (e) { return; }
    Promise.resolve().then(function () { return handle(msg); }).then(function (res) {
        if (res) send(res);
    }).catch(function (e) {
        if (msg && msg.id != null) send({ jsonrpc: '2.0', id: msg.id, error: { code: -32603, message: String((e && e.message) || e) } });
    });
});

process.stderr.write('pixel-mcp ready | root=' + ROOT + ' | core=' + (Core.VERSION || '?') + '\n');
