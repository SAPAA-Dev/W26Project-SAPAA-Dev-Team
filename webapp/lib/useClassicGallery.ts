import { useEffect, useMemo, useRef, useState } from "react";
import { PHOTO_CURSOR_HEADER } from "@/lib/galleryPaging";

type GalleryRecord<Item> = Omit<Item, "_sortDate" | "kind"> & { created_at?: string | null };

type GalleryFeed<Item> = {
  path: string;
  mapItem: (item: GalleryRecord<Item>) => Item;
};

type GalleryPage<Item> = { items: Item[]; cursor: string | null };

class GalleryAccessDenied extends Error {}

async function fetchPage<Item>(feed: GalleryFeed<Item>, cursor?: string): Promise<GalleryPage<Item>> {
  const url = cursor ? `${feed.path}?${new URLSearchParams({ cursor })}` : feed.path;
  const response = await fetch(url);
  if (response.status === 401 || response.status === 403) throw new GalleryAccessDenied();
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Failed to load gallery");
  return {
    items: (body.items ?? []).map(feed.mapItem),
    cursor: response.headers.get(PHOTO_CURSOR_HEADER),
  };
}

function sortTime(date: string) {
  const time = Date.parse(date);
  return Number.isNaN(time) ? -Infinity : time;
}

export function useClassicGallery<Item extends { _sortDate: string }>(feeds: readonly GalleryFeed<Item>[]) {
  const [pages, setPages] = useState<GalleryPage<Item>[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [selectedImage, setSelectedImage] = useState<Item | null>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    let active = true;
    Promise.all(feeds.map((feed) => fetchPage(feed)))
      .then((initialPages) => { if (active) setPages(initialPages); })
      .catch((error) => console.error("Gallery fetch error:", error))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [feeds]);

  const items = useMemo(() => pages.flatMap((page) => page.items)
    .sort((a, b) => sortTime(b._sortDate) - sortTime(a._sortDate)), [pages]);
  const hasMore = pages.some((page) => page.cursor !== null);

  async function loadMore() {
    if (!hasMore || inFlight.current) return;
    inFlight.current = true;
    setLoadingMore(true);
    setLoadMoreError(false);
    try {
      const nextPages = await Promise.all(pages.map((page, index) => {
        if (!page.cursor) return null;
        return fetchPage(feeds[index], page.cursor).catch((error: unknown) => {
          if (error instanceof GalleryAccessDenied) {
            setPages([]);
            setSelectedImage(null);
            setAccessDenied(true);
          }
          throw error;
        });
      }));
      setPages((current) => current.map((page, index) => {
        const next = nextPages[index];
        return next ? { items: [...page.items, ...next.items], cursor: next.cursor } : page;
      }));
    } catch (error) {
      if (!(error instanceof GalleryAccessDenied)) setLoadMoreError(true);
    } finally {
      inFlight.current = false;
      setLoadingMore(false);
    }
  }

  function removeItem(matches: (item: Item) => boolean) {
    setPages((current) => current.map((page) => ({
      ...page,
      items: page.items.filter((item) => !matches(item)),
    })));
  }

  return {
    items, loading, hasMore, loadingMore, loadMoreError, accessDenied, loadMore, removeItem,
    selectedImage, setSelectedImage,
  };
}
