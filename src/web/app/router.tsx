import { createBrowserRouter } from "react-router";
import { lazy, Suspense, type ReactNode } from "react";
import { Layout } from "./Layout";
import { HomePage } from "../features/home/HomePage";
import { prefetchApi } from "../shared/hooks/useApi";

const loadArticle = () => import("../features/articles/ArticlePage");
const loadKnowledge = () => import("../features/knowledge/KnowledgePage");
const loadLibrary = () => import("../features/library/LibraryPage");
const loadEditorial = () => import("../features/editorial/EditorialPage");
const loadVideos = () => import("../features/videos/VideosPage");
const loadDiagrams = () => import("../features/diagrams/DiagramsGalleryPage");
const loadPlanner = () => import("../features/planner/ProtocolPlannerPage");
const loadSponsor = () => import("../features/duyvo/SponsorPage");
const loadMeet = () => import("../features/duyvo/MeetPage");

// Tách mã theo trang: trang chủ tải ngay, các trang khác tải khi cần
const ArticlePage = lazy(() => loadArticle().then((m) => ({ default: m.ArticlePage })));
const KnowledgePage = lazy(() => loadKnowledge().then((m) => ({ default: m.KnowledgePage })));
const LibraryPage = lazy(() => loadLibrary().then((m) => ({ default: m.LibraryPage })));
const EditorialPage = lazy(() => loadEditorial().then((m) => ({ default: m.EditorialPage })));
const VideosPage = lazy(() => loadVideos().then((m) => ({ default: m.VideosPage })));
const DiagramsGalleryPage = lazy(() => loadDiagrams().then((m) => ({ default: m.DiagramsGalleryPage })));
const ProtocolPlannerPage = lazy(() => loadPlanner().then((m) => ({ default: m.ProtocolPlannerPage })));
const SponsorPage = lazy(() => loadSponsor().then((m) => ({ default: m.SponsorPage })));
const MeetPage = lazy(() => loadMeet().then((m) => ({ default: m.MeetPage })));
const AdminPage = lazy(() => import("../features/admin/AdminPage").then((m) => ({ default: m.AdminPage })));
const ReviewQueuePage = lazy(() => import("../features/admin/ReviewQueuePage").then((m) => ({ default: m.ReviewQueuePage })));
const EmbedArticle = lazy(() => import("../features/articles/EmbedArticle").then((m) => ({ default: m.EmbedArticle })));
const EmbedProduct = lazy(() => import("../features/embed/EmbedProduct").then((m) => ({ default: m.EmbedProduct })));

const preloadedChunks = new Set<string>();

/** Tải sẵn JS chunk + dữ liệu API chính của trang khi người dùng di chuột hoặc chạm tab. */
export function preloadRoute(path: string) {
  const clean = path.split("?")[0] ?? path;
  const runChunk = (key: string, loader: () => Promise<unknown>) => {
    if (preloadedChunks.has(key)) return;
    preloadedChunks.add(key);
    void loader().catch(() => { preloadedChunks.delete(key); });
  };

  if (clean === "/kien-thuc") {
    runChunk(clean, loadKnowledge);
    prefetchApi("/articles?limit=50");
    prefetchApi("/glossary");
    prefetchApi("/references");
  } else if (clean === "/video") {
    runChunk(clean, loadVideos);
    prefetchApi("/videos/latest?limit=24");
  } else if (clean === "/thu-vien-tai-lieu") {
    runChunk(clean, loadLibrary);
    prefetchApi("/references");
  } else if (clean === "/so-do") {
    runChunk(clean, loadDiagrams);
  } else if (clean === "/lap-lich") {
    runChunk(clean, loadPlanner);
  } else if (clean === "/cach-bien-soan") {
    runChunk(clean, loadEditorial);
  } else if (clean === "/tai-tro") {
    runChunk(clean, loadSponsor);
  } else if (clean === "/giao-luu") {
    runChunk(clean, loadMeet);
  } else if (clean.startsWith("/bai-viet/")) {
    runChunk("/bai-viet", loadArticle);
    const slug = clean.slice("/bai-viet/".length);
    if (slug) prefetchApi(`/articles/${slug}`);
  }
}

function RouteError() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-2xl font-extrabold text-deep">Không tải xong nội dung trang</h1>
      <p className="mt-2 text-sm text-soft">
        Kết nối vừa bị gián đoạn hoặc trang vừa được cập nhật phiên bản mới. Vui lòng tải lại để tiếp tục đọc.
      </p>
      <button
        type="button"
        onClick={() => location.reload()}
        className="mt-5 rounded-full bg-deep px-5 py-2.5 text-sm font-bold text-white hover:bg-leaf"
      >
        Tải lại trang
      </button>
    </div>
  );
}

const s = (el: ReactNode) => <Suspense fallback={<div className="p-6 text-soft">Đang tải…</div>}>{el}</Suspense>;

export const router = createBrowserRouter([
  { path: "/embed/bai-viet/:slug", element: s(<EmbedArticle />), errorElement: <RouteError /> },
  { path: "/embed/san-pham/:key", element: s(<EmbedProduct />), errorElement: <RouteError /> },
  { path: "/admin", element: s(<AdminPage />), errorElement: <RouteError /> },
  { path: "/admin/hang-cho", element: s(<ReviewQueuePage />), errorElement: <RouteError /> },
  {
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "bai-viet/:slug", element: s(<ArticlePage />) },
      { path: "kien-thuc", element: s(<KnowledgePage />) },
      { path: "thu-vien-tai-lieu", element: s(<LibraryPage />) },
      { path: "video", element: s(<VideosPage />) },
      { path: "so-do", element: s(<DiagramsGalleryPage />) },
      { path: "lap-lich", element: s(<ProtocolPlannerPage />) },
      { path: "cach-bien-soan", element: s(<EditorialPage />) },
      { path: "tai-tro", element: s(<SponsorPage />) },
      { path: "giao-luu", element: s(<MeetPage />) },
      { path: "*", element: <p className="mx-auto max-w-3xl p-8">Không tìm thấy trang.</p> },
    ],
  },
]);
