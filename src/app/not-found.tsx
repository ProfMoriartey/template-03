import { site } from "@/content/site";

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: "24px", textAlign: "center" }}>
      <div style={{ display: "grid", gap: 16, justifyItems: "center" }}>
        <h1 style={{ fontFamily: "var(--font-bricolage), sans-serif", fontSize: "clamp(36px, 7vw, 80px)", margin: 0, letterSpacing: "-0.02em" }}>{site.notFound.title}</h1>
        <a href={site.notFound.link.href} style={{ fontWeight: 600 }}>
          {site.notFound.link.label}
        </a>
      </div>
    </main>
  );
}
