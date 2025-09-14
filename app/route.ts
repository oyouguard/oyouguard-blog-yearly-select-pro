export function GET() {
  return new Response(
`User-agent: *
Allow: /
Sitemap: https://oyouguard.netlify.app/sitemap.xml`,
    { headers: { "Content-Type": "text/plain" } }
  );
}
