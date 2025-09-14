// scripts/build_solar_terms.js
// 실행 예시:
// node scripts/build_solar_terms.js --from 1900 --to 2100 --out assets/data/solar_terms.json

const fs = require('fs');
const path = require('path');

// 24절기 목록
const TERMS = [
  "소한", "대한", "입춘", "우수", "경칩", "춘분",
  "청명", "곡우", "입하", "소만", "망종", "하지",
  "소서", "대서", "입추", "처서", "백로", "추분",
  "한로", "상강", "입동", "소설", "대설", "동지"
];

// CLI 옵션
const argv = process.argv.slice(2);
function getArg(flag, def) {
  const i = argv.indexOf(flag);
  return (i !== -1 && i + 1 < argv.length) ? argv[i + 1] : def;
}

const YEAR_FROM = parseInt(getArg('--from', '2024'), 10);
const YEAR_TO = parseInt(getArg('--to', '2025'), 10);
const OUT_PATH = getArg('--out', 'assets/data/solar_terms.json');

// 날짜를 ISO 문자열로 포맷
function fmtDate(y, m, d, hh = 0, mm = 0) {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+09:00`;
}

function ensureDir(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

// 예시 데이터 생성 (실제 계산로직은 추후 천문 알고리즘 연결 가능)
function buildSampleTerms(from, to) {
  const result = [];
  for (let y = from; y <= to; y++) {
    const yearTerms = { year: y, terms: [] };
    for (let i = 0; i < TERMS.length; i++) {
      // 단순 예시: 실제는 각 절기의 정확한 시각을 계산해야 함
      const month = Math.floor(i / 2) + 1;
      const day = (i % 2 === 0 ? 5 : 20); // 소/대서 → 5일, 20일
      yearTerms.terms.push({
        name: TERMS[i],
        date: fmtDate(y, month, day, 12, 0)
      });
    }
    result.push(yearTerms);
  }
  return result;
}

(function main() {
  console.log(`▶ Generating solar_terms.json for ${YEAR_FROM} ~ ${YEAR_TO}`);
  const data = buildSampleTerms(YEAR_FROM, YEAR_TO);
  ensureDir(OUT_PATH);
  fs.writeFileSync(OUT_PATH, JSON.stringify(data, null, 2), 'utf8');
  console.log(`✅ Done: ${OUT_PATH}`);
})();
