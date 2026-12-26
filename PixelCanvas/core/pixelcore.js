/* pixelcore.js — 纯 JS 像素画布内核（v0.2，零宿主依赖）
 * 可运行于任何 JS 环境：Node / 浏览器 / QuickJS / Operit
 * 只做计算：画布、原语、效果、PNG 编码。不碰文件系统、不碰平台 API。
 * 分发时只需这一个文件 + adapter 即可。
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) { module.exports = factory(); }
    else { root.PixelCore = factory(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    // ================= PNG 编码（stored-block zlib，零依赖） =================
    function crc32(b) { let c, crc = 0xFFFFFFFF; for (let n = 0; n < b.length; n++) { c = (crc ^ b[n]) & 0xFF; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return (crc ^ 0xFFFFFFFF) >>> 0; }
    function adler32(b) { let a = 1, d = 0; for (let i = 0; i < b.length; i++) { a = (a + b[i]) % 65521; d = (d + a) % 65521; } return ((d << 16) | a) >>> 0; }
    function u32(n) { return [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255]; }
    function chunk(t, data) { const ty = []; for (let i = 0; i < t.length; i++) ty.push(t.charCodeAt(i)); const body = ty.concat(data); return u32(data.length).concat(body, u32(crc32(Uint8Array.from(body)))); }
    function deflateStored(raw) { const out = [0x78, 0x01]; let i = 0; while (i < raw.length) { const len = Math.min(raw.length - i, 65535); const fin = (i + len >= raw.length) ? 1 : 0; out.push(fin, len & 255, len >>> 8, (~len) & 255, ((~len) >>> 8) & 255); for (let j = 0; j < len; j++) out.push(raw[i + j]); i += len; } const a = adler32(Uint8Array.from(raw)); out.push(a >>> 24 & 255, a >>> 16 & 255, a >>> 8 & 255, a & 255); return out; }
    function encodePNG(w, h, rgba) { const sig = [137, 80, 78, 71, 13, 10, 26, 10]; const ihdr = u32(w).concat(u32(h), [8, 6, 0, 0, 0]); const raw = []; for (let y = 0; y < h; y++) { raw.push(0); for (let x = 0; x < w; x++) { const p = (y * w + x) * 4; raw.push(rgba[p], rgba[p + 1], rgba[p + 2], rgba[p + 3]); } } const idat = deflateStored(raw); return Uint8Array.from(sig.concat(chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', []))); }
    function b64encode(bytes) { const T = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; let out = ''; for (let i = 0; i < bytes.length; i += 3) { const b0 = bytes[i], b1 = bytes[i + 1], b2 = bytes[i + 2]; out += T[b0 >> 2]; out += T[((b0 & 3) << 4) | ((b1 || 0) >> 4)]; out += (i + 1 < bytes.length) ? T[((b1 & 15) << 2) | ((b2 || 0) >> 6)] : '='; out += (i + 2 < bytes.length) ? T[b2 & 63] : '='; } return out; }
    function b64decode(str) { const T = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; const clean = String(str).replace(/[^A-Za-z0-9+/=]/g, ''); const out = []; for (let i = 0; i < clean.length; i += 4) { const e1 = T.indexOf(clean[i]), e2 = T.indexOf(clean[i + 1]), e3 = T.indexOf(clean[i + 2]), e4 = T.indexOf(clean[i + 3]); out.push((e1 << 2) | (e2 >> 4)); if (e3 >= 0 && clean[i + 2] !== '=') out.push(((e2 & 15) << 4) | (e3 >> 2)); if (e4 >= 0 && clean[i + 3] !== '=') out.push(((e3 & 3) << 6) | e4); } return Uint8Array.from(out); }

    // ================= 调色板（13 套） =================
    const KEYS16 = '0123456789abcdef';
    const KEYS32 = '0123456789abcdefghijklmnopqrstuv';
    const PALETTE_DEFS = {
        db16: { k: KEYS16, c: ['#140c1c', '#442434', '#30346d', '#4e4a4e', '#854c30', '#346524', '#d04648', '#757161', '#597dce', '#d27d2c', '#8595a1', '#6daa2c', '#d2aa99', '#6dc2ca', '#dad45e', '#deeed6'] },
        db32: { k: KEYS32, c: ['#000000', '#222034', '#45283c', '#663931', '#8f563b', '#df7126', '#d9a066', '#eec39a', '#fbf236', '#99e550', '#6abe30', '#37946e', '#4b692f', '#524b24', '#323c39', '#3f3f74', '#306082', '#5b6ee1', '#639bff', '#5fcde4', '#cbdbfc', '#ffffff', '#9badb7', '#847e87', '#696a6a', '#595652', '#76428a', '#ac3232', '#d95763', '#d77bba', '#8f974a', '#8a6f30'] },
        pico8: { k: KEYS16, c: ['#000000', '#1d2b53', '#7e2553', '#008751', '#ab5236', '#5f574f', '#c2c3c7', '#fff1e8', '#ff004d', '#ffa300', '#ffec27', '#00e436', '#29adff', '#83769c', '#ff77a8', '#ffccaa'] },
        gb: { k: '0123', c: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'] },
        nes: { k: KEYS16, c: ['#000000', '#fcfcfc', '#f8f8f8', '#bcbcbc', '#7c7c7c', '#a4e4fc', '#3cbcfc', '#0078f8', '#0000fc', '#b8b8f8', '#6888fc', '#0058f8', '#f8b8f8', '#f878f8', '#d800cc', '#f8a4c0'] },
        sweetie16: { k: KEYS16, c: ['#1a1c2c', '#5d275d', '#b13e53', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#257179', '#29366f', '#3b5dc9', '#41a6f6', '#73eff7', '#f4f4f4', '#94b0c2', '#566c86', '#333c57'] },
        endesga32: { k: KEYS32, c: ['#be4a2f', '#d77643', '#ead4aa', '#e4a672', '#b86f50', '#733e39', '#3e2731', '#a22633', '#e43b44', '#f77622', '#feae34', '#fee761', '#63c74d', '#3e8948', '#265c42', '#193c3e', '#124e89', '#0099db', '#2ce8f5', '#ffffff', '#c0cbdc', '#8b9bb4', '#5a6988', '#3a4466', '#262b44', '#181425', '#ff0044', '#68386c', '#b55088', '#f6757a', '#e8b796', '#c28569'] },
        cga: { k: KEYS16, c: ['#000000', '#0000aa', '#00aa00', '#00aaaa', '#aa0000', '#aa00aa', '#aa5500', '#aaaaaa', '#555555', '#5555ff', '#55ff55', '#55ffff', '#ff5555', '#ff55ff', '#ffff55', '#ffffff'] },
        pastel: { k: '0123456789#abcde', c: ['#ffffff', '#ffdce1', '#ffbec8', '#faa0b4', '#fac8a0', '#ffebb4', '#c8f0c8', '#b4e1f0', '#c8c8f5', '#e6c8f5', '#78646e', '#faa078', '#96d2aa', '#8cb4e6', '#c896d2', '#fadc78'] },
        nature: { k: 'gGhtTwWsSnNfFykMm', c: ['#4e8c46', '#6eaf5a', '#96c86e', '#5a462d', '#78603c', '#3c6eb4', '#5a96d7', '#78503c', '#966e55', '#c8beaa', '#a09682', '#f096b4', '#ffc8dc', '#fadc78', '#281e19', '#5a3c6e'] },
        skin: { k: '123456#RrH', c: ['#ffe0c4', '#f5c8aa', '#e1af91', '#c89678', '#a0735a', '#785541', '#503729', '#f0969699', '#e6788299', '#ffffffaa'] },
        gray: { k: '01234567', c: ['#000000', '#242424', '#484848', '#6c6c6c', '#909090', '#b4b4b4', '#d8d8d8', '#ffffff'] },
        soft: { k: '0123', c: ['#ffffff', '#00000080', '#ff9ec480', '#ffffff80'] },
        pastel16: { k: KEYS16, c: ['#ea7286', '#eab281', '#e3e19f', '#a9c484', '#5d937b', '#58525a', '#a07ca7', '#f4a4bf', '#f5d1b6', '#eeede3', '#d6cec2', '#a2a6a9', '#777f8f', '#a3b2d2', '#bfded8', '#bf796d'] },
        vinik24: { k: '0123456789abcdefghijklmn', c: ['#000000', '#6f6776', '#9a9a97', '#c5ccb8', '#8b5580', '#c38890', '#a593a5', '#666092', '#9a4f50', '#c28d75', '#7ca1c0', '#416aa3', '#8d6268', '#be955c', '#68aca9', '#387080', '#6e6962', '#93a167', '#6eaa78', '#557064', '#9d9f7f', '#7e9e99', '#5d6872', '#433455'] }
    };
    const COLOR_NAMES = { black: '#000000', white: '#ffffff', red: '#ff0000', green: '#00a000', blue: '#0000ff', yellow: '#ffe000', orange: '#ff8000', brown: '#8b5a2b', purple: '#800080', pink: '#ff9ec4', gray: '#808080', grey: '#808080', cyan: '#00e0e0', magenta: '#ff00ff', lime: '#88e000', navy: '#000080', teal: '#008080', gold: '#ffd700', silver: '#c0c0c0', skin: '#e8b48c', leaf: '#4a8f2c', sand: '#e8d8a0', rock: '#8a8a8a', wood: '#9c6b3f', water: '#4a90d9', stone: '#9a9a9a' };

    // ================= 颜色工具 =================
    function hex2rgba(h) {
        h = String(h).replace('#', '');
        if (h === '.' || h === '') return [0, 0, 0, 0];
        if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        const r = parseInt(h.substr(0, 2), 16) || 0, g = parseInt(h.substr(2, 2), 16) || 0, b = parseInt(h.substr(4, 2), 16) || 0;
        let a = 255;
        if (h.length >= 8) { const av = parseInt(h.substr(6, 2), 16); a = isNaN(av) ? 255 : av; }
        return [r, g, b, a];
    }
    function rgbaKey(c) { return '#' + c.map(function (v) { return ('0' + (v & 255).toString(16)).slice(-2); }).join(''); }
    function paletteKeys(name) { return (PALETTE_DEFS[name] || PALETTE_DEFS.db16).k; }
    function resolveColor(str, palName) {
        const def = PALETTE_DEFS[palName] || PALETTE_DEFS.db16;
        const s = String(str == null ? '' : str).trim();
        if (s === '' || s === '.') return [0, 0, 0, 0];
        if (s.length === 1) { const ki = def.k.indexOf(s); if (ki >= 0) return hex2rgba(def.c[ki]); }
        if (/^\d+$/.test(s)) { const n = parseInt(s, 10); if (n >= 0 && n < def.c.length) return hex2rgba(def.c[n]); }
        if (COLOR_NAMES[s.toLowerCase()]) return hex2rgba(COLOR_NAMES[s.toLowerCase()]);
        if (s.charAt(0) === '#' || /^[0-9a-fA-F]+$/.test(s)) return hex2rgba(s);
        return hex2rgba(s);
    }

    // ================= 画布 =================
    class Canvas {
        constructor(w, h, pal) {
            this.w = Math.max(1, w | 0); this.h = Math.max(1, h | 0);
            this.pal = pal || 'db16';
            this.colors = ['.'];
            this.px = new Int16Array(this.w * this.h);
            this.undoStack = [];
        }
        idx(rgba) { if (!rgba || !(rgba[3] > 0)) return 0; const k = rgbaKey(rgba); let i = this.colors.indexOf(k); if (i < 0) { this.colors.push(k); i = this.colors.length - 1; } return i; }
        set(x, y, rgba) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; this.px[y * this.w + x] = this.idx(rgba); }
        setI(x, y, i) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; this.px[y * this.w + x] = i; }
        get(x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return [0, 0, 0, 0]; return hex2rgba(this.colors[this.px[y * this.w + x]]); }
        getI(x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return -1; return this.px[y * this.w + x]; }
        snap() { this.undoStack.push(Int16Array.from(this.px)); if (this.undoStack.length > 80) this.undoStack.shift(); }
        undo() { const s = this.undoStack.pop(); if (!s) return false; this.px = s; return true; }
        count() { let n = 0; for (let i = 0; i < this.px.length; i++) if (this.px[i] !== 0) n++; return n; }
        info() { return 'canvas ' + this.w + 'x' + this.h + ' | pal ' + this.pal + ' | painted ' + this.count() + ' | colors ' + (this.colors.length - 1); }

        // ---- 基础原语 ----
        pset(x, y, rgba) { this.set(x, y, rgba); }
        rect(x0, y0, x1, y1, rgba) {
            const ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1);
            for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) this.set(x, y, rgba);
        }
        rrect(x0, y0, x1, y1, r, rgba) {
            const ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1);
            r = Math.max(0, Math.min(r, Math.floor(Math.min(bx - ax, by - ay) / 2)));
            for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) {
                let skip = false;
                if (r > 0) {
                    if (x < ax + r && y < ay + r) { const dx = ax + r - x, dy = ay + r - y; if (dx * dx + dy * dy > r * r) skip = true; }
                    else if (x > bx - r && y < ay + r) { const dx = x - (bx - r), dy = ay + r - y; if (dx * dx + dy * dy > r * r) skip = true; }
                    else if (x < ax + r && y > by - r) { const dx = ax + r - x, dy = y - (by - r); if (dx * dx + dy * dy > r * r) skip = true; }
                    else if (x > bx - r && y > by - r) { const dx = x - (bx - r), dy = y - (by - r); if (dx * dx + dy * dy > r * r) skip = true; }
                }
                if (!skip) this.set(x, y, rgba);
            }
        }
        oval(cx, cy, rx, ry, rgba) {
            rx = Math.max(0.5, Math.abs(rx)); ry = Math.max(0.5, Math.abs(ry));
            for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
                const pad = Math.min(rx,ry)>=3 && Number.isInteger(rx) && Number.isInteger(ry) && Number.isInteger(cx) && Number.isInteger(cy) ? 0.5 : 0; const dx = (x - cx) / (rx+pad), dy = (y - cy) / (ry+pad);
                if (dx * dx + dy * dy <= 1.0) this.set(x, y, rgba);
            }
        }
        line(x0, y0, x1, y1, rgba) {
            x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
            let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
            for (;;) { this.set(x0, y0, rgba); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 > -dy) { err -= dy; x0 += sx; } if (e2 < dx) { err += dx; y0 += sy; } }
        }
        poly(pts, rgba) {
            let minY = 1e9, maxY = -1e9;
            for (let i = 0; i < pts.length; i++) { minY = Math.min(minY, pts[i][1]); maxY = Math.max(maxY, pts[i][1]); }
            for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
                const xs = [];
                for (let i = 0; i < pts.length; i++) {
                    const a = pts[i], b = pts[(i + 1) % pts.length];
                    if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
                }
                xs.sort(function (m, n) { return m - n; });
                for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) this.set(x, y, rgba);
            }
        }
        clear(bg) { const c = bg ? this.idx(bg) : 0; this.px.fill(c); }
    }

    // ---- 曲线笔（Catmull-Rom） ----
    Canvas.prototype.curve = function (pts, rgba) {
        if (!pts || pts.length < 2) return 0;
        if (pts.length === 2) { this.line(pts[0][0], pts[0][1], pts[1][0], pts[1][1], rgba); return 2; }
        const P = [pts[0]].concat(pts, [pts[pts.length - 1]]);
        let count = 0;
        for (let i = 0; i + 3 < P.length; i++) {
            const p0 = P[i], p1 = P[i + 1], p2 = P[i + 2], p3 = P[i + 3];
            for (let t = 0; t <= 1.0001; t += 0.04) {
                const t2 = t * t, t3 = t2 * t;
                const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
                const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
                this.set(Math.round(x), Math.round(y), rgba); count++;
            }
        }
        return count;
    };

    // ---- 对称补全（空处镜像填充） ----
    Canvas.prototype.symmetrize = function (axis) {
        let n = 0;
        if (axis === 'v') {
            for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
                const sy = this.h - 1 - y;
                if (this.px[sy * this.w + x] === 0 && this.px[y * this.w + x] !== 0) { this.px[sy * this.w + x] = this.px[y * this.w + x]; n++; }
            }
        } else {
            for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
                const sx = this.w - 1 - x;
                if (this.px[y * this.w + sx] === 0 && this.px[y * this.w + x] !== 0) { this.px[y * this.w + sx] = this.px[y * this.w + x]; n++; }
            }
        }
        return n;
    };

    // ---- 洪水填充 ----
    Canvas.prototype.fill = function (x, y, rgba) {
        x = Math.round(x); y = Math.round(y);
        if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
        const t = this.px[y * this.w + x];
        const n = this.idx(rgba);
        if (t === n) return 0;
        const stack = [x, y];
        let count = 0;
        while (stack.length) {
            const cy = stack.pop(), cx = stack.pop();
            if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) continue;
            const p = cy * this.w + cx;
            if (this.px[p] !== t) continue;
            this.px[p] = n; count++;
            stack.push(cx + 1, cy, cx - 1, cy, cx, cy + 1, cx, cy - 1);
        }
        return count;
    };

    // ---- 描边（内描边：形状边缘像素换成描边色） ----
    Canvas.prototype.outline = function (rgba) {
        const n = this.idx(rgba);
        const marks = [];
        for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
            if (this.px[y * this.w + x] === 0) continue;
            let edge = false;
            if (x === 0 || y === 0 || x === this.w - 1 || y === this.h - 1) edge = true;
            else if (this.px[y * this.w + x - 1] === 0 || this.px[y * this.w + x + 1] === 0 || this.px[(y - 1) * this.w + x] === 0 || this.px[(y + 1) * this.w + x] === 0) edge = true;
            if (edge) marks.push(y * this.w + x);
        }
        for (let i = 0; i < marks.length; i++) this.px[marks[i]] = n;
        return marks.length;
    };

    // ---- 全局换色 ----
    Canvas.prototype.replace = function (oldRgba, newRgba) {
        const oi = this.idx(oldRgba), ni = this.idx(newRgba);
        let c = 0;
        for (let i = 0; i < this.px.length; i++) if (this.px[i] === oi) { this.px[i] = ni; c++; }
        return c;
    };

    // ---- 变换 ----
    Canvas.prototype.mirrorH = function () {
        const out = new Int16Array(this.px.length);
        for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) out[y * this.w + (this.w - 1 - x)] = this.px[y * this.w + x];
        this.px = out; return this.info();
    };
    Canvas.prototype.mirrorV = function () {
        const out = new Int16Array(this.px.length);
        for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) out[(this.h - 1 - y) * this.w + x] = this.px[y * this.w + x];
        this.px = out; return this.info();
    };
    Canvas.prototype.shift = function (dx, dy) {
        dx = Math.round(dx); dy = Math.round(dy);
        const out = new Int16Array(this.px.length);
        for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < this.w && ny < this.h) out[ny * this.w + nx] = this.px[y * this.w + x];
        }
        this.px = out; return this.info();
    };
    Canvas.prototype.rotate90 = function (k) {
        k = ((k % 4) + 4) % 4;
        let w = this.w, h = this.h, src = this.px;
        for (let n = 0; n < k; n++) {
            const nw = h, nh = w;
            const out = new Int16Array(nw * nh);
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[(w - 1 - x) * nw + y] = src[y * w + x];
            src = out; w = nw; h = nh;
        }
        this.w = w; this.h = h; this.px = src; return this.info();
    };
    Canvas.prototype.crop = function (x0, y0, x1, y1) {
        const ax = Math.max(0, Math.round(Math.min(x0, x1))), bx = Math.min(this.w - 1, Math.round(Math.max(x0, x1)));
        const ay = Math.max(0, Math.round(Math.min(y0, y1))), by = Math.min(this.h - 1, Math.round(Math.max(y0, y1)));
        const nw = Math.max(1, bx - ax + 1), nh = Math.max(1, by - ay + 1);
        const out = new Int16Array(nw * nh);
        for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) out[y * nw + x] = this.px[(ay + y) * this.w + (ax + x)];
        this.w = nw; this.h = nh; this.px = out; return this.info();
    };
    Canvas.prototype.resize = function (w, h) {
        const nw = Math.max(1, w | 0), nh = Math.max(1, h | 0);
        const out = new Int16Array(nw * nh);
        const cw = Math.min(nw, this.w), ch = Math.min(nh, this.h);
        for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) out[y * nw + x] = this.px[y * this.w + x];
        this.w = nw; this.h = nh; this.px = out; return this.info();
    };
    Canvas.prototype.upscale = function (n) {
        n = Math.max(1, n | 0); if (n === 1) return this.info();
        const W = this.w * n, H = this.h * n;
        const out = new Int16Array(W * H);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[y * W + x] = this.px[((y / n) | 0) * this.w + ((x / n) | 0)];
        this.w = W; this.h = H; this.px = out; return this.info();
    };
    Canvas.prototype.downscale = function (n) {
        n = Math.max(1, n | 0); if (n === 1) return this.info();
        const nw = Math.max(1, Math.floor(this.w / n)), nh = Math.max(1, Math.floor(this.h / n));
        const out = new Int16Array(nw * nh);
        for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) out[y * nw + x] = this.px[(y * n) * this.w + (x * n)];
        this.w = nw; this.h = nh; this.px = out; return this.info();
    };

    // ---- 选区 ----
    Canvas.prototype.copyRect = function (x0, y0, x1, y1) {
        const ax = Math.max(0, Math.round(Math.min(x0, x1))), bx = Math.min(this.w - 1, Math.round(Math.max(x0, x1)));
        const ay = Math.max(0, Math.round(Math.min(y0, y1))), by = Math.min(this.h - 1, Math.round(Math.max(y0, y1)));
        const w = bx - ax + 1, h = by - ay + 1;
        const data = new Int16Array(w * h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data[y * w + x] = this.px[(ay + y) * this.w + (ax + x)];
        return { w: w, h: h, x: ax, y: ay, data: data };
    };
    Canvas.prototype.paste = function (blk, dx, dy) {
        dx = Math.round(dx); dy = Math.round(dy);
        for (let y = 0; y < blk.h; y++) for (let x = 0; x < blk.w; x++) {
            const v = blk.data[y * blk.w + x];
            if (v === 0) continue;
            this.setI(blk.x + x + dx, blk.y + y + dy, v);
        }
        return this.info();
    };
    Canvas.prototype.moveRect = function (x0, y0, x1, y1, dx, dy) {
        const blk = this.copyRect(x0, y0, x1, y1);
        this.clearRect(x0, y0, x1, y1);
        return this.paste(blk, dx, dy);
    };
    Canvas.prototype.clearRect = function (x0, y0, x1, y1) {
        const ax = Math.max(0, Math.round(Math.min(x0, x1))), bx = Math.min(this.w - 1, Math.round(Math.max(x0, x1)));
        const ay = Math.max(0, Math.round(Math.min(y0, y1))), by = Math.min(this.h - 1, Math.round(Math.max(y0, y1)));
        let n = 0;
        for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) { this.px[y * this.w + x] = 0; n++; }
        return n;
    };
    Canvas.prototype.clearOval = function (cx, cy, rx, ry) {
        rx = Math.max(0.5, Math.abs(rx)); ry = Math.max(0.5, Math.abs(ry));
        let n = 0;
        for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
            const pad = Math.min(rx,ry)>=3 && Number.isInteger(rx) && Number.isInteger(ry) && Number.isInteger(cx) && Number.isInteger(cy) ? 0.5 : 0; const dx = (x - cx) / (rx+pad), dy = (y - cy) / (ry+pad);
            if (dx * dx + dy * dy <= 1.0) { this.setI(x, y, 0); n++; }
        }
        return n;
    };
    Canvas.prototype.replaceRect = function (x0, y0, x1, y1, oldRgba, newRgba) {
        const ax = Math.max(0, Math.round(Math.min(x0, x1))), bx = Math.min(this.w - 1, Math.round(Math.max(x0, x1)));
        const ay = Math.max(0, Math.round(Math.min(y0, y1))), by = Math.min(this.h - 1, Math.round(Math.max(y0, y1)));
        const oi = this.idx(oldRgba), ni = this.idx(newRgba);
        let n = 0;
        for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) { const p = y * this.w + x; if (this.px[p] === oi) { this.px[p] = ni; n++; } }
        return n;
    };
    Canvas.prototype.mirrorRect = function (x0, y0, x1, y1, vertical) {
        const ax = Math.max(0, Math.round(Math.min(x0, x1))), bx = Math.min(this.w - 1, Math.round(Math.max(x0, x1)));
        const ay = Math.max(0, Math.round(Math.min(y0, y1))), by = Math.min(this.h - 1, Math.round(Math.max(y0, y1)));
        const w = bx - ax + 1, h = by - ay + 1;
        const tmp = [];
        for (let y = 0; y < h; y++) tmp.push(this.copyRect(ax, ay + y, bx, ay + y).data);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const v = vertical ? tmp[h - 1 - y][x] : tmp[y][w - 1 - x];
            this.px[(ay + y) * this.w + (ax + x)] = v;
        }
        return this.info();
    };

    // ---- 内部：种子随机（纯整数 LCG，兼容极广） ----
    function rng32(seed) {
        let s = (seed >>> 0) || 1;
        return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    }

    // ---- 内部：到透明/边界的距离场 ----
    Canvas.prototype._distField = function () {
        const w = this.w, h = this.h, INF = 32000;
        const d = new Int16Array(w * h);
        for (let i = 0; i < w * h; i++) d[i] = this.px[i] === 0 ? 0 : INF;
        const N = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
        let changed = true, guard = 0;
        while (changed && guard++ < 400) {
            changed = false;
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
                const i = y * w + x;
                if (d[i] === 0) continue;
                let m = d[i];
                if (x === 0 || y === 0 || x === w - 1 || y === h - 1) m = 1;
                for (let k = 0; k < 8; k++) {
                    const nx = x + N[k][0], ny = y + N[k][1];
                    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
                    const v = d[ny * w + nx] + 1;
                    if (v < m) m = v;
                }
                if (m < d[i]) { d[i] = m; changed = true; }
            }
        }
        return d;
    };

    // ---- 明暗（按距离场 + 光向，多圈渐变） ----
    Canvas.prototype.shade = function (ramp, opts) {
        opts = opts || {};
        const light = opts.light || 'tl';
        const mode = opts.mode || 'both';
        const depth = Math.max(1, opts.depth || 1);
        const area = opts.area || null;
        const dirs = { tl: [-1, -1], tr: [1, -1], bl: [-1, 1], br: [1, 1], top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] };
        const L = dirs[light] || dirs.tl;
        const w = this.w, h = this.h;
        const d = this._distField();
        const lightIdx = ramp.map((c) => this.idx(c));
        const nRamp = lightIdx.length;
        const picks = [];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (this.px[i] === 0) continue;
            const dd = d[i];
            if (dd > depth) continue;
            if (area && (x < area[0] || y < area[1] || x > area[2] || y > area[3])) continue;
            const fx = x + L[0], fy = y + L[1];
            let toward = false, away = false;
            if (fx < 0 || fy < 0 || fx >= w || fy >= h) toward = true;
            else if (d[fy * w + fx] < dd) toward = true;
            const bx = x - L[0], by = y - L[1];
            if (bx < 0 || by < 0 || bx >= w || by >= h) away = true;
            else if (d[by * w + bx] < dd) away = true;
            if (mode === 'light' && !toward) continue;
            if (mode === 'dark' && !away) continue;
            if (!toward && !away) continue;
            const t = depth <= 1 ? 0 : Math.min(1, (dd - 1) / depth);
            const idx = toward ? Math.round(t * (nRamp - 1)) : Math.round((1 - t) * (nRamp - 1));
            picks.push([i, lightIdx[Math.max(0, Math.min(nRamp - 1, idx))]]);
        }
        for (let k = 0; k < picks.length; k++) this.px[picks[k][0]] = picks[k][1];
        return picks.length;
    };

    // ---- 花纹/斑点（种子随机撒点） ----
    Canvas.prototype.spots = function (rgba, opts) {
        opts = opts || {};
        const count = Math.max(1, opts.count || 12);
        const size = Math.max(1, opts.size || 1);
        const rnd = rng32(opts.seed || 1);
        const area = opts.area || [0, 0, this.w - 1, this.h - 1];
        let n = 0;
        for (let k = 0; k < count; k++) {
            const cx = Math.floor(area[0] + rnd() * (area[2] - area[0] + 1));
            const cy = Math.floor(area[1] + rnd() * (area[3] - area[1] + 1));
            for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) {
                if (this.getI(cx + dx, cy + dy) > 0) { this.set(cx + dx, cy + dy, rgba); n++; }
            }
        }
        return n;
    };

    // ---- 抖动（两色交织；bayer2/bayer4/checker/noise） ----
    Canvas.prototype.dither = function (x0, y0, x1, y1, rgbaA, rgbaB, opts) {
        opts = opts || {};
        const pat = opts.pattern || 'checker';
        const rnd = rng32(opts.seed || 7);
        const ia = this.idx(rgbaA), ib = this.idx(rgbaB);
        const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
        let n = 0;
        const ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1);
        for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) {
            if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
            if (this.px[y * this.w + x] === 0) continue;
            let pick;
            if (pat === 'checker') pick = ((x + y) % 2 === 0) ? ia : ib;
            else if (pat === 'bayer2') pick = (((x % 2) + (y % 2) * 2) % 2 === 0) ? ia : ib;
            else if (pat === 'bayer4') pick = (B4[y % 4][x % 4] < 8) ? ia : ib;
            else pick = (rnd() < 0.5) ? ia : ib;
            this.px[y * this.w + x] = pick; n++;
        }
        return n;
    };

    // ---- 抗锯齿（默认关；补斜边凹口） ----
    Canvas.prototype.aa = function (rgba, area) {
        const w = this.w, h = this.h;
        const marks = [];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            if (area && (x < area[0] || y < area[1] || x > area[2] || y > area[3])) continue;
            if (this.px[y * w + x] !== 0) continue;
            const up = y > 0 && this.px[(y - 1) * w + x] !== 0;
            const dn = y < h - 1 && this.px[(y + 1) * w + x] !== 0;
            const lf = x > 0 && this.px[y * w + x - 1] !== 0;
            const rt = x < w - 1 && this.px[y * w + x + 1] !== 0;
            const cnt = (up ? 1 : 0) + (dn ? 1 : 0) + (lf ? 1 : 0) + (rt ? 1 : 0);
            if (cnt >= 3) marks.push(y * w + x);
        }
        for (let i = 0; i < marks.length; i++) this.px[marks[i]] = this.idx(rgba);
        return marks.length;
    };

    // ---- 去孤立杂点 ----
    Canvas.prototype.clean = function (minNeighbors) {
        const mn = (minNeighbors == null) ? 1 : minNeighbors;
        const w = this.w, h = this.h;
        const kill = [];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (this.px[i] === 0) continue;
            let c = 0;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
                if (!dx && !dy) continue;
                const nx = x + dx, ny = y + dy;
                if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
                if (this.px[ny * w + nx] !== 0) c++;
            }
            if (c <= mn) kill.push(i);
        }
        for (let k = 0; k < kill.length; k++) this.px[kill[k]] = 0;
        return kill.length;
    };

    // ---- 颜色量化（压到 N 色；按使用频次保留 + 最近色映射） ----
    Canvas.prototype.quantize = function (n) {
        n = Math.max(2, n | 0);
        const freq = {};
        for (let i = 0; i < this.px.length; i++) { const v = this.px[i]; if (v === 0) continue; freq[v] = (freq[v] || 0) + 1; }
        const keys = Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a]; });
        if (keys.length <= n) return 0;
        const keep = keys.slice(0, n).map(Number);
        const keepColors = keep.map((k) => hex2rgba(this.colors[k]));
        const remap = {};
        for (let k = 0; k < keys.length; k++) {
            const idx = Number(keys[k]);
            if (keep.indexOf(idx) >= 0) continue;
            const c = hex2rgba(this.colors[idx]);
            let best = 0, bd = 1e9;
            for (let j = 0; j < keepColors.length; j++) {
                const q = keepColors[j];
                const dd = (c[0] - q[0]) * (c[0] - q[0]) + (c[1] - q[1]) * (c[1] - q[1]) + (c[2] - q[2]) * (c[2] - q[2]);
                if (dd < bd) { bd = dd; best = keep[j]; }
            }
            remap[idx] = best;
        }
        let changed = 0;
        for (let i = 0; i < this.px.length; i++) { const v = this.px[i]; if (remap[v] != null) { this.px[i] = remap[v]; changed++; } }
        return changed;
    };

    // ---- 输出 ----
    Canvas.prototype.toRGBA = function () {
        const out = new Uint8Array(this.w * this.h * 4);
        for (let i = 0; i < this.px.length; i++) {
            const idx = this.px[i];
            if (idx === 0) continue;
            const c = hex2rgba(this.colors[idx]);
            out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = c[3];
        }
        return out;
    };
    Canvas.prototype.toPNG = function (scale) {
        scale = Math.max(1, (scale | 0) || 1);
        if (scale === 1) return encodePNG(this.w, this.h, this.toRGBA());
        const W = this.w * scale, H = this.h * scale;
        const out = new Uint8Array(W * H * 4);
        const src = this.toRGBA();
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const sp = (((y / scale) | 0) * this.w + ((x / scale) | 0)) * 4;
            const dp = (y * W + x) * 4;
            out[dp] = src[sp]; out[dp + 1] = src[sp + 1]; out[dp + 2] = src[sp + 2]; out[dp + 3] = src[sp + 3];
        }
        return encodePNG(W, H, out);
    };
    Canvas.prototype.dump = function () {
        const SYMS = '123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const lines = [];
        for (let y = 0; y < this.h; y++) {
            let s = '';
            for (let x = 0; x < this.w; x++) {
                const i = this.px[y * this.w + x];
                s += (i === 0) ? '.' : SYMS[(i - 1) % SYMS.length];
            }
            lines.push(s);
        }
        return lines.join('\n');
    };
    Canvas.prototype.toJSON = function () {
        return { v: 2, w: this.w, h: this.h, pal: this.pal, colors: this.colors.slice(), px: Array.prototype.slice.call(this.px) };
    };
    Canvas.fromJSON = function (obj) {
        const cv = new Canvas(obj.w, obj.h, obj.pal || 'db16');
        cv.colors = obj.colors.slice();
        cv.px = Int16Array.from(obj.px);
        return cv;
    };

    // ---- 工具函数 ----
    function parsePoints(str) {
        if (Array.isArray(str)) return str;
        const out = [];
        const parts = String(str).split(/\s+/);
        for (let i = 0; i < parts.length; i++) {
            const q = parts[i].split(',');
            if (q.length >= 2) out.push([parseFloat(q[0]), parseFloat(q[1])]);
        }
        return out;
    }
    function parseArea(str) {
        if (!str) return null;
        if (Array.isArray(str)) return str;
        const q = String(str).split(',');
        if (q.length < 4) return null;
        return [parseInt(q[0], 10), parseInt(q[1], 10), parseInt(q[2], 10), parseInt(q[3], 10)];
    }
    function maxOf(arr, key) { let m = 0; for (let i = 0; i < arr.length; i++) m = Math.max(m, arr[i][key]); return m; }
    function mergeCanvases(list, cols, scale) {
        cols = Math.max(1, cols | 0);
        scale = Math.max(1, (scale | 0) || 1);
        const cw = maxOf(list, 'w'), ch = maxOf(list, 'h');
        const rows = Math.ceil(list.length / cols);
        const W = cw * cols * scale, H = ch * rows * scale;
        const out = new Uint8Array(W * H * 4);
        for (let k = 0; k < list.length; k++) {
            const c = list[k];
            const ox = (k % cols) * cw, oy = Math.floor(k / cols) * ch;
            const src = c.toRGBA();
            for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
                const sp = (y * c.w + x) * 4;
                for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) {
                    const px = (ox + x) * scale + sx, py = (oy + y) * scale + sy;
                    const dp = (py * W + px) * 4;
                    out[dp] = src[sp]; out[dp + 1] = src[sp + 1]; out[dp + 2] = src[sp + 2]; out[dp + 3] = src[sp + 3];
                }
            }
        }
        return { w: W, h: H, rgba: out, png: encodePNG(W, H, out) };
    }

    // ---- 内核导出 ----
    return {
        VERSION: '0.2.0',
        Canvas: Canvas,
        PALETTE_DEFS: PALETTE_DEFS,
        paletteNames: function () { return Object.keys(PALETTE_DEFS); },
        resolveColor: resolveColor,
        hex2rgba: hex2rgba,
        rgbaKey: rgbaKey,
        encodePNG: encodePNG,
        b64encode: b64encode,
        b64decode: b64decode,
        parsePoints: parsePoints,
        parseArea: parseArea,
        mergeCanvases: mergeCanvases
    };
});
