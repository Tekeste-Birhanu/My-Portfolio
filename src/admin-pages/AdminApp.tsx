import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { AdminAuthProvider } from "./auth/AuthContext.tsx";
import {
  AdminCallbackPage,
  AdminLoginPage,
  PasswordRecoveryPage,
  RequireAdmin,
} from "./auth/AuthPages.tsx";
import { AdminNotFoundPage } from "../shared/components/PublicPageStates.tsx";
import {
  AdminProjectsPage,
} from "./projects/ProjectsPage.tsx";
import { AdminProjectEditor } from "./projects/ProjectEditor.tsx";
import { AdminLayout } from "./shared/AdminLayout.tsx";
import { AdminProfilePage } from "./profile/ProfilePage.tsx";
import { AdminContactPage } from "./contact/ContactPage.tsx";
import { AdminMessageDetailPage } from "./contact/MessageDetailPage.tsx";

function LegacyContactRouteRedirect() {
  const { messageId } = useParams();
  return (
    <Navigate
      to={messageId ? `/admin/contact/${messageId}` : "/admin/contact"}
      replace
    />
  );
}

function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<AdminLoginPage />} />
      <Route path="callback" element={<AdminCallbackPage />} />
      <Route path="reset-password" element={<PasswordRecoveryPage />} />
      <Route
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      >
        <Route path="projects" element={<AdminProjectsPage />} />
        <Route path="projects/new" element={<AdminProjectEditor isNew />} />
        <Route path="projects/:projectId" element={<AdminProjectEditor />} />
        <Route path="about" element={<AdminProfilePage />} />
        <Route
          path="profile"
          element={<Navigate to="/admin/about" replace />}
        />
        <Route path="contact" element={<AdminContactPage />} />
        <Route path="contact/:messageId" element={<AdminMessageDetailPage />} />
        <Route path="mailbox" element={<LegacyContactRouteRedirect />} />
        <Route
          path="mailbox/:messageId"
          element={<LegacyContactRouteRedirect />}
        />
      </Route>
      <Route path="*" element={<AdminNotFoundPage />} />
    </Routes>
  );
}

export default function AdminApp() {
  return (
    <AdminAuthProvider>
      <a
        className="fixed top-2 left-2 z-20 -translate-y-[160%] border border-border bg-surface px-4 py-[0.65rem] focus:translate-y-0 text-accent underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
        href="#main-content"
      >
        Skip to content
      </a>
      <main
        className="admin-workspace main-content mx-auto w-[min(100%_-_2rem,92rem)] min-h-[calc(100vh_-_9rem)] pt-[4.25rem] min-[1024px]:pt-0 max-[639px]:min-h-[calc(100vh_-_8rem)] max-[767px]:pb-[calc(4.25rem_+_max(1rem,env(safe-area-inset-bottom))_+_1rem)] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
        id="main-content"
        tabIndex={-1}
      >
        <AdminRoutes />
      </main>
    </AdminAuthProvider>
  );
}
