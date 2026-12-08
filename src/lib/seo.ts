/** Balises d'en-tête d'une page : titre, description et aperçu de partage. */
export function seo(title: string, description: string) {
  const full = `${title} — XYNERGIX CI`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
