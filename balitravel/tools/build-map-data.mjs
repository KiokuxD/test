/**
 * build-map-data.mjs — sinh src/provinces.generated.js từ 2 nguồn GeoJSON.
 *
 * Nguồn:
 *  - geo/vn34.geojson  : 34 tỉnh sau sáp nhập 2025 (github lamngockhuong/vietnam-3d-map, MIT)
 *  - geo/vn63.json     : 63 tỉnh trước sáp nhập (simplemaps, CC-BY 4.0) — chỉ lấy mảng Bạc Liêu
 *
 * Việc script làm:
 *  1. Chiếu Mercator lon/lat → hệ toạ độ viewBox 0 0 1000 1600 (nội dung cao 1520, canh giữa).
 *  2. Giản lược Douglas-Peucker để file nhẹ, nét vẫn mượt ở mức zoom 2.8x.
 *  3. Bỏ đảo/vụn quá nhỏ (< ngưỡng diện tích) cho gọn.
 *  4. Xuất MAP_VIEW, PROVINCES, BAC_LIEU_PIECE, SOUTH_PROVINCE_IDS.
 *
 * Chạy: node tools/build-map-data.mjs
 */

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const VIEW_W = 1000;
const VIEW_H = 1600;
const PAD = 40;
const SIMPLIFY_TOLERANCE = 0.55; // đơn vị viewBox (~0.9 km)
const MIN_RING_AREA = 6;         // bỏ vụn < 6 đơn vị²

const root = resolve(import.meta.dirname, "..");
const geoDir = process.env.GEO_DIR || "D:/cache/temp/opencode/geo";

/** Nam Bộ (8 tỉnh sau sáp nhập 2025) — vùng sẽ được giữ sáng khi camera thu cận. */
const SOUTH = new Set([
  "Cần Thơ", "An Giang", "Cà Mau", "Đồng Tháp", "Vĩnh Long",
  "Tây Ninh", "TP. Hồ Chí Minh", "Đồng Nai"
]);

/** Bắc Bộ + Bắc Trung Bộ (18). Còn lại 8 tỉnh là Trung Bộ + Tây Nguyên. */
const NORTH = new Set([
  "Hà Nội", "Hải Phòng", "Bắc Ninh", "Cao Bằng", "Điện Biên", "Hưng Yên",
  "Lai Châu", "Lạng Sơn", "Lào Cai", "Ninh Bình", "Phú Thọ", "Quảng Ninh",
  "Sơn La", "Thái Nguyên", "Thanh Hóa", "Tuyên Quang", "Nghệ An", "Hà Tĩnh"
]);

/**
 * Đất liền Việt Nam nằm trong lon 102.1–109.5, lat 8.4–23.4.
 * Tỉnh Khánh Hòa (sau sáp nhập) chứa quần đảo Trường Sa tới lon ~114.5 — nếu đưa
 * vào khung chiếu thì bbox bị kéo rộng gấp rưỡi, cả nước bị bóp nhỏ và lệch trái.
 * Vì vậy chỉ lấy các vòng nằm trong hộp đất liền.
 */
const MAINLAND = { lonMin: 102, lonMax: 110.2, latMin: 8, latMax: 23.6 };

const isMainland = (ring) => {
  const lonAvg = ring.reduce((sum, point) => sum + point[0], 0) / ring.length;
  const latAvg = ring.reduce((sum, point) => sum + point[1], 0) / ring.length;
  return lonAvg >= MAINLAND.lonMin && lonAvg <= MAINLAND.lonMax
    && latAvg >= MAINLAND.latMin && latAvg <= MAINLAND.latMax;
};

const mainlandRings = (geometry) => collectRings(geometry).filter(isMainland);

const mercatorY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const mercatorX = (lon) => (lon * Math.PI) / 180;

function collectRings(geometry) {
  const { type, coordinates } = geometry;
  if (type === "Polygon") return coordinates;
  if (type === "MultiPolygon") return coordinates.flat();
  return [];
}

function ringArea(ring) {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    sum += (ring[j][0] * ring[i][1]) - (ring[i][0] * ring[j][1]);
  }
  return Math.abs(sum / 2);
}

/** Douglas-Peucker, chạy trên mảng [x, y] đã chiếu. */
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const sqTol = tolerance * tolerance;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];

  while (stack.length) {
    const [first, last] = stack.pop();
    let index = -1;
    let maxSq = 0;
    const [x1, y1] = points[first];
    const [x2, y2] = points[last];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const denom = dx * dx + dy * dy;

    for (let i = first + 1; i < last; i += 1) {
      const [px, py] = points[i];
      const t = denom === 0 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / denom));
      const ex = x1 + t * dx - px;
      const ey = y1 + t * dy - py;
      const sq = ex * ex + ey * ey;
      if (sq > maxSq) {
        maxSq = sq;
        index = i;
      }
    }

    if (maxSq > sqTol && index > 0) {
      keep[index] = 1;
      stack.push([first, index], [index, last]);
    }
  }

  return points.filter((_, i) => keep[i]);
}

