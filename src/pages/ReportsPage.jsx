import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Download, TrendingUp, Wallet, CreditCard, BarChart3, Filter } from 'lucide-react';
import { format, parse, startOfWeek, endOfWeek } from 'date-fns';

export default function ReportsPage() {
  const transactions = useLiveQuery(() => db.transactions.toArray(), []) || [];
  const transactionItems = useLiveQuery(() => db.transactionItems.toArray(), []) || [];
  
  const [reportType, setReportType] = useState('month');
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth() + 1);
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [filterWeek, setFilterWeek] = useState(format(new Date(), "RRRR-'W'II"));

  let weekDateObj = null;
  let wStart = null;
  let wEnd = null;
  let weekLabel = '';
  if (reportType === 'week' && filterWeek) {
    try {
      weekDateObj = parse(filterWeek, "RRRR-'W'II", new Date());
      wStart = startOfWeek(weekDateObj, { weekStartsOn: 1 });
      wEnd = endOfWeek(weekDateObj, { weekStartsOn: 1 });
      weekLabel = `${format(wStart, 'dd MMM yyyy')} - ${format(wEnd, 'dd MMM yyyy')}`;
    } catch (e) {
      console.error(e);
    }
  }

  const filteredTx = transactions.filter(tx => {
    const d = new Date(tx.date);
    if (reportType === 'month') {
      return (d.getMonth() + 1) === Number(filterMonth) && d.getFullYear() === Number(filterYear);
    } else {
      if (!wStart || !wEnd) return false;
      return d >= wStart && d <= wEnd;
    }
  });

  const totalRevenue = filteredTx.reduce((sum, tx) => sum + tx.total, 0);
  const totalProfit = filteredTx.reduce((sum, tx) => sum + (tx.profit || 0), 0);
  const totalTransactions = filteredTx.length;
  const avgTransaction = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

  const exportExcel = () => {
    if(filteredTx.length === 0) return alert('Tidak ada data');
    const ws = XLSX.utils.json_to_sheet(filteredTx.map(t => {
      const items = transactionItems.filter(i => i.transactionId === t.id);
      const itemNames = items.map(i => `${i.name} (x${i.qty})`).join(', ');
      return {
        'Nama Risol': itemNames || '-',
        'Tanggal': format(new Date(t.date), 'dd/MM/yyyy HH:mm'),
        'Subtotal': t.subtotal,
        'Diskon': t.discount,
        'Total': t.total,
        'Metode Bayar': t.paymentMethod,
        'Laba': t.profit || 0
      };
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Laporan");
    
    let fileName = `Laporan_Rissoul_${filterMonth}_${filterYear}.xlsx`;
    if (reportType === 'week' && wStart && wEnd) {
      fileName = `Laporan_Rissoul_Mingguan_${format(wStart, 'dd-MM-yyyy')}_sampai_${format(wEnd, 'dd-MM-yyyy')}.xlsx`;
    }
    
    XLSX.writeFile(wb, fileName);
  };

  const exportPDF = () => {
    if(filteredTx.length === 0) return alert('Tidak ada data');
    const doc = new jsPDF();
    
    let title = `Laporan Penjualan Rissoul - Bulan ${filterMonth} Tahun ${filterYear}`;
    let fileName = `Laporan_Rissoul_${filterMonth}_${filterYear}.pdf`;
    if (reportType === 'week' && wStart && wEnd) {
      title = `Laporan Penjualan Rissoul - Mingguan (${format(wStart, 'dd MMM')} - ${format(wEnd, 'dd MMM yyyy')})`;
      fileName = `Laporan_Rissoul_Mingguan_${format(wStart, 'dd-MM-yyyy')}_sampai_${format(wEnd, 'dd-MM-yyyy')}.pdf`;
    }
    
    doc.text(title, 14, 15);
    
    const tableData = filteredTx.map(t => {
      const items = transactionItems.filter(i => i.transactionId === t.id);
      const itemNames = items.map(i => `${i.name} (x${i.qty})`).join(', ');
      return [
        itemNames || '-',
        format(new Date(t.date), 'dd/MM/yyyy HH:mm'),
        `Rp ${t.total.toLocaleString('id-ID')}`,
        t.paymentMethod,
        `Rp ${(t.profit || 0).toLocaleString('id-ID')}`
      ];
    });

    doc.autoTable({
      head: [['Nama Risol', 'Tanggal', 'Total', 'Pembayaran', 'Laba']],
      body: tableData,
      startY: 25,
    });

    doc.save(fileName);
  };

  return (
    <div style={{ animation: 'fadeIn 0.5s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ marginBottom: '8px' }}>Laporan Penjualan</h1>
          <div style={{ color: 'var(--text-muted)' }}>Pantau performa bisnis Rissoul Anda secara real-time</div>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={exportExcel} style={{ backgroundColor: 'white' }}>
            <Download size={18}/> Export Excel
          </button>
          <button className="btn btn-primary" onClick={exportPDF}>
            <Download size={18}/> Export PDF
          </button>
        </div>
      </div>

      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-icon primary">
            <TrendingUp size={28} />
          </div>
          <div className="metric-content">
            <div className="metric-label">Total Pendapatan</div>
            <div className="metric-value">Rp {totalRevenue.toLocaleString('id-ID')}</div>
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-icon success">
            <Wallet size={28} />
          </div>
          <div className="metric-content">
            <div className="metric-label">Laba Bersih</div>
            <div className="metric-value">Rp {totalProfit.toLocaleString('id-ID')}</div>
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-icon info">
            <CreditCard size={28} />
          </div>
          <div className="metric-content">
            <div className="metric-label">Total Transaksi</div>
            <div className="metric-value">{totalTransactions}</div>
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-icon warning">
            <BarChart3 size={28} />
          </div>
          <div className="metric-content">
            <div className="metric-label">Rata-rata Transaksi</div>
            <div className="metric-value">Rp {Math.round(avgTransaction).toLocaleString('id-ID')}</div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '24px', padding: '20px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', color: 'var(--text-main)', fontWeight: 600 }}>
          <Filter size={20} style={{ color: 'var(--primary)' }} />
          <span>Filter Laporan</span>
        </div>
        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div className="form-group" style={{ marginBottom: 0, flex: '1', minWidth: '200px' }}>
            <label className="form-label">Jenis Laporan</label>
            <select className="form-control" value={reportType} onChange={e => setReportType(e.target.value)}>
              <option value="month">Bulanan</option>
              <option value="week">Mingguan</option>
            </select>
          </div>

          {reportType === 'month' ? (
            <>
              <div className="form-group" style={{ marginBottom: 0, flex: '1', minWidth: '200px' }}>
                <label className="form-label">Bulan</label>
                <select className="form-control" value={filterMonth} onChange={e => setFilterMonth(e.target.value)}>
                  {['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'].map((m, i) => (
                    <option key={i+1} value={i+1}>{m}</option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0, flex: '1', minWidth: '200px' }}>
                <label className="form-label">Tahun</label>
                <input type="number" className="form-control" value={filterYear} onChange={e => setFilterYear(e.target.value)} />
              </div>
            </>
          ) : (
            <div className="form-group" style={{ marginBottom: 0, flex: '2', minWidth: '300px', position: 'relative' }}>
              <label className="form-label">Pilih Minggu</label>
              <input 
                type="week" 
                className="form-control" 
                value={filterWeek} 
                onChange={e => setFilterWeek(e.target.value)} 
              />
              {weekLabel && (
                <small style={{position:'absolute', top:'100%', left:0, marginTop:'6px', color:'var(--primary-dark)', fontWeight: 500, whiteSpace:'nowrap', fontSize: '12px'}}>
                  Rentang: {weekLabel}
                </small>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Item Pesanan</th>
                <th style={{ textAlign: 'left' }}>Tanggal</th>
                <th style={{ textAlign: 'right' }}>Subtotal</th>
                <th style={{ textAlign: 'right' }}>Diskon</th>
                <th style={{ textAlign: 'right' }}>Total</th>
                <th style={{ textAlign: 'center' }}>Pembayaran</th>
                <th style={{ textAlign: 'right' }}>Laba</th>
              </tr>
            </thead>
            <tbody>
              {filteredTx.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                      <BarChart3 size={48} style={{ color: 'var(--border)', opacity: 0.5 }} />
                      <div>Belum ada transaksi pada periode ini</div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTx.map(t => {
                  const items = transactionItems.filter(i => i.transactionId === t.id);
                  const itemNames = items.map(i => `${i.name} (x${i.qty})`).join(', ');
                  return (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 500 }}>{itemNames || '-'}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{format(new Date(t.date), 'dd MMM yyyy HH:mm')}</td>
                    <td style={{ textAlign: 'right' }}>Rp {t.subtotal.toLocaleString('id-ID')}</td>
                    <td style={{ textAlign: 'right', color: 'var(--danger)' }}>
                      {t.discount > 0 ? `-Rp ${t.discount.toLocaleString('id-ID')}` : '-'}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 'bold', color: 'var(--primary-dark)' }}>Rp {t.total.toLocaleString('id-ID')}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`badge ${t.paymentMethod === 'Cash' ? 'badge-cash' : 'badge-qris'}`}>
                        {t.paymentMethod}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', color: 'var(--success)', fontWeight: 600 }}>Rp {(t.profit || 0).toLocaleString('id-ID')}</td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
