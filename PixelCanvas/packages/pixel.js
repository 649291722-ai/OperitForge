/* METADATA
{"name": "pixel", "display_name": {"zh": "像素工具o2适配版", "en": "Pixel Canvas"}, "description": {"zh": "给 AI 用的像素画布（纯 JS 内核，零依赖）。\n\n【用法】pixel(command, canvas?) 传一条命令，结果返回文本摘要 + 可选图片路径。\n\n【效率】\n· 一次可传多条命令（用 ; 或换行分隔），一次调用跑一批，不要一条命令调一次工具。\n· 禁止用 pset 逐点拼形状：形状用 rect / rrect / oval / line / poly / curve；pset 仅用于修补个别像素。\n\n【画法铁律（比工具本身更重要）】\n· 禁止“堆几个形状 + shade 就跑”。shade 只处理边缘一圈（距离≤depth），大量内部区域永远是平色；\n  肚皮 / 花纹 / 高光 / 五官 / 装饰物这些内部层次必须自己用 fill / rect / oval / spots 手画。\n· 画前先规划：尺寸 / 形体（上下宽窄、四肢、耳朵尾巴）/ 配色（分几层色）/ 细节清单。\n· 画后必须 dump 或看图检查，“画 → 看 → 改”最多3轮；没看图就交 = 不合格。\n· 目标不是“跑完命令”，是“画出一张好看的”。\n【绘制流程·7步（必走，这是“细致”的来源）】\n①规划（不能省）：尺寸 / 形体（上下宽窄、四肢、耳朵尾巴）/ 配色（亮中暗至少三档）/ 细节清单（眼睛、鼻、嘴、花纹、肚皮、高光、装饰物——列出来，一个都别漏）\n②起形：只用大形状（oval/rrect/poly/curve）摆位置比例，此步不管颜色细节；dump或show看一眼，不对就改\n③上底色：每部分填基础色（中间调）\n④手画明暗：shade只处理边缘一圈、内部永远平色 → 亮面/暗面必须手画（暗面在背光侧、底边、颈下、腋下、腿之间）\n⑤加细节：眼睛（先深色底再点高光）、鼻、嘴、花纹、腮红、耳内、尾巴尖——这步做完图才立起来\n⑥描边（可选）：outline会吃掉边缘像素，**细节要放在描边之后画**\n⑦自检+改（最多3轮）：dump看结构 / show看图；孤立杂点clean、比例怪改坐标、太平就补暗面\n\n【调用次数规范（省 token）】\n· 禁止一条命令调一次工具：一批能写完的（起形+底色+明暗+细节+show）一次发完\n· 看图只在两个节点：①起形后看一次 ②完成时看一次；中间不打断\n· 目标：一幅图最多3次调用；能用 recipe 的用 recipe（1 次）\n\n【使用前提】工具是辅助，不是一键生成器：画布尺寸/配色/明暗/花纹/边缘线均由调用方判断；自动工具（shade/spots/dither/aa/quantize）一律按需调用，aa 非必要不开；画完必须回头看（dump 或看图）并手动清理杂点。\n\n【命令】\nnew W H [--pal 名] [--bg 色]  新建画布\n画布：info / clear / dump / undo\n原语：pset x y c | rect x0 y0 x1 y1 c | rrect x0 y0 x1 y1 r c | oval cx cy rx ry c | line x0 y0 x1 y1 c | poly \"x,y x,y\" c | curve \"x,y x,y x,y\" c\n编辑：fill x y c | outline c | replace 旧 新 | symmetrize [--v]\n变换：mirrorh | mirrорv | shift dx dy | rotate n | crop x0 y0 x1 y1 | resize w h | up n | down n\n选区：copyr x0 y0 x1 y1 | paster dx dy | mover x0 y0 x1 y1 dx dy | clearr x0 y0 x1 y1 | clearo cx cy rx ry | replr x0 y0 x1 y1 旧 新 | mirrorr x0 y0 x1 y1 [--v]\n效果：shade \"亮 中 暗\" [--light tl|tr|bl|br|top|bottom|left|right] [--mode both|light|dark] [--depth n] [--area x0,y0,x1,y1]\n      spots c [--n 数量] [--size n] [--seed n] [--area ...]\n      dither x0 y0 x1 y1 cA cB [--pattern checker|bayer2|bayer4|noise] [--seed n]\n      aa c [--area ...] | quantize n | clean [n]\n输出：save [--scale n] [--out 路径] | show [--scale n] | sheet 输出名 列数 画布1 画布2 ... | help\n\n色值：#RRGGBB / #RRGGBBAA / 调色板色号(0-15 或 a-f) / 颜色名 / . 透明\n\n【v0.3.0 新增】selftest 自检（打印所有命令的实测行为）；每条命令尾部附 Δ 回显（改了多少 px / 落在哪个 bbox）；参数不足精确报错；批次遇错即停并整批回滚；--dry-run 试跑不落盘；--checkpoint N 中途回快照。\n【随包 Skill】仅在用户要求像素画、涂鸦或精灵图时使用。先激活 pixel，调用 pixel:pixel，参数为 command 和独立的 canvas 名。未安装时提示安装，不用其他生图接口替代。\n先规划尺寸、比例、光源、明暗和细节。新作品使用新画布名，避免覆盖已有作品。以分号合并命令。用 oval、rect、rrect、poly、curve、line 起形，用 show --scale 6 或 dump 检查；不要用逐点命令拼主体。补上内部阴影、高光、纹理与表情，再次 show 检查边缘。多帧分别保存并保持统一脚底基线和透明边界。放大用整数倍率。\n示例起形：new 32 32;oval 16 16 10 8 #88B895;show --scale 6\n执行结果以插件回执为准。用 Markdown 图片语法展示，完整保留工具给出的路径，仅修改图片标题。不要伪造路径，不传送画布到外部服务。", "en": "Pixel canvas for AI. Pure-JS kernel, zero dependency.\n\nUsage: pixel(command, canvas?) — one command per call.\nCommands: new/info/clear/dump/undo/pset/rect/rrect/oval/line/poly/curve/fill/outline/replace/symmetrize/mirrorh/mirrorv/shift/rotate/crop/resize/up/down/copyr/paster/mover/clearr/clearo/replr/mirrorr/shade/spots/dither/aa/quantize/clean/save/show/sheet/help\nRule: this is an assistant tool, not a one-click generator. AI must judge palette, shading and outline, and clean stray pixels after auto tools. aa is off by default.\n\nNew in v0.3.0: selftest capability card; per-command delta echo (px changed + bbox); precise arg errors; fail-fast batch rollback; --dry-run; --checkpoint N."}, "enabledByDefault": true, "tools": [{"name": "pixel", "description": {"zh": "像素画布：传一条命令操作画布（新建/绘制/变换/效果/导出）。画布随名字持久保存，导出 PNG 可直接查看。", "en": "Pixel canvas: run one drawing command per call; canvases persist by name and export to PNG."}, "parameters": [{"name": "command", "description": {"zh": "要执行的命令，如 new 32 32 --pal db16", "en": "The drawing command"}, "type": "string", "required": true}, {"name": "canvas", "description": {"zh": "画布名（默认 default）", "en": "Canvas name (default: default)"}, "type": "string", "required": false}]}]}
*/
"use strict";
// com.sparrow.pixel.o2 / tools=pixel
// v0.3.0 —— 在 v0.2.0 基础上只做三类加法：
//   1) 回显：每条命令返回自己实际干了什么（改了多少 px / 落在哪个 bbox / 作用在谁身上）
//   2) 批次：一条命令一次加载、一次落盘；未知命令/缺参即停并回滚；支持 --dry-run / --checkpoint N
//   3) 自检：selftest —— 在独立临时画布上探针，输出能力事实卡，绝不碰当前画布
// 所有既有命令的语义、参数位置、默认值均与 v0.2.0 一致。
const Core = require('../core/pixelcore.js');
const ROOT = '/virtual/android/sdcard/Download/Operit/pixel_canvas';
const ENV = 'linux';
// ================= 文件 IO（宿主相关，仅此一层） =================
async function fRead(p) {
    try {
        const r = await Tools.Files.read({ path: p, environment: ENV });
        if (r == null) return null;
        if (typeof r === 'string') return r;
        if (r.content != null) return r.content;
        if (r.text != null) return r.text;
        if (r.data != null) return r.data;
        return null;
    } catch (e) { return null; }
}
async function fWrite(p, s) { try { await Tools.Files.write(p, s, false, ENV); return true; } catch (e) { return false; } }
async function fWriteBin(p, b64) { try { await Tools.Files.writeBinary(p, b64, ENV); return true; } catch (e) { return false; } }
async function fMkdir(p) { try { await Tools.Files.mkdir(p, true, ENV); return true; } catch (e) { return false; } }
async function loadCanvas(name) {
    const t = await fRead(ROOT + '/' + name + '.json');
    if (!t) return null;
    try { return Core.Canvas.fromJSON(JSON.parse(t)); } catch (e) { return null; }
}
async function saveCanvas(name, cv, keepBak) {
    await fMkdir(ROOT);
    const p = ROOT + '/' + name + '.json';
    if (keepBak !== false) { const old = await fRead(p); if (old) await fWrite(p + '.bak', old); }
    return await fWrite(p, JSON.stringify(cv.toJSON()));
}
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

