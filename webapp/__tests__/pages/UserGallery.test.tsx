import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import GalleryPage from "../../app/gallery/page";


jest.mock('@/utils/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getSession: jest.fn().mockResolvedValue({
        data: {
          session: {
            user: {
              email: 'test@test.com',
              app_metadata: {
                role: 'admin',
              },
              user_metadata: {
                full_name: 'Test User',
                avatar_url: '',
              },
            },
          },
        },
        error: null,
      }),
      onAuthStateChange: jest.fn(() => ({
        data: { subscription: { unsubscribe: jest.fn() } },
      })),
    },
  }),
}));

jest.mock("@/components/HeaderDropdown", () => function MockHeaderDropdown() { return <div>UserNavBarMock</div>; });
jest.mock("@/components/ProtectedRoute", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock next/router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

export const createClient = () => ({
  auth: {
    getSession: jest.fn().mockResolvedValue({
      data: { session: null },
      error: null,
    }),
    onAuthStateChange: jest.fn(() => ({
      data: { subscription: { unsubscribe: jest.fn() } },
    })),
  },
});

const mockGalleryItems = [
  {
    id: "img-1",
    response_id: "resp-1",
    question_id: "q-1",
    caption: "Cross Country skil trails",
    identifier: "Ski Trails",
    date: "2026-01-31",
    content_type: "image/jpeg",
    photographer: "Raiyana Rahman",
    file_size_bytes: 506701,
    filename:
      "Riverlot56NA-2026-01-31-RaiyanaRahman-SkiTrails-aa05346a.jpg",
    site_id: 207,
    site_name: "Riverlot 56 (NA)",
    imageUrl:
      "https://example.com/Riverlot56NA-2026-01-31-RaiyanaRahman-SkiTrails-aa05346a.jpg",
  },
];

const homePageItemsForUser = [
  {
    id: 16,
    site_id: 207,
    site_name: "Riverlot 56 (NA)",
    date: "2026-01-31",
    photographer: "Raiyana Rahman",
    caption: "Cross Country skil trails",
    identifier: "Ski Trails",
    filename:
      "Riverlot56NA-2026-01-31-RaiyanaRahman-SkiTrails-0642088a-b29f-400a-9ce7-e1003fa1e928.jpg",
    file_size_bytes: 506701,
    imageUrl:
      "https://example.com/Riverlot56NA-2026-01-31-RaiyanaRahman-SkiTrails-0642088a-b29f-400a-9ce7-e1003fa1e928.jpg",
  },
  {
    id: 21,
    site_id: 207,
    site_name: "Riverlot 56 (NA)",
    date: "2026-01-31",
    photographer: "Zoe Prefontaine",
    caption:
      "A partially broken tree trunk hanging among surrounding tree likely damaged by weather or decay. CMPUT 401 team",
    identifier: "Broken Tree Trunk",
    filename:
      "Riverlot56NA-2026-01-31-ZoePrefontaine-BrokenTreeTrunk-f6f399ce-3521-4fa4-987a-43cf356c693b.jpg",
    file_size_bytes: 1852012,
    imageUrl:
      "https://example.com/Riverlot56NA-2026-01-31-ZoePrefontaine-BrokenTreeTrunk-f6f399ce-3521-4fa4-987a-43cf356c693b.jpg",
  },
];

function mockFetchSuccess(items = mockGalleryItems) {
  (global.fetch as jest.Mock).mockImplementation((url: string) => {
    if (url.includes("/api/user-gallery/homepage-upload")) {
      return Promise.resolve({ ok: true, headers: new Headers(), json: async () => ({ items: homePageItemsForUser }) });
    }
    return Promise.resolve({ ok: true, headers: new Headers(), json: async () => ({ items }) });
  });
}

describe("UserGalleryPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
    jest.spyOn(console, "log").mockImplementation(() => {});
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("(#678) can continue an empty report page and retry without losing the current search", async () => {
    const nextPage = "/api/user-gallery/sir-upload?cursor=500";
    const matched = { ...mockGalleryItems[0], identifier: "Wetland marker", caption: "Frost on the marker" };
    let nextAttempts = 0;
    (global.fetch as jest.Mock).mockImplementation(async (url: string) => {
      if (url === nextPage && nextAttempts++ === 0) {
        return { ok: false, status: 503, json: async () => ({ error: "Gallery unavailable" }) };
      }
      const headers = new Headers(url === "/api/user-gallery/sir-upload" ? { "X-Next-Cursor": "500" } : {});
      return { ok: true, headers, json: async () => ({
        items: url === nextPage ? [matched] : url.endsWith("homepage-upload") ? homePageItemsForUser : [],
      }) };
    });
    render(<GalleryPage />);

    const more = await screen.findByRole("button", { name: "Load more images" });
    expect(screen.getByText("Search applies to images loaded so far.")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/search by site/i), { target: { value: "Wetland marker" } });
    expect(screen.getByText("No matching images loaded.")).toBeInTheDocument();

    fireEvent.click(more);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load more images. Try again.");
    expect(screen.getByPlaceholderText(/search by site/i)).toHaveValue("Wetland marker");
    fireEvent.change(screen.getByPlaceholderText(/search by site/i), { target: { value: "Broken Tree Trunk" } });
    expect(screen.getByRole("img", { name: "Broken Tree Trunk" })).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/search by site/i), { target: { value: "Wetland marker" } });
    fireEvent.click(screen.getByRole("button", { name: "Load more images" }));

    expect(await screen.findByRole("img", { name: "Wetland marker" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load more images" })).not.toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(4);
    expect(global.fetch).toHaveBeenNthCalledWith(3, nextPage);
    expect(global.fetch).toHaveBeenNthCalledWith(4, nextPage);
  });

  it.each([401, 403])("(#678) clears loaded cards and an open preview when continuation returns %i", async (status) => {
    const photo = { ...mockGalleryItems[0], identifier: "North trail photo" };
    let finishContinuation!: (response: Response) => void;
    const continuation = new Promise<Response>((resolve) => { finishContinuation = resolve; });
    (global.fetch as jest.Mock).mockImplementation(async (url: string) => {
      if (url === "/api/user-gallery/sir-upload?cursor=500") return continuation;
      const isReport = url === "/api/user-gallery/sir-upload";
      return {
        ok: true,
        headers: new Headers(isReport ? { "X-Next-Cursor": "500" } : {}),
        json: async () => ({ items: isReport ? [photo] : homePageItemsForUser }),
      };
    });
    render(<GalleryPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Load more images" }));
    fireEvent.click(screen.getByRole("img", { name: "North trail photo" }));
    expect(screen.getByText(photo.filename)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Broken Tree Trunk" })).toBeInTheDocument();
    finishContinuation(new Response(null, { status }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Access to the image gallery was denied.");
    expect(screen.queryByText(photo.filename)).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "North trail photo" })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Broken Tree Trunk" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load more images" })).not.toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(3);
  });

  it("renders all uploaded image cards after fetch", async () => {
    mockFetchSuccess();
    render(<GalleryPage />);
  
    expect(screen.getByText("Loading gallery...")).toBeInTheDocument();
  
    await waitFor(() => {
      expect(screen.queryByText("Loading gallery...")).not.toBeInTheDocument();
    });
 
    expect(global.fetch).toHaveBeenCalledWith("/api/user-gallery/sir-upload");
    expect(global.fetch).toHaveBeenCalledWith("/api/user-gallery/homepage-upload");
    expect(
      screen.getByRole("heading", { level: 1, name: "Image Gallery" })
    ).toBeInTheDocument();
    expect(screen.getByText("UserNavBarMock")).toBeInTheDocument();

    expect(screen.getAllByText("Riverlot 56 (NA)").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Ski Trails").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Broken Tree Trunk").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Jan 31, 2026").length).toBeGreaterThanOrEqual(2);
  });

  it("finds photos by their displayed date and rejects a date without matches (#372)", async () => {
    mockFetchSuccess();
    render(<GalleryPage />);

    await screen.findAllByText("Jan 31, 2026");
    const search = screen.getByPlaceholderText(/search by site/i);

    fireEvent.change(search, { target: { value: "Jan 31, 2026" } });
    expect(screen.getAllByText("Jan 31, 2026")).not.toHaveLength(0);

    fireEvent.change(search, { target: { value: "Feb 1, 2026" } });
    expect(screen.queryByText("Jan 31, 2026")).not.toBeInTheDocument();
  });

  it("user can click an image card to open modal with metadata and associated site", async () => {
    mockFetchSuccess();
    render(<GalleryPage />);

    await waitFor(() => {
      expect(screen.queryByText("Loading gallery...")).not.toBeInTheDocument();
    });

    const targetImage = screen.getAllByAltText("Ski Trails")[0];
    const openButton = targetImage.closest("button");
    expect(openButton).not.toBeNull();

    fireEvent.click(openButton!);

    expect(screen.getByText("Site")).toBeInTheDocument();
    expect(screen.getByText("Caption")).toBeInTheDocument();
    expect(screen.getByText("Identifier")).toBeInTheDocument();
    expect(screen.getByText("Date")).toBeInTheDocument();
    expect(screen.getByText("Filename")).toBeInTheDocument();

    expect(screen.getAllByText("Riverlot 56 (NA)").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Cross Country skil trails").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ski Trails").length).toBeGreaterThan(0);
    expect(screen.getByText("January 31, 2026")).toBeInTheDocument();
    expect(
      screen.getByText("Riverlot56NA-2026-01-31-RaiyanaRahman-SkiTrails-aa05346a.jpg")
    ).toBeInTheDocument();

    const fullImageLink = screen.getByRole("link", {
      name: "Open full image in new tab",
    });
    expect(fullImageLink).toHaveAttribute(
      "href",
      "https://example.com/Riverlot56NA-2026-01-31-RaiyanaRahman-SkiTrails-aa05346a.jpg"
    );
    expect(fullImageLink).toHaveAttribute("target", "_blank");
  });

  it("shows empty state when API returns no images", async () => {
    (global.fetch as jest.Mock).mockImplementation(() =>
      Promise.resolve({ ok: true, headers: new Headers(), json: async () => ({ items: [] }) })
    );
    render(<GalleryPage />);

    await waitFor(() => {
      expect(screen.queryByText("Loading gallery...")).not.toBeInTheDocument();
    });

    expect(screen.getByText("No images found.")).toBeInTheDocument();
  });

  it("handles API error response without crashing", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      json: async () => ({ error: "Failed to load gallery" }),
    });

    render(<GalleryPage />);

    await waitFor(() => {
      expect(screen.queryByText("Loading gallery...")).not.toBeInTheDocument();
    });

    expect(screen.getByRole("heading", { level: 1, name: "Image Gallery" })).toBeInTheDocument();
    expect(screen.getByText("No images found.")).toBeInTheDocument();
    expect(console.error).toHaveBeenCalled();
  });
});
