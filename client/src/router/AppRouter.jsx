import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { EnterpriseLayout } from '../layouts/EnterpriseLayout';

import { SplashPage } from '../features/auth/pages/SplashPage';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { ProfilePage } from '../features/profile/pages/ProfilePage';
import { AddressListPage } from '../features/addresses/pages/AddressListPage';
import { ProductCatalogPage } from '../features/products/pages/ProductCatalogPage';
import { ProductDetailPage } from '../features/products/pages/ProductDetailPage';
import { CartPage } from '../features/cart/pages/CartPage';
import { CheckoutPage } from '../features/cart/pages/CheckoutPage';

import { AdminDashboardPage } from '../features/dashboard/pages/AdminDashboardPage';
import { AdminRentalOrdersPage } from '../features/orders/pages/AdminRentalOrdersPage';
import { AdminPickupsPage } from '../features/pickups/pages/AdminPickupsPage';
import { AdminReturnsPage } from '../features/returns/pages/AdminReturnsPage';
import { AdminProductPage } from '../features/products/pages/AdminProductPage';
import { AdminInventoryPage } from '../features/inventory/pages/AdminInventoryPage';
import { AdminPriceListPage } from '../features/pricelists/pages/AdminPriceListPage';
import { AdminQuotationPage } from '../features/quotations/pages/AdminQuotationPage';
import { AdminPaymentsPage } from '../features/payments/pages/AdminPaymentsPage';
import { AdminRepairsPage } from '../features/repairs/pages/AdminRepairsPage';
import { AdminReportsPage } from '../features/reports/pages/AdminReportsPage';
import { AdminSettingsPage } from '../features/settings/pages/AdminSettingsPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Customer Routes */}
        <Route path="/" element={<SplashPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/products" element={<ProductCatalogPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />

        {/* Protected Customer Routes */}
        <Route path="/cart" element={
          <ProtectedRoute>
            <CartPage />
          </ProtectedRoute>
        } />
        <Route path="/checkout" element={
          <ProtectedRoute>
            <CheckoutPage />
          </ProtectedRoute>
        } />
        <Route path="/profile" element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        } />
        <Route path="/addresses" element={
          <ProtectedRoute>
            <AddressListPage />
          </ProtectedRoute>
        } />

        {/* Protected 3-Tier Enterprise Admin & Staff Workspace Routes */}
        <Route path="/admin" element={
          <ProtectedRoute allowedRoles={['ADMIN', 'EMPLOYEE']}>
            <EnterpriseLayout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="products" element={<AdminProductPage />} />
          <Route path="inventory" element={<AdminInventoryPage />} />
          <Route path="quotations" element={<AdminQuotationPage />} />
          <Route path="orders" element={<AdminRentalOrdersPage />} />
          <Route path="pickups" element={<AdminPickupsPage />} />
          <Route path="returns" element={<AdminReturnsPage />} />
          <Route path="repairs" element={<AdminRepairsPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />

          {/* Strict Admin-Only Administration Views */}
          <Route path="pricelists" element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminPriceListPage />
            </ProtectedRoute>
          } />
          <Route path="reports" element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminReportsPage />
            </ProtectedRoute>
          } />
          <Route path="settings" element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminSettingsPage />
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Route>

        {/* Fallback Catch-All */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