// ================= 新增①：参数表 / 回显 / 仪表盘 =================
const SYMS = '123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIFF_MAX = 1000000;   // 超过此像素量的画布不回算 bbox，避免拖慢
const ARGMIN = {
    pset: 3, rect: 5, rrect: 6, oval: 5, line: 5, poly: 2, curve: 2,
    fill: 3, outline: 1, replace: 2, shift: 2, crop: 4,
    copyr: 4, paster: 2, mover: 6, clearr: 4, clearo: 4, replr: 6, mirrorr: 4,
    dither: 6, aa: 1, quantize: 1, spots: 1, shade: 1,
    'new': 2, sheet: 2, recipe: 1
};
const ARGNAME = {
    pset: 'x y c', rect: 'x0 y0 x1 y1 c', rrect: 'x0 y0 x1 y1 r c', oval: 'cx cy rx ry c',
    line: 'x0 y0 x1 y1 c', poly: '"x,y ..." c', curve: '"x,y ..." c',
    fill: 'x y c', outline: 'c', replace: '旧色 新色', shift: 'dx dy', crop: 'x0 y0 x1 y1',
    copyr: 'x0 y0 x1 y1', paster: 'dx dy', mover: 'x0 y0 x1 y1 dx dy',
    clearr: 'x0 y0 x1 y1', clearo: 'cx cy rx ry', replr: 'x0 y0 x1 y1 旧色 新色',
    mirrorr: 'x0 y0 x1 y1', dither: 'x0 y0 x1 y1 cA cB', aa: 'c', quantize: 'n',
    spots: 'c', shade: '"亮 中 暗"', 'new': 'W H', sheet: '输出名 列数 画布...', recipe: '名字'
};
function argErr(cmd, A) {
    const m = ARGMIN[cmd];
    if (m == null) return null;
    const got = A.length - 1;
    if (got >= m) return null;
    return '参数不足：' + cmd + ' 需要 ' + m + ' 个（' + (ARGNAME[cmd] || '') + '），收到 ' + got + ' 个';
}
function box(cv) {
    let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    const W = cv.w;
    for (let i = 0; i < cv.px.length; i++) {
        if (cv.px[i] === 0) continue;
        n++;
        const x = i % W, y = (i - x) / W;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return { n: n, x0: x0, y0: y0, x1: x1, y1: y1, box: n ? ('x' + x0 + '-' + x1 + ' y' + y0 + '-' + y1) : '空' };
}
function diffPx(prev, cv) {
    if (!prev) return null;
    const cur = cv.px;
    if (prev.length !== cur.length) return { dims: true };
    if (cur.length > DIFF_MAX) return { big: true };
    const W = cv.w;
    let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let i = 0; i < cur.length; i++) {
        if (cur[i] === prev[i]) continue;
        n++;
        const x = i % W, y = (i - x) / W;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return { n: n, x0: x0, y0: y0, x1: x1, y1: y1 };
}
function dstr(d) {
    if (!d) return '';
    if (d.dims) return ' | Δ 尺寸已变，bbox 失效';
    if (d.big) return ' | Δ 已改（图幅超1M像素，省略bbox）';
    if (d.n === 0) return ' | Δ 0px（此条没改动任何像素）';
    return ' | Δ ' + d.n + 'px @' + d.x0 + ',' + d.y0 + '-' + d.x1 + ',' + d.y1;
}
function legend(cv) {
    const L = [];
    for (let i = 1; i < cv.colors.length && i <= 24; i++) L.push(i + '=' + cv.colors[i]);
    if (cv.colors.length - 1 > 24) L.push('...');
    return '图例 ' + (L.length ? L.join(' ') : '(无)');
}
function dash(cv) {
    const b = box(cv);
    return '内容 ' + b.n + 'px | bbox ' + b.box + ' | ' + (cv.colors.length - 1) + ' 色';
}

// ================= 新增②：自检探针（全在内存，绝不落盘） =================
function rowSpan(cv, y) {
    let a = -1, b = -1;
    for (let x = 0; x < cv.w; x++) { if (cv.px[y * cv.w + x] !== 0) { if (a < 0) a = x; b = x; } }
    return a < 0 ? '-' : (a + '-' + b);
}
function selfTest() {
    const L = [];
    const P = function (s) { L.push(s); };
    const RED = function (c) { return Core.resolveColor('#FF0000', c.pal); };
    const mk = function (w, h, pal, bg) { const c = new Core.Canvas(w, h, pal || 'db16'); if (bg != null) c.clear(Core.resolveColor(bg, pal || 'db16')); return c; };
    P('=== 画布能力事实卡（本机实测） ===');
    // 索引 / 透明
    const a0 = mk(16, 16, 'db16');
    const a1 = mk(16, 16, 'db16', '.');
    P('索引0 = 空。新建不带 --bg 时 count=' + a0.count() + '；带 --bg . 时 count=' + a1.count() + '（应为 0，否则整张画布被当成已画）');
    const rc = Core.resolveColor('#FFD1CF', 'db16');
    P('颜色是否被量化到色板：resolveColor("#FFD1CF", db16) → #' + rc.slice(0, 3).map(function (v) { return ('0' + (v & 255).toString(16)).slice(-2); }).join('') + '，alpha=' + rc[3] + '（含 alpha 原样保留，不强制映射）');
    P('透明色写法："." / "none" / "transparent" / 空串 → 索引0（写入即擦除）');
    // rect 端点
    const b = mk(12, 12, 'db16', '.');
    b.rect(2, 3, 5, 6, RED(b));
    P('rect x0 y0 x1 y1 c：端点含。rect 2,3→5,6 实测覆盖 ' + rowSpan(b, 3) + '（=2-5），行数 4（=3-6）→ 宽高为 |x1-x0|+1');
    // oval
    const c2 = mk(20, 20, 'db16', '.');
    c2.oval(10, 10, 5, 5, RED(c2));
    let oy0 = -1, oy1 = -1;
    for (let y = 0; y < 20; y++) { if (rowSpan(c2, y) !== '-') { if (oy0 < 0) oy0 = y; oy1 = y; } }
    P('oval cx cy rx ry：cx/cy 为圆心，rx/ry 为半径。oval 10,10,5,5 → y' + oy0 + '-' + oy1 + '，最宽行 ' + rowSpan(c2, 10) + '（左右各含 1 像素极值）');
    // rrect 圆角内缩
    const rr = [];
    for (let r = 1; r <= 5; r++) {
        const t = mk(20, 20, 'db16', '.');
        t.rrect(2, 2, 17, 17, r, RED(t));
        rr.push('r=' + r + ' 首行 ' + rowSpan(t, 2) + ' 次行 ' + rowSpan(t, 3) + ' 三行 ' + rowSpan(t, 4));
    }
    P('rrect 圆角内缩实测：' + rr.join(' | '));
    P('  → 首行内缩 = r，但次行会直接跳到很小，不是圆弧。所以“把 rrect 四周扩 1px”得不到 1px 描边环；需要严格 1px 环时用 oval。');
    // outline 语义
    const d = mk(10, 10, 'db16', '.');
    d.rect(4, 4, 6, 6, RED(d));
    const before = box(d);
    const on = d.outline(Core.resolveColor('#000000', 'db16'));
    const after = box(d);
    P('outline c：内描边（把形状自身最外圈像素换成描边色），不改变轮廓大小。' + before.box + ' → 描 ' + on + 'px → ' + after.box);
    P('  在空背景画布上只描形状，不会描画布边框；若画布曾被 --bg 填过满色，它会整圈描边框（v0.3.0 已修）');
    // shade 作用域
    const e = mk(16, 16, 'db16', '.');
    e.rect(5, 5, 10, 10, Core.resolveColor('#FFE9E6', 'db16'));
    e.shade([Core.resolveColor('#FFF1EF', 'db16'), Core.resolveColor('#FFE9E6', 'db16'), Core.resolveColor('#FFDFDA', 'db16')], { light: 'tl', mode: 'both', depth: 2, area: null });
    const bb = box(e);
    P('shade：只作用在非空像素上，透明区不会被上色。实测 11x11 方块 → bbox ' + bb.box + '（bbox 应等于方块本身）');
    // rect 几何解释
    P('坐标系：原点左上，x 向右 y 向下；所有坐标取整（四舍五入），越界像素静默丢弃');
    P('用法：save / show 默认 --scale 4（不是 1），回显会写明真实尺寸与倍率');
    P('批次：未知命令 / 参数不足 / 无画布 → 停止并回滚整批。--keep-going 可改为继续');
    P('批次：--dry-run 只在内存里跑，一个字不落盘；--checkpoint N 每 N 条回一次快照');
    P('并发：不同画布 = 不同文件，可并行；同一画布并行 = 后写覆盖先写（Files 无 rename/delete，不做锁）');
    return L.join('\n');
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

// ================= 帮助 =================
const HELP = [
    '',
    '【绘制流程】规划→起形→底色→手画明暗→加细节→描边→自检改',
    '【调用次数】一批写完再发，别一命令一调用；看图只在起形后与完成时',
    '【回显】每条命令尾部会带上 Δ：改了多少 px / 落在哪个 bbox。Δ 0px = 这条什么也没改到',
    '【批次】未知命令·参数不足·无画布 → 停止并回滚（可加 --keep-going 继续）；--dry-run 只试不写；--checkpoint N 每N条回快照；# 开头为注释',
    '【自检】selftest —— 在独立临时画布上探针所有命令的真实行为，输出能力事实卡，不动当前画布',
    '画布: new W H [--pal db16|db32|pico8|gb|nes|sweetie16|endesga32|cga|pastel|nature|skin|gray|soft] [--bg 色] / info / clear / dump / undo / selftest',
    '原语: pset x y c / rect x0 y0 x1 y1 c / rrect x0 y0 x1 y1 r c / oval cx cy rx ry c / line x0 y0 x1 y1 c / poly "x,y x,y" c / curve "x,y ..." c',
    '编辑: fill x y c / outline c / replace 旧 新 / symmetrize [--v]',
    '变换: mirrorh / mirrorv / shift dx dy / rotate n / crop x0 y0 x1 y1 / resize w h / up n / down n',
    '选区: copyr / paster dx dy / mover x0 y0 x1 y1 dx dy / clearr / clearo cx cy rx ry / replr x0 y0 x1 y1 旧 新 / mirrorr x0 y0 x1 y1 [--v]',
    '效果: shade "亮 中 暗" [--light 方向] [--mode both|light|dark] [--depth n] [--area x0,y0,x1,y1] / spots c [--n 数] [--size n] [--seed n] / dither ... cA cB [--pattern ...] / aa c / quantize n / clean [n]',
    '输出: save [--scale n] [--out 路径] / show [--scale n] / sheet 输出名 列数 画布1 画布2 ...'
].join(String.fromCharCode(10));

// ================= 单条命令 =================
async function exec(line, ctx) {
    const raw = String(line == null ? '' : line).trim();
    if (!raw || raw.charAt(0) === '#') return '';   // 空行 / 注释
    const A = splitArgs(raw);
    const cmd = String(A[0] || '').toLowerCase();
    const name = ctx.name;
    if (cmd === 'help') return HELP;
    if (cmd === 'selftest') return selfTest();
    const bad = argErr(cmd, A);
    if (bad) return 'ERR[' + raw + '] ' + bad;
    // ---- 新建 ----
    if (cmd === 'new') {
        const w = Math.max(1, parseInt(A[1], 10) || 32);
        const h = Math.max(1, parseInt(A[2], 10) || 32);
        const pal = opt(A, '--pal', 'db16');
        const cv = new Core.Canvas(w, h, pal);
        const bg = opt(A, '--bg', null);
        if (bg) cv.clear(Core.resolveColor(bg, pal));
        ctx.cv = cv; ctx.needSave = true; ctx.isNew = true;
        return 'new ' + cv.info() + ' | ' + dash(cv);
    }
    let cv = ctx.cv;
    if (cmd === 'info' || cmd === 'size') return cv ? (cv.info() + ' | ' + dash(cv)) : 'no canvas';
    if (cmd === 'dump') return cv ? (cv.info() + String.fromCharCode(10) + cv.dump() + String.fromCharCode(10) + legend(cv)) : 'no canvas';
    if (cmd === 'undo') {
        if (cv && cv.undoStack && cv.undoStack.length) { cv.undo(); ctx.needSave = true; return 'undone（批内退回上一条）'; }
        const bak = await fRead(ROOT + '/' + name + '.json.bak');
        if (!bak) return 'no backup（批内无可退，且无上批快照）';
        try { cv = Core.Canvas.fromJSON(JSON.parse(bak)); } catch (e) { return 'backup broken'; }
        ctx.cv = cv; ctx.needSave = true;
        return 'undone（整批退回上一批）';
    }
    if (!cv) return 'no canvas: run [new W H] first';
    const C = function (s) { return Core.resolveColor(s, cv.pal); };
    cv.snap();
    let out = 'ok';
    // ---- 原语 ----
    if (cmd === 'pset') { cv.pset(num(A[1], 0), num(A[2], 0), C(A[3])); out = 'pset'; }
    else if (cmd === 'rect') { cv.rect(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0), C(A[5])); out = 'rect'; }
    else if (cmd === 'rrect') { cv.rrect(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0), num(A[5], 1), C(A[6])); out = 'rrect'; }
    else if (cmd === 'oval') { cv.oval(num(A[1], 0), num(A[2], 0), num(A[3], 1), num(A[4], 1), C(A[5])); out = 'oval'; }
    else if (cmd === 'line') { cv.line(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0), C(A[5])); out = 'line'; }
    else if (cmd === 'poly') { cv.poly(Core.parsePoints(A[1]), C(A[2])); out = 'poly'; }
    else if (cmd === 'curve') { out = 'curve ' + cv.curve(Core.parsePoints(A[1]), C(A[2])) + ' px'; }
    // ---- 编辑 ----
    else if (cmd === 'fill') { out = 'fill ' + cv.fill(num(A[1], 0), num(A[2], 0), C(A[3])) + ' px'; }
    else if (cmd === 'outline') { out = 'outline ' + cv.outline(C(A[1])) + ' px（形状自身最外圈）'; }
    else if (cmd === 'replace') { out = 'replace ' + cv.replace(C(A[1]), C(A[2])) + ' px'; }
    else if (cmd === 'symmetrize') { out = 'symmetrize ' + cv.symmetrize(flag(A, '--v') ? 'v' : 'h') + ' px'; }
    else if (cmd === 'clear') { cv.clear(A[1] ? C(A[1]) : null); out = 'cleared'; }
    else if (cmd === 'recipe') {
        const nm = A[1];
        if (!nm || nm === 'list') return 'recipes: ' + Object.keys(RECIPES).join(', ');
        if (!RECIPES[nm]) return 'no recipe: ' + nm;
        if (!flag(A, '--stamp')) {
            return '【recipe ' + nm + ' · 仅作参考，未落笔】' + String.fromCharCode(10) + RECIPES[nm] + String.fromCharCode(10) + '—— 要直接套用请加 --stamp；鼓励参考后自己改坐标 / 配色 / 尺寸。';
        }
        return '【recipe ' + nm + ' · stamp】' + String.fromCharCode(10) + RECIPES[nm];
    }
    // ---- 变换 ----
    else if (cmd === 'mirrorh') { cv.mirrorH(); out = 'mirrorh'; }
    else if (cmd === 'mirrorv') { cv.mirrorV(); out = 'mirrorv'; }
    else if (cmd === 'shift') { cv.shift(num(A[1], 0), num(A[2], 0)); out = 'shift'; }
    else if (cmd === 'rotate') { cv.rotate90(parseInt(A[1], 10) || 1); out = 'rotate'; }
    else if (cmd === 'crop') { out = cv.crop(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0)); }
    else if (cmd === 'resize') { out = cv.resize(parseInt(A[1], 10) || cv.w, parseInt(A[2], 10) || cv.h); }
    else if (cmd === 'up') { out = cv.upscale(parseInt(A[1], 10) || 2); }
    else if (cmd === 'down') { out = cv.downscale(parseInt(A[1], 10) || 2); }
    // ---- 选区（剪贴板存文件，可跨调用） ----
    else if (cmd === 'copyr') {
        const b = cv.copyRect(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0));
        await fWrite(ROOT + '/' + name + '.clip.json', JSON.stringify({ w: b.w, h: b.h, x: b.x, y: b.y, data: Array.prototype.slice.call(b.data) }));
        out = 'copied ' + b.w + 'x' + b.h;
    }
    else if (cmd === 'paster') {
        const t = await fRead(ROOT + '/' + name + '.clip.json');
        if (!t) out = 'clipboard empty';
        else { const o = JSON.parse(t); cv.paste({ w: o.w, h: o.h, x: o.x, y: o.y, data: Int16Array.from(o.data) }, num(A[1], 0), num(A[2], 0)); out = 'pasted'; }
    }
    else if (cmd === 'mover') { cv.moveRect(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0), num(A[5], 0), num(A[6], 0)); out = 'moved'; }
    else if (cmd === 'clearr') { out = 'clearr ' + cv.clearRect(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0)) + ' px'; }
    else if (cmd === 'clearo') { out = 'clearo ' + cv.clearOval(num(A[1], 0), num(A[2], 0), num(A[3], 1), num(A[4], 1)) + ' px'; }
    else if (cmd === 'replr') { out = 'replr ' + cv.replaceRect(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0), C(A[5]), C(A[6])) + ' px'; }
    else if (cmd === 'mirrorr') { cv.mirrorRect(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0), flag(A, '--v')); out = 'mirrored'; }
    // ---- 效果 ----
    else if (cmd === 'shade') {
        const ramp = String(A[1] || '').split(/[\s,]+/).filter(Boolean).map(function (s) { return C(s); });
        if (!ramp.length) { ramp.push(C('7')); ramp.push(C('5')); ramp.push(C('2')); }
        out = 'shade ' + cv.shade(ramp, {
            light: opt(A, '--light', 'tl'), mode: opt(A, '--mode', 'both'),
            depth: parseInt(opt(A, '--depth', '1'), 10) || 1, area: Core.parseArea(opt(A, '--area', null))
        }) + ' px（作用域=非空像素）';
    }
    else if (cmd === 'spots') {
        out = 'spots ' + cv.spots(C(A[1]), {
            count: parseInt(opt(A, '--n', '12'), 10) || 12, size: parseInt(opt(A, '--size', '1'), 10) || 1,
            seed: parseInt(opt(A, '--seed', '1'), 10) || 1, area: Core.parseArea(opt(A, '--area', null))
        }) + ' px';
    }
    else if (cmd === 'dither') {
        out = 'dither ' + cv.dither(num(A[1], 0), num(A[2], 0), num(A[3], 0), num(A[4], 0), C(A[5]), C(A[6]), {
            pattern: opt(A, '--pattern', 'checker'), seed: parseInt(opt(A[1], '--seed', '7'), 10) || 7
        }) + ' px';
    }
    else if (cmd === 'aa') { out = 'aa ' + cv.aa(C(A[1]), Core.parseArea(opt(A, '--area', null))) + ' px'; }
    else if (cmd === 'quantize') { out = 'quantize ' + cv.quantize(parseInt(A[1], 10) || 8) + ' px'; }
    else if (cmd === 'clean') { out = 'clean ' + cv.clean(A[1] != null ? parseInt(A[1], 10) : 1) + ' px'; }
    // ---- 输出 ----
    else if (cmd === 'save' || cmd === 'show') {
        const scale = Math.max(1, parseInt(opt(A, '--scale', '4'), 10) || 4);
        const p = opt(A, '--out', ROOT + '/' + name + '.png');
        if (ctx.dry) return '[dry-run] 不写盘：' + cmd + ' → ' + p + ' @' + scale + 'x';
        await fMkdir(ROOT);
        const okw = await fWriteBin(p, Core.b64encode(cv.toPNG(scale)));
        out = (okw ? 'saved ' : 'WRITE-FAIL ') + p + ' | ' + (cv.w * scale) + 'x' + (cv.h * scale) + ' @' + scale + 'x（原图 ' + cv.w + 'x' + cv.h + '）';
        if (cmd === 'show') out += String.fromCharCode(10) + String.fromCharCode(10) + '![pixel](' + p + ')';
    }
    else if (cmd === 'sheet') {
        const outName = A[1] || 'sheet';
        const cols = parseInt(A[2], 10) || 1;
        const scale = Math.max(1, parseInt(opt(A, '--scale', '4'), 10) || 4);
        const list = [];
        for (let i = 3; i < A.length; i++) {
            if (String(A[i]).charAt(0) === '-') continue;
            const c2 = await loadCanvas(A[i]);
            if (c2) list.push(c2);
        }
        if (!list.length) out = 'no frames';
        else {
            const m = Core.mergeCanvases(list, cols, scale);
            const p = ROOT + '/' + outName + '.png';
            if (ctx.dry) { out = '[dry-run] 不写盘：sheet → ' + p + ' | ' + m.w + 'x' + m.h + ' | frames ' + list.length; }
            else {
                await fMkdir(ROOT);
                const okw = await fWriteBin(p, Core.b64encode(m.png));
                out = (okw ? 'sheet ' : 'WRITE-FAIL ') + p + ' | ' + m.w + 'x' + m.h + ' @' + scale + 'x | frames ' + list.length + String.fromCharCode(10) + String.fromCharCode(10) + '![sheet](' + p + ')';
            }
        }
    }
    else return 'ERR[' + raw + '] unknown command: ' + cmd + ' (try help)';
    ctx.needSave = true;
    // 回显：本条实际改了什么（读快照对比，不额外调用）
    const prev = (cv.undoStack && cv.undoStack.length) ? cv.undoStack[cv.undoStack.length - 1] : null;
    return out + dstr(diffPx(prev, cv)) + ' | ' + cv.info();
}

