import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { Plus, Edit, Trash2 } from 'lucide-react';

export default function ProductsPage() {
  const products = useLiveQuery(() => db.products.toArray());
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  const [formData, setFormData] = useState({
    name: '',
    category: 'Risol Goreng',
    hpp: 0,
    sellPrice: 0,
    stock: 0,
    unit: 'pcs',
    status: 'Ready'
  });

  const handleEdit = (product) => {
    setFormData(product);
    setEditingId(product.id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Yakin ingin menghapus produk ini?')) {
      await db.products.delete(id);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (editingId) {
      await db.products.update(editingId, { ...formData, hpp: Number(formData.hpp), sellPrice: Number(formData.sellPrice), stock: Number(formData.stock) });
    } else {
      await db.products.add({ ...formData, hpp: Number(formData.hpp), sellPrice: Number(formData.sellPrice), stock: Number(formData.stock) });
    }
    setShowModal(false);
    setEditingId(null);
    setFormData({ name: '', category: 'Risol Goreng', hpp: 0, sellPrice: 0, stock: 0, unit: 'pcs', status: 'Ready' });
  };

  return (
    <div className="page-animate">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ marginBottom: '8px' }}>Produk & Stok</h1>
          <div style={{ color: 'var(--text-muted)' }}>Kelola inventaris dan harga produk Anda</div>
        </div>
        <button className="btn btn-primary" onClick={() => {
          setEditingId(null);
          setFormData({ name: '', category: 'Risol Goreng', hpp: 0, sellPrice: 0, stock: 0, unit: 'pcs', status: 'Ready' });
          setShowModal(true);
        }}>
          <Plus size={20} /> Tambah Produk
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Nama Produk</th>
                <th style={{ textAlign: 'left' }}>Kategori</th>
                <th style={{ textAlign: 'right' }}>HPP</th>
                <th style={{ textAlign: 'right' }}>Harga Jual</th>
                <th style={{ textAlign: 'center' }}>Stok</th>
                <th style={{ textAlign: 'center' }}>Status</th>
                <th style={{ textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {products?.map(p => (
                <tr key={p.id}>
                  <td style={{ fontWeight: '500' }}>{p.name}</td>
                  <td>{p.category}</td>
                  <td style={{ textAlign: 'right', color: 'var(--text-muted)' }}>Rp {p.hpp.toLocaleString('id-ID')}</td>
                  <td style={{ textAlign: 'right', color: 'var(--primary-dark)', fontWeight: 'bold' }}>Rp {p.sellPrice.toLocaleString('id-ID')}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ fontWeight: '600' }}>{p.stock}</span> <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{p.unit}</span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`badge ${p.status === 'Ready' ? 'badge-cash' : ''}`} style={{ 
                      backgroundColor: p.status === 'Ready' ? 'rgba(26, 188, 156, 0.1)' : 'rgba(255, 77, 77, 0.1)',
                      color: p.status === 'Ready' ? 'var(--success)' : 'var(--danger)'
                    }}>
                      {p.status}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button className="btn-icon primary" onClick={() => handleEdit(p)} style={{ marginRight: '8px' }} title="Edit">
                      <Edit size={16} />
                    </button>
                    <button className="btn-icon danger" onClick={() => handleDelete(p.id)} title="Hapus">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {products?.length === 0 && (
                <tr>
                  <td colSpan="7" style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>Belum ada data produk</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{editingId ? 'Edit Produk' : 'Tambah Produk'}</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label">Nama Produk</label>
                <input required type="text" className="form-control" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              
              <div className="form-group">
                <label className="form-label">Kategori</label>
                <select className="form-control" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                  <option value="Risol Goreng">Risol Goreng</option>
                  <option value="Risol Frozen">Risol Frozen</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Harga Modal (HPP)</label>
                  <input required type="number" className="form-control" value={formData.hpp} onChange={e => setFormData({...formData, hpp: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Harga Jual</label>
                  <input required type="number" className="form-control" value={formData.sellPrice} onChange={e => setFormData({...formData, sellPrice: e.target.value})} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Stok</label>
                  <input required type="number" className="form-control" value={formData.stock} onChange={e => setFormData({...formData, stock: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-control" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}>
                    <option value="Ready">Ready</option>
                    <option value="Habis">Habis</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Batal</button>
                <button type="submit" className="btn btn-primary">Simpan</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
