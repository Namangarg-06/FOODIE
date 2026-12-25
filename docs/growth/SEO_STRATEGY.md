# BiteRoute — Website & Technical SEO Strategy

> **Live App:** `apps/web/` (Next.js App Router, fast static/SSR HTML, mobile responsive, `#0E7C66` brand palette).

## 1. Site Structure Built
- `/` (Home + JSON-LD `Organization` schema)
- `/about`, `/how-it-works`, `/restaurants`, `/delivery-partners`, `/subscriptions`, `/contact`, `/legal`
- **Supported Local Pilot Landing Pages ONLY:**
  - `/indore/vijay-nagar`
  - `/indore/bhawarkua`
  *(All unsupported slugs return `404 notFound()` — never publish doorway pages for unserved areas!)*

## 2. Technical SEO Implemented
- Per-page unique `<title>` and `<meta name="description">`.
- OpenGraph metadata (`en_IN`).
- Dynamic **`sitemap.xml`** (`apps/web/src/app/sitemap.ts`) listing only active, supported URLs.
- **`robots.txt`** (`apps/web/src/app/robots.ts`) referencing `https://biteroute.in/sitemap.xml`.
- Clean semantic headings (`h1` per page), mobile-first Tailwind layout, zero heavy client JS bloat.

## 3. Target Indore Keywords (Organic Content Roadmap)
- *"tiffin service in Bhawarkua Indore"*
- *"monthly mess subscription Vijay Nagar Indore"*
- *"healthy office lunch tiffin Indore"*
- *"online food delivery partner onboarding Indore"*
*(Add blog/kitchen story pages only when real partner permissions & stories exist.)*
