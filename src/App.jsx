import React, { useEffect, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CustomerAuthProvider } from './context/CustomerAuthContext';
import { CartProvider } from './context/CartContext';
import ProtectedRoute from './components/Admin/ProtectedRoute';
import Navbar from './components/Layout/Navbar';
import Footer from './components/Layout/Footer';
import { LoadingState } from './components/ui/StateBlocks';
import useScrollReveal from './hooks/useScrollReveal';

// Eagerly loaded primary entry pages
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetails from './pages/ProductDetails';

// Lazy-loaded secondary storefront & customer portal pages (code-split chunks)
const About = lazy(() => import('./pages/About'));
const Services = lazy(() => import('./pages/Services'));
const Portfolio = lazy(() => import('./pages/Portfolio'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogDetails = lazy(() => import('./pages/BlogDetails'));
const Contact = lazy(() => import('./pages/Contact'));
const NotFound = lazy(() => import('./pages/NotFound'));
const DemoAccess = lazy(() => import('./pages/DemoAccess'));

const CustomerLogin = lazy(() => import('./pages/CustomerLogin'));
const CustomerRegister = lazy(() => import('./pages/CustomerRegister'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const CustomerProfile = lazy(() => import('./pages/CustomerProfile'));
const MyOrders = lazy(() => import('./pages/MyOrders'));
const OrderTracking = lazy(() => import('./pages/OrderTracking'));
const CustomManufacturing = lazy(() => import('./pages/CustomManufacturing'));

// Lazy-loaded Admin Factory Control Center (isolated bundle chunk)
const AdminLayout = lazy(() => import('./components/Admin/AdminLayout'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminInventory = lazy(() => import('./pages/admin/AdminInventory'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminManufacturing = lazy(() => import('./pages/admin/AdminManufacturing'));
const AdminProduction = lazy(() => import('./pages/admin/AdminProduction'));
const AdminQuality = lazy(() => import('./pages/admin/AdminQuality'));
const AdminDeliveries = lazy(() => import('./pages/admin/AdminDeliveries'));
const AdminCustomers = lazy(() => import('./pages/admin/AdminCustomers'));
const AdminAlerts = lazy(() => import('./pages/admin/AdminAlerts'));
const AdminReports = lazy(() => import('./pages/admin/AdminReports'));
const AdminMessages = lazy(() => import('./pages/admin/AdminMessages'));
const AdminContent = lazy(() => import('./pages/admin/AdminContent'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const PageFallback = () => (
  <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: '80px' }}>
    <LoadingState message="Loading TIRAZ..." />
  </div>
);

const PublicLayout = () => (
  <>
    <Navbar />
    <Suspense fallback={<PageFallback />}>
      <Outlet />
    </Suspense>
    <Footer />
  </>
);

const AppInner = () => {
  useScrollReveal();

  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          {/* Dedicated Split-Screen Authentication Portals */}
          <Route path="/login" element={<CustomerLogin />} />
          <Route path="/register" element={<CustomerRegister />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="inventory" element={<AdminInventory />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="manufacturing" element={<AdminManufacturing />} />
            <Route path="production" element={<AdminProduction />} />
            <Route path="quality" element={<AdminQuality />} />
            <Route path="deliveries" element={<AdminDeliveries />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="alerts" element={<AdminAlerts />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="messages" element={<AdminMessages />} />
            <Route path="content" element={<AdminContent />} />
            <Route path="services" element={<AdminContent />} />
            <Route path="blog" element={<AdminContent />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>

          {/* Public Storefront & Customer Portal */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/services" element={<Services />} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:id" element={<ProductDetails />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:id" element={<BlogDetails />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/demo" element={<DemoAccess />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/account" element={<CustomerProfile />} />
            <Route path="/orders" element={<MyOrders />} />
            <Route path="/track-order" element={<OrderTracking />} />
            <Route path="/track-order/:orderNumber" element={<OrderTracking />} />
            <Route path="/custom-manufacturing" element={<CustomManufacturing />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  );
};

function App() {
  return (
    <AuthProvider>
      <CustomerAuthProvider>
        <CartProvider>
          <Router>
            <AppInner />
          </Router>
        </CartProvider>
      </CustomerAuthProvider>
    </AuthProvider>
  );
}

export default App;