const vn34 = JSON.parse(readFileSync(resolve(geoDir, "vn34.geojson"), "utf8"));
const vn63 = JSON.parse(readFileSync(resolve(geoDir, "vn63.json"), "utf8"));

// --- 1. Khung chiếu chung ---
const allLonLat = [];
for (const feature of vn34.features) {
  for (const ring of mainlandRings(feature.geometry)) allLonLat.push(...ring);
}
const bbox = allLonLat.reduce((acc, [lon, lat]) => {
  const x = mercatorX(lon);
  const y = mercatorY(lat);
  return {
    minX: Math.min(acc.minX, x), maxX: Math.max(acc.maxX, x),
    minY: Math.min(acc.minY, y), maxY: Math.max(acc.maxY, y)
  };
}, { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity });

const scale = (VIEW_H - PAD * 2) / (bbox.maxY - bbox.minY);
const offsetX = VIEW_W / 2 - ((bbox.minX + bbox.maxX) / 2) * scale;
const offsetY = PAD - bbox.minY * scale;
const project = ([lon, lat]) => [
  mercatorX(lon) * scale + offsetX,
  (bbox.maxY - mercatorY(lat)) * scale + PAD
];

/** GeoJSON geometry → path d (nhiều subpath, mỗi ring một vòng). */
function geometryToPath(geometry) {
  const parts = [];
  for (const ring of mainlandRings(geometry)) {
    const projected = simplify(ring.map(project), SIMPLIFY_TOLERANCE);
    if (projected.length < 3) continue;
    if (ringArea(projected) < MIN_RING_AREA) continue;
    const coords = projected.map(([x, y]) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`);
    parts.push(`M ${coords[0]} L ${coords.slice(1).join(" L ")} Z`);
  }
  return parts.join(" ");
}

// --- 2. 34 tỉnh hiện hành ---
const provinces = vn34.features.map((feature, index) => {
  const name = feature.properties.ten_tinh;
  return {
    id: `VN-${String(index + 1).padStart(2, "0")}`,
    name,
    region: SOUTH.has(name) ? "south" : NORTH.has(name) ? "north" : "central",
    d: geometryToPath(feature.geometry)
  };
});

// --- 3. Mảng Bạc Liêu cũ (để nổi 2.5D trên nền tỉnh Cà Mau hợp nhất) ---
const bacLieuSource = vn63.features.find((f) => f.properties.name === "Bạc Liêu");
if (!bacLieuSource) throw new Error("Không tìm thấy Bạc Liêu trong nguồn 63 tỉnh");

const bacLieuPiece = {
  id: "VN-55",
  name: "Bạc Liêu",
  host: "Cà Mau",
  d: geometryToPath(bacLieuSource.geometry)
};

const southIds = provinces.filter((p) => p.region === "south").map((p) => p.id);

const out = `/**
 * provinces.generated.js — SINH TỰ ĐỘNG bởi tools/build-map-data.mjs. ĐỪNG SỬA TAY.
 *
 * Nguồn: 34 tỉnh sau sáp nhập 2025 (lamngockhuong/vietnam-3d-map, MIT)
 *        + mảng Bạc Liêu trước sáp nhập (simplemaps.com, CC-BY 4.0).
 * Chiếu: Mercator, fit vào viewBox ${VIEW_W}x${VIEW_H}, dung sai giản lược ${SIMPLIFY_TOLERANCE}.
 */

export const MAP_VIEW = "0 0 ${VIEW_W} ${VIEW_H}";
export const MAP_SOURCE = "simplemaps.com (CC-BY 4.0) + lamngockhuong/vietnam-3d-map (MIT)";

export const SOUTH_PROVINCE_IDS = ${JSON.stringify(southIds)};

export const PROVINCES = ${JSON.stringify(provinces, null, 0)};

export const BAC_LIEU_PIECE = ${JSON.stringify(bacLieuPiece, null, 0)};
`;

const outPath = resolve(root, "src/provinces.generated.js");
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, out, "utf8");

const kb = Math.round(Buffer.byteLength(out) / 1024);
console.log(`provinces: ${provinces.length}`);
console.log(`south: ${southIds.length}`);
console.log(`bacLieu path len: ${bacLieuPiece.d.length}`);
console.log(`regions: ${JSON.stringify(provinces.reduce((a, p) => ((a[p.region] = (a[p.region] || 0) + 1), a), {}))}`);
console.log(`wrote ${outPath} (${kb} KB)`);
