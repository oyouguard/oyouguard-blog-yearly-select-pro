// app/layout.tsx
import React from "react";

export const metadata = {
  title: "네이버 블로그 카테고리 생성기",
  description: "연도·분기·월 구조를 손쉽게 만들고 JSON으로 내보내기",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body style={{
        margin: 0,
        fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Noto Sans KR, Arial",
        background: "#0b1020",
        color: "#e6e9ef"
      }}>
        <div style={{ maxWidth: 1080, margin: "0 auto", padding: "24px" }}>
          <header style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
            <div style={{ width: 10, height: 10, borderRadius: 999, background: "#8b5cf6" }} />
            <h1 style={{ fontSize: 22, margin: 0 }}>네이버 블로그 카테고리 생성기</h1>
          </header>
          {children}
          <footer style={{ opacity: 0.7, fontSize: 12, marginTop: 32 }}>© 2025 OYOU GUARD tools</footer>
        </div>
      </body>
    </html>
  );
}

// app/page.tsx
"use client";
import React, { useMemo, useRef, useState } from "react";

// ---------------- Types ----------------
type Granularity = "years" | "quarters" | "months" | "days";

type CategoryNode = {
  name: string;
  children?: CategoryNode[];
};

// ---------------- Utils ----------------
function range(n1: number, n2: number) {
  const s = Math.min(n1, n2), e = Math.max(n1, n2);
  return Array.from({ length: e - s + 1 }, (_, i) => s + i);
}

