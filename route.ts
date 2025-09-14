export function GET() {
  const now = new Date().toISOString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://oyouguard.netlify.app/</loc>
    <lastmod>${now}</lastmod>
  </url>
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml" } });
}
