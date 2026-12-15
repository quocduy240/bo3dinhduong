import { createBrowserRouter } from "react-router";
import { lazy, Suspense, type ReactNode } from "react";
import { Layout } from "./Layout";
import { HomePage } from "../features/home/HomePage";

// Tách mã theo trang: trang chủ tải ngay, các trang khác tải khi cần
const ArticlePage = lazy(() => import("../features/articles/ArticlePage").then((m) => ({ default: m.ArticlePage })));
const KnowledgePage = lazy(() => import("../features/knowledge/KnowledgePage").then((m) => ({ default: m.KnowledgePage })));
const LibraryPage = lazy(() => import("../features/library/LibraryPage").then((m) => ({ default: m.LibraryPage })));
const EditorialPage = lazy(() => import("../features/editorial/EditorialPage").then((m) => ({ default: m.EditorialPage })));
const VideosPage = lazy(() => import("../features/videos/VideosPage").then((m) => ({ default: m.VideosPage })));
const DiagramsGalleryPage = lazy(() => import("../features/diagrams/DiagramsGalleryPage").then((m) => ({ default: m.DiagramsGalleryPage })));
const ProtocolPlannerPage = lazy(() => import("../features/planner/ProtocolPlannerPage").then((m) => ({ default: m.ProtocolPlannerPage })));
const SponsorPage = lazy(() => import("../features/duyvo/SponsorPage").then((m) => ({ default: m.SponsorPage })));
const MeetPage = lazy(() => import("../features/duyvo/MeetPage").then((m) => ({ default: m.MeetPage })));
const AdminPage = lazy(() => import("../features/admin/AdminPage").then((m) => ({ default: m.AdminPage })));
const ReviewQueuePage = lazy(() => import("../features/admin/ReviewQueuePage").then((m) => ({ default: m.ReviewQueuePage })));
const EmbedArticle = lazy(() => import("../features/articles/EmbedArticle").then((m) => ({ default: m.EmbedArticle })));
const EmbedProduct = lazy(() => import("../features/embed/EmbedProduct").then((m) => ({ default: m.EmbedProduct })));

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
