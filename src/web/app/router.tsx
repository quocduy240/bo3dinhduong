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

const s = (el: ReactNode) => <Suspense fallback={<div className="p-6 text-soft">Đang tải…</div>}>{el}</Suspense>;

export const router = createBrowserRouter([
  { path: "/embed/bai-viet/:slug", element: s(<EmbedArticle />) },
  { path: "/embed/san-pham/:key", element: s(<EmbedProduct />) },
  { path: "/admin", element: s(<AdminPage />) },
  { path: "/admin/hang-cho", element: s(<ReviewQueuePage />) },
  {
    element: <Layout />,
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