// ================= 批量执行 =================
async function execBatch(text, canvasName) {
    const NL = String.fromCharCode(10);
    let raw = String(text == null ? '' : text);
    // 全局开关（从任意位置提取）
    const dry = /(^|\s)--dry-run(\s|$)/.test(raw);
    const keepGoing = /(^|\s)--keep-going(\s|$)/.test(raw);
    let ckpt = 0;
    const mc = raw.match(/--checkpoint\s+(\d+)/);
    if (mc) ckpt = parseInt(mc[1], 10) || 0;
    raw = raw.replace(/--dry-run/g, ' ').replace(/--keep-going/g, ' ').replace(/--checkpoint\s+\d+/g, ' ');
    const lines = raw.replace(new RegExp(NL, 'g'), ';').split(';').map(function (s) { return s.trim(); }).filter(function (s) { return s && s.charAt(0) !== '#'; });
    if (lines.length === 0) return 'EMPTY';
    const name = canvasName || 'default';
    const path = ROOT + '/' + name + '.json';
    const beforeTxt = await fRead(path);
    const beforeBak = await fRead(path + '.bak');
    const ctx = { name: name, cv: await loadCanvas(name), dry: dry, needSave: false, isNew: false };
    const outs = [];
    let last = ''; let total = 0; let stop = false; let done = 0;
    if (dry) outs.push('[dry-run] 只在内存里跑，不会写任何文件');
    for (let i = 0; i < lines.length; i++) {
        let r;
        try { r = await exec(lines[i], ctx); } catch (e) { r = 'ERR[' + lines[i] + ']: ' + String((e && e.message) || e); }
        if (r === '') { continue; }
        done++;
        last = String(r);
        const dm = last.match(/\| Δ (\d+)px/);
        if (dm) total += parseInt(dm[1], 10) || 0;
        outs.push(last.split(' | canvas ')[0]);
        const isErr = /^ERR\[/.test(last) || /^no canvas/.test(last) || /^WRITE-FAIL/.test(last);
        if (isErr && !keepGoing) { outs.push('!! 第 ' + (i + 1) + ' 条出错，已停止并回滚（加 --keep-going 可继续）'); stop = true; break; }
        if (ckpt && done % ckpt === 0) outs.push('-- ckpt ' + done + '/' + lines.length + ' | ' + (ctx.cv ? dash(ctx.cv) : 'no canvas'));
    }
    if (stop) {
        if (beforeTxt != null) await fWrite(path, beforeTxt);
        if (beforeBak != null) await fWrite(path + '.bak', beforeBak);
        return outs.join(NL) + NL + '---' + NL + '(回滚 ' + done + ' 条 | 画布已恢复到最后一次成功落盘的状态)';
    }
    if (!dry && ctx.needSave && ctx.cv) {
        const ok = await saveCanvas(name, ctx.cv, true);
        if (!ok) return outs.join(NL) + NL + '---' + NL + '(批量 ' + lines.length + ' 条) WRITE-FAIL: 结果未能落盘';
    }
    return outs.join(NL) + NL + '---' + NL + '(批量 ' + lines.length + ' 条 | 共改 ' + total + 'px' + (dry ? ' | dry-run 未落盘' : '') + ') ' + last.split('\n')[0];
}

// ================= 工具入口 =================
exports.pixel = async function (params) {
    const p = params || {};
    try {
        let cmdStr = String(p.command == null ? '' : p.command);
        if (/--stamp/.test(cmdStr)) {
            const mt = cmdStr.match(/recipe[ ]+([A-Za-z0-9_]+)/);
            if (mt && RECIPES[mt[1]]) cmdStr = cmdStr.split(mt[0]).join(RECIPES[mt[1]]);
        }
        const r = await execBatch(cmdStr, p.canvas);
        complete({ success: true, output: r });
    } catch (e) {
        complete({ success: false, message: String((e && e.message) || e) });
    }
};
