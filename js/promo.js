/* Poetiq — promo code + Thailand delivery estimate.
   Loaded on every page before cart.js.

   Promo: PTQ10 = 10% off every product (any capitalisation) + free delivery.
   Thailand delivery only. (PTQ27 was retired and no longer works.)
   To turn the code off, set POETIQ_PROMO.active = false.

   Delivery estimate = processing (1–3 days) + transit from Bangkok by region.
   Customers only see "available delivery fleet" — the carrier is not named. */

const POETIQ_PROMO = {
  active: true,
  code: "PTQ10",
  percent: 10,
};

const POETIQ_PROMO_KEY = "poetiq_promo_code";

/* Transit days from Bangkok, by zone. Total ETA adds 1–3 processing days. */
const POETIQ_PROCESSING_DAYS = [1, 3];
const POETIQ_ZONES = {
  A: { transit: [1, 1], label: "กรุงเทพฯ และปริมณฑล" },
  B: { transit: [1, 2], label: "ภาคกลาง / ภาคตะวันออก / ภาคตะวันตก" },
  C: { transit: [2, 3], label: "ภาคเหนือ / ภาคอีสาน / ภาคใต้ตอนบน" },
  D: { transit: [2, 4], label: "ภาคใต้" },
  E: { transit: [3, 5], label: "พื้นที่ห่างไกล" },
};
const POETIQ_PROVINCES = {
  A: ["กรุงเทพมหานคร", "นนทบุรี", "ปทุมธานี", "สมุทรปราการ", "สมุทรสาคร", "นครปฐม"],
  B: ["พระนครศรีอยุธยา", "อ่างทอง", "สระบุรี", "ลพบุรี", "สิงห์บุรี", "ชัยนาท", "สุพรรณบุรี",
      "กาญจนบุรี", "ราชบุรี", "สมุทรสงคราม", "เพชรบุรี", "ประจวบคีรีขันธ์", "ฉะเชิงเทรา",
      "ชลบุรี", "ระยอง", "จันทบุรี", "ตราด", "ปราจีนบุรี", "สระแก้ว", "นครนายก"],
  C: ["เชียงใหม่", "เชียงราย", "ลำพูน", "ลำปาง", "แพร่", "น่าน", "พะเยา", "อุตรดิตถ์", "ตาก",
      "สุโขทัย", "พิษณุโลก", "พิจิตร", "กำแพงเพชร", "นครสวรรค์", "อุทัยธานี", "เพชรบูรณ์",
      "นครราชสีมา", "บุรีรัมย์", "สุรินทร์", "ศรีสะเกษ", "อุบลราชธานี", "ยโสธร", "อำนาจเจริญ",
      "ชัยภูมิ", "ขอนแก่น", "มหาสารคาม", "ร้อยเอ็ด", "กาฬสินธุ์", "อุดรธานี", "หนองคาย",
      "บึงกาฬ", "หนองบัวลำภู", "เลย", "สกลนคร", "นครพนม", "มุกดาหาร",
      "ชุมพร", "ระนอง", "สุราษฎร์ธานี"],
  D: ["นครศรีธรรมราช", "กระบี่", "พังงา", "ภูเก็ต", "ตรัง", "พัทลุง", "สงขลา", "สตูล"],
  E: ["ปัตตานี", "ยะลา", "นราธิวาส", "แม่ฮ่องสอน"],
};

function poetiqProvinceZone(province) {
  for (const z in POETIQ_PROVINCES) {
    if (POETIQ_PROVINCES[z].indexOf(province) !== -1) return z;
  }
  return null;
}

function poetiqAllProvinces() {
  return Object.values(POETIQ_PROVINCES).flat().sort((a, b) => a.localeCompare(b, "th"));
}

/* Adds working days (Mon–Sat; Sundays skipped) to a date. */
function poetiqAddWorkingDays(date, n) {
  const d = new Date(date.getTime());
  let added = 0;
  while (added < n) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) added++;
  }
  return d;
}

/* → { min, max, fromText, toText, text } or null if province unknown. */
function poetiqEta(province, now) {
  const zone = poetiqProvinceZone(province);
  if (!zone) return null;
  const t = POETIQ_ZONES[zone].transit;
  const min = POETIQ_PROCESSING_DAYS[0] + t[0];
  const max = POETIQ_PROCESSING_DAYS[1] + t[1];
  const start = now || new Date();
  const fmt = (d) => d.toLocaleDateString("th-TH", { day: "numeric", month: "short" });
  const fromText = fmt(poetiqAddWorkingDays(start, min));
  const toText = fmt(poetiqAddWorkingDays(start, max));
  return {
    zone, min, max, fromText, toText,
    text: `${min}–${max} วันทำการ (ประมาณ ${fromText} – ${toText})`,
  };
}

/* ---- Promo code ---- */
function poetiqPromoIsValid(code) {
  return POETIQ_PROMO.active &&
    String(code || "").trim().toUpperCase() === POETIQ_PROMO.code;
}
function poetiqGetPromoCode() {
  try { return localStorage.getItem(POETIQ_PROMO_KEY) || ""; } catch (e) { return ""; }
}
function poetiqSetPromoCode(code) {
  try {
    if (code) localStorage.setItem(POETIQ_PROMO_KEY, code);
    else localStorage.removeItem(POETIQ_PROMO_KEY);
  } catch (e) {}
}
/* Discount in whole baht for a subtotal, given the saved code. */
function poetiqPromoDiscount(subtotal) {
  return poetiqPromoIsValid(poetiqGetPromoCode())
    ? Math.round(subtotal * POETIQ_PROMO.percent / 100)
    : 0;
}

/* ---- Site-wide banner ---- */
function poetiqRenderPromoBanner() {
  if (!POETIQ_PROMO.active || document.querySelector(".promo-banner")) return;
  const bar = document.createElement("div");
  bar.className = "promo-banner";
  bar.innerHTML =
    `<span>ใส่โค้ด <strong class="promo-banner__code">${POETIQ_PROMO.code}</strong> ลด ${POETIQ_PROMO.percent}% ทุกชิ้น + ส่งฟรีทั่วไทย</span>` +
    `<span class="promo-banner__sep">·</span>` +
    `<span>Use code <strong>${POETIQ_PROMO.code}</strong> for ${POETIQ_PROMO.percent}% off + free delivery</span>` +
    `<span class="promo-banner__sep">·</span>` +
    `<span class="promo-banner__note">⏳ ระยะเวลาจำกัด · Limited time · เฉพาะจัดส่งในประเทศไทย</span>`;
  // Placed just under the header (not above it): the mobile menu is pinned
  // right below a header that sits at the very top of the page.
  const header = document.querySelector(".site-header");
  if (header && header.parentNode) header.parentNode.insertBefore(bar, header.nextSibling);
  else document.body.insertBefore(bar, document.body.firstChild);
}
document.addEventListener("DOMContentLoaded", poetiqRenderPromoBanner);
