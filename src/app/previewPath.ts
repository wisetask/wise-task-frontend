export function previewPathUrl(base: string, search: string): string | null {
  if (!base.includes("/pr-preview/")) {
    return null;
  }
  const params = new URLSearchParams(search);
  const path = params.get("preview-path");
  if (path === null || path === "") {
    return null;
  }
  if (path.startsWith("/")) {
    return base + path.slice(1);
  }
  return base + path;
}

export function restorePreviewPath() {
  const url = previewPathUrl(import.meta.env.BASE_URL, window.location.search);
  if (url !== null) {
    window.history.replaceState(null, "", url);
  }
}