function buildTree(startYear: number, endYear: number, options: {
  granularity: Granularity;
  includeMonthsUnderYear?: boolean; // when granularity is years, optionally nest months
  monthFormat?: "MM" | "M" | "kor"; // 01, 1, 1월
  includeQuarters?: boolean; // when months selected, also include Q1~Q4 under year
}) {
  const { granularity, includeMonthsUnderYear, monthFormat = "kor", includeQuarters } = options;
  const years = range(startYear, endYear);
  const monthsKor = ["1월","2월","3월","4월","5월","6월","7월","8월","9월","10월","11월","12월"];

  const monthName = (m: number) => {
    if (monthFormat === "MM") return String(m).padStart(2, "0");
    if (monthFormat === "M") return String(m);
    return monthsKor[m-1];
  };

  const quarters: [string, number[]][] = [
    ["1분기", [1,2,3]],
    ["2분기", [4,5,6]],
    ["3분기", [7,8,9]],
    ["4분기", [10,11,12]],
  ];

  const tree: CategoryNode[] = years.map((y) => {
    const node: CategoryNode = { name: `${y}년` };

    if (granularity === "years" && includeMonthsUnderYear) {
      node.children = range(1,12).map((m) => ({ name: `${monthName(m)}` }));
    }

    if (granularity === "quarters") {
      node.children = quarters.map(([q, months]) => ({
        name: `${q}`,
        children: months.map((m) => ({ name: `${monthName(m)}` })),
      }));
    }

    if (granularity === "months") {
      node.children = range(1,12).map((m) => ({ name: `${monthName(m)}` }));
    }

    if (granularity === "days") {
      // Year -> Month -> Day (각 월 1~28일 기본, 29~31 옵션 확장 가능)
      node.children = range(1,12).map((m) => ({
        name: `${monthName(m)}`,
        children: range(1, daysInMonth(y, m)).map((d) => ({ name: `${String(d).padStart(2, "0")}일` })),
      }));
    }

    if (includeQuarters && (granularity === "months" || (granularity === "years" && includeMonthsUnderYear))) {
      // Add Q folders above months
      // Transform months into quarters groups
      const months = range(1,12).map((m) => ({ name: `${monthName(m)}` }));
      const qChildren: CategoryNode[] = quarters.map(([q, group]) => ({
        name: q,
        children: group.map((m) => ({ name: `${monthName(m)}` })),
      }));
      node.children = qChildren;
    }

    return node;
  });

  return tree;
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function toNaverCategoryJSON(tree: CategoryNode[]) {
  // 네이버 블로그 카테고리 구조 예시 JSON 스키마로 직렬화
  // [{ name: "2025년", children: [{ name: "1월" }, ...] }, ...]
  return JSON.stringify(tree, null, 2);
}

function download(filename: string, text: string) {
  const blob = new Blob([text], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ---------------- UI ----------------
export default function Page() {
  const [startYear, setStartYear] = useState(1945);
  const [endYear, setEndYear] = useState(2045);
  const [granularity, setGranularity] = useState<Granularity>("years");
  const [includeMonthsUnderYear, setIncludeMonthsUnderYear] = useState(true);
  const [monthFormat, setMonthFormat] = useState<"MM" | "M" | "kor">("kor");
  const [includeQuarters, setIncludeQuarters] = useState(false);
  const [filterText, setFilterText] = useState("");

  const tree = useMemo(() => buildTree(startYear, endYear, {
    granularity,
    includeMonthsUnderYear,
    monthFormat,
    includeQuarters,
  }), [startYear, endYear, granularity, includeMonthsUnderYear, monthFormat, includeQuarters]);

  const json = useMemo(() => toNaverCategoryJSON(tree), [tree]);
  const jsonRef = useRef<HTMLTextAreaElement>(null);

  const copyJSON = async () => {
    await navigator.clipboard.writeText(json);
    alert("JSON이 클립보드에 복사되었습니다.");
  };

  const importJSON = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        // 간단하게 첫 해/마지막 해 역추정 (형식이 동일하다는 가정)
        if (Array.isArray(parsed) && parsed.length) {
          const first = String(parsed[0]?.name ?? "");
          const last = String(parsed.at(-1)?.name ?? "");
          const fy = Number(first.replace(/[^0-9]/g, ""));
          const ly = Number(last.replace(/[^0-9]/g, ""));
          if (fy && ly) {
            setStartYear(fy);
            setEndYear(ly);
          }
          alert("JSON을 불러왔습니다. 미리보기에서 확인하세요.");
        } else {
          alert("알 수 없는 JSON 형식입니다.");
        }
      } catch (e) {
        alert("JSON 파싱에 실패했습니다.");
      }
    };
    reader.readAsText(file, "utf-8");
  };

  return (
    <main>
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr",
        gap: 16,
      }}>
        {/* Controls */}
        <section style={{
          background: "#111831",
          padding: 16,
          borderRadius: 16,
          boxShadow: "0 4px 18px rgba(0,0,0,.35)",
        }}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>설정</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 12 }}>
            <label style={{ display: "grid", gap: 6 }}>
              <span>시작 연도</span>
              <input type="number" value={startYear} onChange={(e) => setStartYear(Number(e.target.value))} style={inputStyle} />
            </label>
            <label style={{ display: "grid", gap: 6 }}>
              <span>끝 연도</span>
              <input type="number" value={endYear} onChange={(e) => setEndYear(Number(e.target.value))} style={inputStyle} />
            </label>
            <label style={{ display: "grid", gap: 6 }}>
              <span>구조 단계</span>
              <select value={granularity} onChange={(e) => setGranularity(e.target.value as Granularity)} style={inputStyle}>
                <option value="years">연도만</option>
                <option value="quarters">연도 → 분기 → 월</option>
                <option value="months">연도 → 월</option>
                <option value="days">연도 → 월 → 일</option>
              </select>
            </label>
            <label style={{ display: "grid", gap: 6 }}>
              <span>월 표기</span>
              <select value={monthFormat} onChange={(e) => setMonthFormat(e.target.value as any)} style={inputStyle}>
                <option value="kor">1월</option>
                <option value="M">1</option>
                <option value="MM">01</option>
              </select>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input type="checkbox" checked={includeMonthsUnderYear} onChange={(e) => setIncludeMonthsUnderYear(e.target.checked)} />
              <span>연도 아래 월 폴더 포함(연도만 선택 시)</span>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input type="checkbox" checked={includeQuarters} onChange={(e) => setIncludeQuarters(e.target.checked)} />
              <span>분기(Q1~Q4) 그룹 추가</span>
            </label>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
            <button onClick={() => copyJSON()} style={buttonStyle}>JSON 복사</button>
            <button onClick={() => download(`naver_categories_${startYear}-${endYear}.json`, json)} style={buttonStyle}>JSON 다운로드</button>
            <label style={buttonStyle as React.CSSProperties}>
              JSON 불러오기
              <input type="file" accept="application/json,.json" onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importJSON(f);
              }} style={{ display: "none" }} />
            </label>
          </div>
        </section>

        {/* Preview & JSON */}
        <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={cardStyle}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>미리보기(트리)</h3>
              <input
                placeholder="필터: 예) 2025, 1월, 3분기"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                style={{ ...inputStyle, maxWidth: 260 }}
              />
            </div>
            <div style={{ maxHeight: 520, overflow: "auto", paddingRight: 8 }}>
              <TreeView nodes={tree} filter={filterText} />
            </div>
          </div>

          <div style={cardStyle}>
            <h3 style={{ marginTop: 0, fontSize: 16 }}>JSON</h3>
            <textarea ref={jsonRef} readOnly value={json} style={{
              width: "100%",
              height: 520,
              background: "#0a0f21",
              border: "1px solid #26314e",
              color: "#e6e9ef",
              borderRadius: 10,
              padding: 12,
              fontFamily: "ui-monospace,SFMono-Regular,Consolas,Menlo,monospace",
              fontSize: 12,
              lineHeight: 1.5,
              outline: "none"
            }} />
          </div>
        </section>
      </div>
    </main>
  );
}

