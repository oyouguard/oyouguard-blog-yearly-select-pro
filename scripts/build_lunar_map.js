// scripts/build_lunar_map.js
// 실행 예시:
// node scripts/build_lunar_map.js --from 1900 --to 2100 --out assets/data/lunar_solar_map.json

const fs = require('fs');
const path = require('path');
const dayjs = require('dayjs');
const KoreanLunarCalendar = require('korean-lunar-calendar');

// CLI 옵션
const argv = process.argv.slice(2);
function getArg(flag, def) {
  const i = argv.indexOf(flag);
  return (i !== -1 && i + 1 < argv.length) ? argv[i + 1] : def;
}

const YEAR_FROM = parseInt(getArg('--from', '1900'), 10);
const YEAR_TO = parseInt(getArg('--to', '2100'), 10);
const OUT_PATH = getArg('--out', 'assets/data/lunar_solar_map.json');

// 날짜 포맷
function ymd(y, m, d) {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function ensureDir(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function buildMap(fromYear, toYear) {
  const result = {};

  for (let sy = fromYear; sy <= toYear; sy++) {
    let dt = dayjs(`${sy}-01-01`);
    const end = dayjs(`${sy}-12-31`);

    while (dt.isBefore(end) || dt.isSame(end)) {
      const sY = dt.year();
      const sM = dt.month() + 1;
      const sD = dt.date();

      // 양력 → 음력 변환
      const cal = new KoreanLunarCalendar();
      cal.setSolarDate(sY, sM, sD);
      const lY = cal.getLunarYear();
      const lM = cal.getLunarMonth();
      const lD = cal.getLunarDay();
      const leap = !!cal.isIntercalation(); // 윤달 여부

      const key = String(lY);
      if (!result[key]) result[key] = [];

      result[key].push({
        lunar: ymd(lY, lM, lD),
        solar: ymd(sY, sM, sD),
        leap
      });

      dt = dt.add(1, 'day');
    }
    console.log(`✔ Year ${sy} mapped.`);
  }

  // 정렬
  for (const year of Object.keys(result)) {
    result[year].sort((a, b) => a.solar.localeCompare(b.solar));
  }

  return result;
}

(function main() {
  console.log(`▶ Generating lunar_solar_map.json for ${YEAR_FROM} ~ ${YEAR_TO}`);
  const data = buildMap(YEAR_FROM, YEAR_TO);
  ensureDir(OUT_PATH);
  fs.writeFileSync(OUT_PATH, JSON.stringify(data, null, 2), 'utf8');
  const sizeMB = (fs.statSync(OUT_PATH).size / (1024 * 1024)).toFixed(2);
  console.log(`✅ Done: ${OUT_PATH} (${sizeMB} MB)`);
})();
