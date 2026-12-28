import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import ProtectedRoute from "./admin/ProtectedRoute.jsx";
import SiteLayout from "./components/SiteLayout.jsx";
import Home from "./pages/Home.jsx";
import About from "./pages/About.jsx";
import Gallery from "./pages/Gallery.jsx";
import Services from "./pages/Services.jsx";
import ServiceDetail from "./pages/ServiceDetail.jsx";
import Blogs from "./pages/Blogs.jsx";
import BlogDetail from "./pages/BlogDetail.jsx";
import StandalonePage from "./pages/StandalonePage.jsx";
import HearingAidStyles from "./pages/HearingAidStyles.jsx";
import Products from "./pages/Products.jsx";
import ProductDetail from "./pages/ProductDetail.jsx";
import Contact from "./pages/Contact.jsx";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/Checkout.jsx";
import OrderConfirmation from "./pages/OrderConfirmation.jsx";
import Legal from "./pages/Legal.jsx";
import NotFound from "./pages/NotFound.jsx";

const AdminLogin = lazy(() => import("./admin/AdminLogin.jsx"));
const AdminLayout = lazy(() => import("./admin/AdminLayout.jsx"));
const AdminDashboard = lazy(() => import("./admin/AdminDashboard.jsx"));
const AdminOrders = lazy(() => import("./admin/AdminOrders.jsx"));
const AdminOrderDetail = lazy(() => import("./admin/AdminOrderDetail.jsx"));
const AdminEnquiries = lazy(() => import("./admin/AdminEnquiries.jsx"));
const AdminProducts = lazy(() => import("./admin/AdminProducts.jsx"));
const AdminProductForm = lazy(() => import("./admin/AdminProductForm.jsx"));
const AdminServices = lazy(() => import("./admin/AdminServices.jsx"));
const AdminBlogs = lazy(() => import("./admin/AdminBlogs.jsx"));
const AdminSettings = lazy(() => import("./admin/AdminSettings.jsx"));
const AdminAccount = lazy(() => import("./admin/AdminAccount.jsx"));
const Styleguide = import.meta.env.DEV ? lazy(() => import("./pages/Styleguide.jsx")) : null;

export default function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/:slug" element={<ServiceDetail />} />
          <Route path="/blogs" element={<Blogs />} />
          <Route path="/blogs/:slug" element={<BlogDetail />} />
          <Route path="/hearing-aid-styles" element={<HearingAidStyles />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:slug" element={<ProductDetail />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order/:orderNo" element={<OrderConfirmation />} />
          <Route path="/privacy" element={<Legal page="privacy" />} />
          <Route path="/terms" element={<Legal page="terms" />} />
          <Route path="/shipping-returns" element={<Legal page="shipping-returns" />} />
          <Route path="/refund-policy" element={<Legal page="refund-policy" />} />
          <Route path="/cancellation-refund" element={<Legal page="refund-policy" />} />
          <Route path="/faq" element={<Legal page="faq" />} />
          {Styleguide && <Route path="/styleguide" element={<Styleguide />} />}
          <Route path="/:slug" element={<StandalonePage />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="orders/:id" element={<AdminOrderDetail />} />
          <Route path="enquiries" element={<AdminEnquiries />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="products/new" element={<AdminProductForm />} />
          <Route path="products/:id" element={<AdminProductForm />} />
          <Route path="services" element={<AdminServices />} />
          <Route path="blogs" element={<AdminBlogs />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="account" element={<AdminAccount />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
