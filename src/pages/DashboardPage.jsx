import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { TrendingUp, Package, AlertTriangle, DollarSign } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  BarElement
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { format, isSameDay } from 'date-fns';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

export default function DashboardPage() {
  const transactions = useLiveQuery(() => db.transactions.toArray()) || [];
  const products = useLiveQuery(() => db.products.toArray()) || [];

  // Metrik Hari Ini
  const today = new Date();
  const todaysTx = transactions.filter(t => isSameDay(new Date(t.date), today));
  
  const todaySales = todaysTx.reduce((sum, t) => sum + t.total, 0);
  const todayProfit = todaysTx.reduce((sum, t) => sum + (t.profit || 0), 0);
  const todayTxCount = todaysTx.length;

  const lowStockProducts = products.filter(p => p.stock <= 10);

  // Data Grafik 7 Hari Terakhir
  const chartLabels = [];
  const chartDataSales = [];
  
  for(let i=6; i>=0; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    chartLabels.push(format(d, 'dd MMM'));
    
    const salesOnDay = transactions
      .filter(t => isSameDay(new Date(t.date), d))
      .reduce((sum, t) => sum + t.total, 0);
      
    chartDataSales.push(salesOnDay);
  }

  const lineChartData = {
    labels: chartLabels,
    datasets: [
      {
        label: 'Penjualan',
        data: chartDataSales,
        borderColor: '#9b6cce',
        backgroundColor: 'rgba(155, 108, 206, 0.5)',
        tension: 0.3,
        fill: true
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
      title: { display: false, text: 'Penjualan 7 Hari Terakhir' }
    }
  };

  return (
    <div className="page-animate">
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ marginBottom: '8px' }}>Dashboard</h1>
        <div style={{ color: 'var(--text-muted)' }}>Ringkasan performa bisnis Rissoul Anda</div>
      </div>

      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-icon primary">
            <DollarSign size={28} />
          </div>
          <div className="metric-content">
            <div className="metric-label">Penjualan Hari Ini</div>
            <div className="metric-value">Rp {todaySales.toLocaleString('id-ID')}</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon success">
            <TrendingUp size={28} />
          </div>
          <div className="metric-content">
            <div className="metric-label">Laba Hari Ini</div>
            <div className="metric-value">Rp {todayProfit.toLocaleString('id-ID')}</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon info">
            <Package size={28} />
          </div>
          <div className="metric-content">
            <div className="metric-label">Transaksi Hari Ini</div>
            <div className="metric-value">{todayTxCount}</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon warning">
            <AlertTriangle size={28} />
          </div>
          <div className="metric-content">
            <div className="metric-label">Stok Menipis (&le; 10)</div>
            <div className="metric-value">{lowStockProducts.length} Produk</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        <div className="card">
          <h2 className="card-title">Grafik Penjualan 7 Hari Terakhir</h2>
          <div style={{ height: '300px' }}>
            <Line data={lineChartData} options={chartOptions} />
          </div>
        </div>

        <div className="card" style={{ padding: '24px' }}>
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={20} className="text-danger" /> Peringatan Stok Menipis
          </h2>
          {lowStockProducts.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0' }}>
              <Package size={48} style={{ opacity: 0.2, marginBottom: '12px' }} />
              <p>Stok aman semua.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {lowStockProducts.map(p => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', backgroundColor: 'rgba(255, 77, 77, 0.05)', borderRadius: '8px', border: '1px solid rgba(255, 77, 77, 0.1)' }}>
                  <div style={{ fontWeight: 500 }}>{p.name}</div>
                  <div style={{ fontWeight: 'bold', color: 'var(--danger)', backgroundColor: 'white', padding: '4px 12px', borderRadius: '20px', fontSize: '14px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                    {p.stock} {p.unit}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
