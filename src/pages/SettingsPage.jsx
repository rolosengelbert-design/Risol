import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { Save, Download, Upload } from 'lucide-react';

export default function SettingsPage() {
  const settings = useLiveQuery(() => db.settings.get(1));
  const [formData, setFormData] = useState({
    storeName: '',
    address: '',
    whatsapp: '',
    receiptNote: ''
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        storeName: settings.storeName || '',
        address: settings.address || '',
        whatsapp: settings.whatsapp || '',
        receiptNote: settings.receiptNote || ''
      });
    }
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    await db.settings.put({
      id: 1,
      ...formData
    });
    alert('Pengaturan berhasil disimpan!');
  };

  const handleBackup = async () => {
    try {
      const products = await db.products.toArray();
      const transactions = await db.transactions.toArray();
      const transactionItems = await db.transactionItems.toArray();
      const settingsData = await db.settings.toArray();

      const backupData = {
        products,
        transactions,
        transactionItems,
        settings: settingsData
      };

      const blob = new Blob([JSON.stringify(backupData)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Backup_Rissoul_${new Date().getTime()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Gagal backup data');
    }
  };

  const handleRestore = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!window.confirm('WARNING: Restore akan menimpa semua data saat ini. Lanjutkan?')) {
      e.target.value = null;
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target.result);
        
        await db.transaction('rw', db.products, db.transactions, db.transactionItems, db.settings, async () => {
          await db.products.clear();
          await db.transactions.clear();
          await db.transactionItems.clear();
          await db.settings.clear();

          if (data.products?.length) await db.products.bulkAdd(data.products);
          if (data.transactions?.length) await db.transactions.bulkAdd(data.transactions);
          if (data.transactionItems?.length) await db.transactionItems.bulkAdd(data.transactionItems);
          if (data.settings?.length) await db.settings.bulkAdd(data.settings);
        });

        alert('Restore data berhasil!');
        window.location.reload();
      } catch (err) {
        alert('File backup tidak valid atau gagal restore');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="page-animate">
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ marginBottom: '8px' }}>Pengaturan Toko</h1>
        <div style={{ color: 'var(--text-muted)' }}>Konfigurasi informasi toko dan kelola data aplikasi</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
        <div className="card">
          <h2 className="card-title">Informasi Toko & Struk</h2>
          <form onSubmit={handleSave}>
            <div className="form-group">
              <label className="form-label">Nama Usaha</label>
              <input 
                required 
                type="text" 
                className="form-control" 
                value={formData.storeName} 
                onChange={e => setFormData({...formData, storeName: e.target.value})} 
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Alamat Usaha</label>
              <textarea 
                className="form-control" 
                rows="3"
                value={formData.address} 
                onChange={e => setFormData({...formData, address: e.target.value})} 
              ></textarea>
            </div>

            <div className="form-group">
              <label className="form-label">Nomor WhatsApp</label>
              <input 
                type="text" 
                className="form-control" 
                value={formData.whatsapp} 
                onChange={e => setFormData({...formData, whatsapp: e.target.value})} 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Pesan Terima Kasih (Footer Struk)</label>
              <input 
                type="text" 
                className="form-control" 
                value={formData.receiptNote} 
                onChange={e => setFormData({...formData, receiptNote: e.target.value})} 
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ marginTop: '24px', padding: '16px 24px', width: '100%' }}>
              <Save size={18} /> Simpan Pengaturan
            </button>
          </form>
        </div>

        <div className="card" style={{ height: 'max-content' }}>
          <h2 className="card-title">Backup & Restore</h2>
          <div style={{ backgroundColor: 'rgba(243, 156, 18, 0.1)', padding: '16px', borderRadius: '8px', marginBottom: '24px' }}>
            <p style={{ color: '#d35400', fontSize: '14px', lineHeight: 1.5 }}>
              Data aplikasi tersimpan secara lokal di browser Anda. Lakukan <strong>backup secara rutin</strong> agar data Anda aman.
            </p>
          </div>

          <button className="btn" style={{ width: '100%', marginBottom: '16px', padding: '14px', backgroundColor: 'var(--bg-color)', color: 'var(--primary-dark)', border: '1px solid var(--border)' }} onClick={handleBackup}>
            <Download size={18} /> Backup Data (JSON)
          </button>

          <div style={{ position: 'relative' }}>
            <button className="btn" style={{ width: '100%', padding: '14px', backgroundColor: '#fff0f0', color: 'var(--danger)', border: '1px dashed var(--danger)' }}>
              <Upload size={18} /> Restore Data
            </button>
            <input 
              type="file" 
              accept=".json" 
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
              onChange={handleRestore}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
