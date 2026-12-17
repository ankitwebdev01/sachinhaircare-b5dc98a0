import { supabase } from "@/integrations/supabase/client";

const BUCKET = "media";
const MEDIA_GATEWAY_ORIGIN = "https://sachinhaircare.lovable.app";
const MEDIA_ROUTE_PREFIX = "/api/public/media/";

/** Resolve stored private-media paths against the Lovable gateway, not the current host. */
export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return "";
  try {
    const parsed = new URL(url, MEDIA_GATEWAY_ORIGIN);
    if (parsed.pathname.startsWith(MEDIA_ROUTE_PREFIX)) {
      return `${MEDIA_GATEWAY_ORIGIN}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    return url;
  }
  return url;
}

/** Upload a file from the owner's device into the media bucket; returns the site URL for it. */
export async function uploadMediaFile(file: File, folder: "videos" | "photos"): Promise<string> {
  const safeName = file.name.toLowerCase().replace(/[^a-z0-9.]/g, "-");
  const ext = safeName.includes(".") ? safeName.slice(safeName.lastIndexOf(".") + 1) : "bin";
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: false });
  if (error) throw error;
  return resolveMediaUrl(`${MEDIA_ROUTE_PREFIX}${path}`);
}

/** Best-effort delete of a previously uploaded media file behind its site URL. */
export async function deleteMediaFile(url: string | null | undefined) {
  if (!url) return;
  let parsed: URL;
  try {
    parsed = new URL(url, MEDIA_GATEWAY_ORIGIN);
  } catch {
    return;
  }
  if (parsed.origin !== MEDIA_GATEWAY_ORIGIN || !parsed.pathname.startsWith(MEDIA_ROUTE_PREFIX)) return;
  const path = parsed.pathname.slice(MEDIA_ROUTE_PREFIX.length);
  if (!path || path.includes("..")) return;
  await supabase.storage.from(BUCKET).remove([path]);
}
