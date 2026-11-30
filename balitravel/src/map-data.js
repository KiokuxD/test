/**
 * map-data.js — lớp dữ liệu bản đồ Việt Nam cho Giai đoạn 1 (Balitravel).
 *
 * Hình học KHÔNG viết tay: xem src/provinces.generated.js (sinh bởi
 * tools/build-map-data.mjs từ 34 tỉnh sau sáp nhập 2025 + mảng Bạc Liêu cũ).
 * File này chỉ lo phần DOM: bơm <path>, gắn id/class, đặt 2 cụm quần đảo
 * trang trí vào vùng biển trống.
 *
 * Hợp đồng với effects.js / index.html:
 *  - "VN-55" = mảng Bạc Liêu cũ, nằm trên lãnh thổ tỉnh Cà Mau (đã sáp nhập 2025).
 *  - mountVietnamMap() trả { provinces, allPaths, bacLieuPath }.
 *    `provinces` = 34 tỉnh nền (dùng cho hover, camera, dimming).
 *    `allPaths`  = 34 tỉnh + mảng Bạc Liêu (dùng cho hiệu ứng vẽ nét).
 */

import {
  MAP_VIEW,
  PROVINCES,
  BAC_LIEU_PIECE,
  SOUTH_PROVINCE_IDS
} from "./provinces.generated.js?v=20261130-direct-coastal-arrival";

const NS = "http://www.w3.org/2000/svg";

export { MAP_VIEW };
export const VIETNAM_PROVINCES = PROVINCES;

/** 8 tỉnh Nam Bộ hiện hành — vùng giữ sáng khi camera thu cận. */
export const SOUTHERN_PROVINCE_IDS = new Set(SOUTH_PROVINCE_IDS);

/** Alias giữ hợp đồng cũ với main.js/effects.js (tên "mekong" từ bản 63 tỉnh). */
export const MEKONG_PROVINCE_IDS = SOUTHERN_PROVINCE_IDS;

/** Tỉnh hiện hành đang chứa mảng Bạc Liêu trên bản đồ. */
export const BAC_LIEU_HOST = BAC_LIEU_PIECE.host;

/** Đọc nhanh hộp bao của một path d (không cần DOM, không cần render). */
function pathBounds(d) {
  const numbers = d.match(/-?\d+(?:\.\d+)?/g) || [];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i + 1 < numbers.length; i += 2) {
    const x = Number(numbers[i]);
    const y = Number(numbers[i + 1]);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { minX, maxX, minY, maxY };
}

/** Sinh số giả ngẫu nhiên xác định (cùng đầu vào → cùng kết quả mỗi lần tải). */
function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/**
 * Đặt một cụm đảo vào vùng biển trống: tìm mép phải của đất liền trong dải y
 * rồi đẩy cụm ra ngoài `gap` đơn vị. Nhờ vậy cụm đảo không bao giờ đè lên đất
 * liền dù dữ liệu địa giới thay đổi.
 */
function archipelagoAnchor(provinceData, yCenter, band, gap) {
  let rightEdge = 0;
  for (const { d } of provinceData) {
    const box = pathBounds(d);
    const overlapsBand = box.maxY >= yCenter - band && box.minY <= yCenter + band;
    if (overlapsBand && box.maxX > rightEdge) rightEdge = box.maxX;
  }
  return { cx: Math.round(rightEdge + gap), cy: Math.round(yCenter) };
}

function isletCluster({ id, name, anchor, count, spread, seed }) {
  const random = seeded(seed);
  const islands = Array.from({ length: count }, () => ({
    cx: Math.round(anchor.cx + (random() - 0.35) * spread),
    cy: Math.round(anchor.cy + (random() - 0.5) * spread * 0.8),
    r: Math.round((1.4 + random() * 1.8) * 10) / 10
  })).sort((a, b) => a.cy - b.cy);
  return { id, name, cx: anchor.cx, cy: anchor.cy, islands };
}

/** Hai cụm quần đảo trang trí, toạ độ suy ra từ đất liền (xem archipelagoAnchor). */
export function buildArchipelagos(provinceData) {
  return {
    hoangSa: isletCluster({
      id: "VN-HoangSa",
      name: "Hoàng Sa",
      anchor: archipelagoAnchor(provinceData, 760, 70, 56),
      count: 7,
      spread: 46,
      seed: 20250101
    }),
    truongSa: isletCluster({
      id: "VN-TruongSa",
      name: "Trường Sa",
      anchor: archipelagoAnchor(provinceData, 1250, 80, 62),
      count: 9,
      spread: 54,
      seed: 19750430
    })
  };
}

function createProvincePath({ id, name, region, d }) {
  const path = document.createElementNS(NS, "path");
  path.setAttribute("class", "province");
  path.setAttribute("id", id);
  path.setAttribute("data-name", name);
  path.setAttribute("data-region", region);
  path.setAttribute("d", d);
  return path;
}

function appendArchipelago(baseLayerEl, { id, name, cx, cy, islands }) {
  const group = document.createElementNS(NS, "g");
  group.setAttribute("id", id);
  group.setAttribute("data-name", `${name} Islands (Vietnam)`);

  for (const { cx: ix, cy: iy, r } of islands) {
    const islet = document.createElementNS(NS, "circle");
    islet.setAttribute("class", "islet");
    islet.setAttribute("cx", String(ix));
    islet.setAttribute("cy", String(iy));
    islet.setAttribute("r", String(r));
    group.appendChild(islet);
  }

  const label = document.createElementNS(NS, "text");
  label.setAttribute("class", "archipelago-label");
  label.setAttribute("x", String(cx));
  label.setAttribute("y", String(cy + 34));
  label.setAttribute("font-size", "11");
  label.setAttribute("letter-spacing", "0.4");
  label.textContent = `${name} (Vietnam)`;
  group.appendChild(label);

  baseLayerEl.appendChild(group);
}

/**
 * Bơm 34 tỉnh + mảng Bạc Liêu + 2 cụm quần đảo vào lớp nền.
 *
 * Mảng Bạc Liêu được append SAU CÙNG trong nhóm tỉnh để nó vẽ đè lên Cà Mau —
 * SVG không có z-index, thứ tự DOM quyết định lớp.
 */
export function mountVietnamMap(baseLayerEl) {
  const provinces = PROVINCES.map((province) => {
    const path = createProvincePath(province);
    baseLayerEl.appendChild(path);
    return path;
  });

  const bacLieuPath = createProvincePath({
    id: BAC_LIEU_PIECE.id,
    name: BAC_LIEU_PIECE.name,
    region: "south",
    d: BAC_LIEU_PIECE.d
  });
  bacLieuPath.setAttribute("data-host", BAC_LIEU_PIECE.host);
  bacLieuPath.setAttribute("aria-label", `Bạc Liêu (now part of ${BAC_LIEU_PIECE.host} Province)`);
  baseLayerEl.appendChild(bacLieuPath);

  const archipelagos = buildArchipelagos(PROVINCES);
  Object.values(archipelagos).forEach((cluster) => appendArchipelago(baseLayerEl, cluster));

  return {
    provinces,
    allPaths: [...provinces, bacLieuPath],
    bacLieuPath,
    archipelagos
  };
}