// ---------------- Small UI bits ----------------
function TreeView({ nodes, filter }: { nodes: CategoryNode[]; filter?: string }) {
  return (
    <ul style={{ listStyle: "none", paddingLeft: 0, margin: 0 }}>
      {nodes.map((n, idx) => (
        <TreeNode key={idx} node={n} filter={filter} depth={0} />
      ))}
    </ul>
  );
}

function TreeNode({ node, depth, filter }: { node: CategoryNode; depth: number; filter?: string }) {
  const [open, setOpen] = useState(depth < 1);
  const hasChildren = !!node.children?.length;
  const visible = useMemo(() => {
    if (!filter) return true;
    const f = filter.trim();
    const self = node.name.includes(f);
    const childHit = (node.children ?? []).some((c) => includesDeep(c, f));
    return self || childHit;
  }, [filter, node]);

  if (!visible) return null;

  return (
    <li style={{ margin: "4px 0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {hasChildren ? (
          <button onClick={() => setOpen((s) => !s)} aria-label="toggle" style={iconBtn}>
            {open ? "▾" : "▸"}
          </button>
        ) : (
          <span style={{ width: 18, textAlign: "center", opacity: 0.5 }}>•</span>
        )}
        <span>{node.name}</span>
      </div>
      {hasChildren && open && (
        <ul style={{ listStyle: "none", paddingLeft: 18, margin: 0 }}>
          {node.children!.map((c, i) => (
            <TreeNode key={i} node={c} depth={depth + 1} filter={filter} />
          ))}
        </ul>
      )}
    </li>
  );
}

function includesDeep(node: CategoryNode, q: string): boolean {
  if (node.name.includes(q)) return true;
  return (node.children ?? []).some((c) => includesDeep(c, q));
}

// ---------------- Styles ----------------
const inputStyle: React.CSSProperties = {
  border: "1px solid #26314e",
  background: "#0a0f21",
  color: "#e6e9ef",
  borderRadius: 10,
  padding: "8px 10px",
  outline: "none",
};

const buttonStyle: React.CSSProperties = {
  background: "#1b2560",
  border: "1px solid #2c3b8a",
  color: "#e6e9ef",
  borderRadius: 12,
  padding: "8px 12px",
  cursor: "pointer",
};

const cardStyle: React.CSSProperties = {
  background: "#111831",
  padding: 16,
  borderRadius: 16,
  boxShadow: "0 4px 18px rgba(0,0,0,.35)",
};


