import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ShoppingCart, Package, FileText, Settings, LogOut } from 'lucide-react';
import { initializeData } from './db';

// Pages placeholders
import POSPage from './pages/POSPage';
import DashboardPage from './pages/DashboardPage';
import ProductsPage from './pages/ProductsPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';

function Sidebar() {
  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <ShoppingCart size={32} color="var(--primary)" />
        Rissoul
      </div>
      <nav>
        <NavLink to="/pos" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
          <ShoppingCart size={20} /> Kasir (POS)
        </NavLink>
        <NavLink to="/dashboard" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
          <LayoutDashboard size={20} /> Dashboard
        </NavLink>
        <NavLink to="/products" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
          <Package size={20} /> Produk & Stok
        </NavLink>
        <NavLink to="/reports" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
          <FileText size={20} /> Laporan
        </NavLink>
        <NavLink to="/settings" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
          <Settings size={20} /> Pengaturan
        </NavLink>
      </nav>
    </div>
  );
}

function App() {
  useEffect(() => {
    // Initialize DB with default data if empty
    initializeData();
  }, []);

  return (
    <Router>
      <div className="app-container">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<POSPage />} />
            <Route path="/pos" element={<POSPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
