import { createHashRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { AuthLayout } from '@/layouts/AuthLayout';
import { MainLayout } from '@/layouts/MainLayout';
import { LoginPage } from '@/pages/login/LoginPage';
import { DrinksPage } from '@/pages/drinks/DrinksPage';
import { StaffsPage } from '@/pages/staffs/StaffsPage';
import { CategoriesPage } from '@/pages/categories/CategoriesPage';
import { RevenuesPage } from '@/pages/revenue/RevenuesPage';
import { ForecastsPage } from '@/pages/forecasts/ForecastsPage';
import { InvoicesPage } from '@/pages/invoices/InvoicesPage';
import { ShopPage } from '@/pages/shop/ShopPage';
import { TablesPage } from '@/pages/tables/TablesPage';
import { OrdersPage } from '@/pages/orders/OrdersPage';

export const router = createHashRouter([
  // Public routes — login wrapped in AuthLayout
  {
    element: <AuthLayout />,
    children: [
      {
        path: '/login',
        element: <LoginPage />,
      },
    ],
  },

  // Protected routes — guarded by ProtectedRoute, wrapped in MainLayout
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <MainLayout />,
        children: [
          {
            // ProtectedRoute redirects "/" to the role's landing page
            path: '/',
            element: null,
          },
          {
            path: '/drinks',
            element: <DrinksPage />,
          },
          {
            path: '/staff',
            element: <StaffsPage />,
          },
          {
            path: '/categories',
            element: <CategoriesPage />,
          },
          {
            path: '/revenue',
            element: <RevenuesPage />,
          },
          {
            path: '/forecasts',
            element: <ForecastsPage />,
          },
          {
            path: '/invoices',
            element: <InvoicesPage />,
          },
          {
            path: '/shop',
            element: <ShopPage />,
          },
          {
            path: '/tables',
            element: <TablesPage />,
          },
          {
            path: '/orders',
            element: <OrdersPage />,
          },
        ],
      },
    ],
  },

  // Catch-all — redirect unknown URLs to home (prevents custom URL bypass)
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