// app/globals.css
:root{--bg:#0b1020;--panel:#111831;--ink:#e6e9ef;--line:#26314e;--brand:#8b5cf6}
*{box-sizing:border-box}html,body{height:100%}
body{margin:0;background:var(--bg);color:var(--ink);font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans KR",Arial}
a{color:inherit}
button{font:inherit}
input,select,textarea{font:inherit}

/* Cards */
.card{background:var(--panel);border-radius:16px;box-shadow:0 4px 18px rgba(0,0,0,.35);padding:16px}

/* Scrollbars (webkit) */
*::-webkit-scrollbar{width:10px;height:10px}
*::-webkit-scrollbar-thumb{background:#1b2560;border-radius:10px}
*::-webkit-scrollbar-track{background:#0a0f21}

/* Inputs */
.input{border:1px solid var(--line);background:#0a0f21;color:var(--ink);border-radius:10px;padding:8px 10px;outline:none}
.btn{background:#1b2560;border:1px solid #2c3b8a;color:var(--ink);border-radius:12px;padding:8px 12px;cursor:pointer}


// app/api/categories/route.ts
import { NextRequest, NextResponse } from "next/server";

type Granularity = "years" | "quarters" | "months" | "days";

type CategoryNode = { name: string; children?: CategoryNode[] };

function range(n1:number,n2:number){const s=Math.min(n1,n2),e=Math.max(n1,n2);return Array.from({length:e-s+1},(_,i)=>s+i)}
function daysInMonth(year:number,month:number){return new Date(year,month,0).getDate()}

function buildTree(startYear:number,endYear:number,opts:{granularity:Granularity;includeMonthsUnderYear?:boolean;monthFormat?:"MM"|"M"|"kor";includeQuarters?:boolean;}){
  const { granularity, includeMonthsUnderYear, monthFormat = "kor", includeQuarters } = opts;
  const years = range(startYear, endYear);
  const monthsKor = ["1월","2월","3월","4월","5월","6월","7월","8월","9월","10월","11월","12월"];
  const monthName = (m:number)=> monthFormat==="MM"? String(m).padStart(2,"0"): monthFormat==="M"? String(m): monthsKor[m-1];
  const quarters:[string,number[]][] = [["1분기",[1,2,3]],["2분기",[4,5,6]],["3분기",[7,8,9]],["4분기",[10,11,12]]];

  const tree:CategoryNode[] = years.map((y)=>{
    const node:CategoryNode = { name: `${y}년` };

    if (granularity === "years" && includeMonthsUnderYear){
      node.children = range(1,12).map((m)=>({ name: `${monthName(m)}` }));
    }
    if (granularity === "quarters"){
      node.children = quarters.map(([q,months])=>({ name: q, children: months.map((m)=>({ name: `${monthName(m)}`})) }));
    }
    if (granularity === "months"){
      node.children = range(1,12).map((m)=>({ name: `${monthName(m)}`}));
    }
    if (granularity === "days"){
      node.children = range(1,12).map((m)=>({ name: `${monthName(m)}`, children: range(1,daysInMonth(y,m)).map((d)=>({ name: `${String(d).padStart(2,"0")}일`})) }));
    }
    if (includeQuarters && (granularity === "months" || (granularity === "years" && includeMonthsUnderYear))){
      node.children = quarters.map(([q,group])=>({ name: q, children: group.map((m)=>({ name: `${monthName(m)}`})) }));
    }
    return node;
  });
  return tree;
}

export async function GET(req: NextRequest){
  const { searchParams } = new URL(req.url);
  const start = Number(searchParams.get("start") ?? 1945);
  const end = Number(searchParams.get("end") ?? 2045);
  const gran = (searchParams.get("granularity") ?? "years") as Granularity;
  const monthsUnder = searchParams.get("includeMonthsUnderYear") === "true";
  const monthFormat = (searchParams.get("monthFormat") ?? "kor") as "MM"|"M"|"kor";
  const includeQuarters = searchParams.get("includeQuarters") === "true";

  const json = buildTree(start,end,{ granularity: gran, includeMonthsUnderYear: monthsUnder, monthFormat, includeQuarters });
  return NextResponse.json(json, { headers: { "Cache-Control": "no-store" } });
}

export const dynamic = "force-dynamic";


// app/robots.txt/route.ts
export function GET(){
  return new Response(
`User-agent: *
Allow: /
Sitemap: https://oyouguard.netlify.app/sitemap.xml`,
    { headers: { "Content-Type": "text/plain" } }
  );
}


// app/sitemap.xml/route.ts
export function GET(){
  const now = new Date().toISOString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://oyouguard.netlify.app/</loc><lastmod>${now}</lastmod></url>
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml" } });
}


// app/icon.svg
export default function Icon(){
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8b5cf6"/><stop offset="1" stopColor="#1b2560"/></linearGradient></defs>
      <rect width="64" height="64" rx="14" fill="url(#g)"/>
      <path d="M20 40c10-6 14-18 24-18" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round"/>
      <circle cx="22" cy="26" r="3" fill="#fff"/>
    </svg>
  );
}


// package.json (프로젝트 루트)
{
  "name": "oyouguard-blog-yearly-select-pro",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev -p 5173",
    "build": "next build",
    "start": "next start -p 5173",
    "lint": "next lint"
  },
  "dependencies": {
    "next": "latest",
    "react": "latest",
    "react-dom": "latest"
  },
  "devDependencies": {
    "typescript": "latest",
    "@types/react": "latest",
    "@types/node": "latest",
    "eslint": "latest",
    "eslint-config-next": "latest"
  },
  "engines": {
    "node": ">=18.17"
  }
}


// tsconfig.json (프로젝트 루트)
{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx"],
  "exclude": ["node_modules"]
}

// next.config.mjs (프로젝트 루트)
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    typedRoutes: true,
    serverActions: { bodySizeLimit: '2mb' }
  },
  images: {
    // 이미지 최적화 서버 없이도 동작하도록(정적 배포/Netlify 호환)
    unoptimized: true,
  },
  eslint: {
    // 배포 시 린트 경고/에러로 빌드가 멈추지 않게
    ignoreDuringBuilds: true,
  },
  typescript: {
    // 타입 에러가 있어도 프로덕션 빌드 진행 (초기 세팅 편의)
    ignoreBuildErrors: true,
  },
  headers: async () => ([
    {
      source: "/api/:path*",
      headers: [
        { key: "Cache-Control", value: "no-store" }
      ]
    }
  ])
};

export default nextConfig;

