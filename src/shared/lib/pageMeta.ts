const SITE_NAME = "WiseTask";
const SITE_URL = "https://wisetask.ru";

export interface PageMeta {
  title: string;
  description: string;
  path: string;
  isIndexed: boolean;
}

function setContent(selector: string, content: string) {
  document.head.querySelector(selector)?.setAttribute("content", content);
}

export function setPageTitle(title: string) {
  document.title = title.includes(SITE_NAME) ? title : title + " — " + SITE_NAME;
}

export function applyPageMeta({ title, description, path, isIndexed }: PageMeta) {
  const url = SITE_URL + path;
  setPageTitle(title);
  setContent('meta[name="description"]', description);
  setContent('meta[name="robots"]', isIndexed ? "index, follow" : "noindex");
  setContent('meta[property="og:title"]', document.title);
  setContent('meta[property="og:description"]', description);
  setContent('meta[property="og:url"]', url);
  document.head.querySelector('link[rel="canonical"]')?.setAttribute("href", url);
}
