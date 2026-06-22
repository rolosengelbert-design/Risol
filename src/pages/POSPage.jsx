import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { Search, Plus, Minus, Trash2, Printer, Package, ShoppingCart, QrCode, Wallet } from 'lucide-react';

export default function POSPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState([]);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [discountNominal, setDiscountNominal] = useState(0);
  const [showCheckout, setShowCheckout] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('Tunai');
  const [amountPaid, setAmountPaid] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Fetch products from indexeddb
  const products = useLiveQuery(
    () => db.products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase())).toArray(),
    [searchTerm]
  );

  const settings = useLiveQuery(() => db.settings.get(1));

  const addToCart = (product, variant) => {
    const cartId = `${product.id}-${variant}`;
    setCart((prevCart) => {
      const existing = prevCart.find((item) => item.cartId === cartId);
      
      const currentStockUsed = prevCart
        .filter(item => item.id === product.id)
        .reduce((sum, item) => sum + item.qty, 0);

      if (currentStockUsed >= product.stock) {
        alert('Stok tidak cukup!');
        return prevCart;
      }

      if (existing) {
        return prevCart.map((item) =>
          item.cartId === cartId ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prevCart, { ...product, cartId, name: `${product.name} (${variant})`, originalName: product.name, qty: 1 }];
    });
    setSelectedProduct(null);
  };

  const updateQty = (cartId, delta) => {
    setCart((prevCart) => {
      return prevCart.map((item) => {
        if (item.cartId === cartId) {
          const newQty = item.qty + delta;
          if (newQty <= 0) return item; 
          
          if (delta > 0) {
            const currentStockUsed = prevCart
              .filter(i => i.id === item.id)
              .reduce((sum, i) => sum + i.qty, 0);
              
            if (currentStockUsed >= item.stock) {
               alert('Stok tidak cukup!');
               return item;
            }
          }
          return { ...item, qty: newQty };
        }
        return item;
      });
    });
  };

  const removeItem = (cartId) => {
    setCart(cart.filter(item => item.cartId !== cartId));
  };

  // Calculations
  const subtotal = cart.reduce((sum, item) => sum + (item.sellPrice * item.qty), 0);
  const totalHpp = cart.reduce((sum, item) => sum + (item.hpp * item.qty), 0);
  
  const calculatedDiscount = discountNominal > 0 ? Number(discountNominal) : (subtotal * discountPercent / 100);
  const total = subtotal - calculatedDiscount;
  const change = amountPaid > 0 ? amountPaid - total : 0;
  const profit = total - totalHpp;

  const handleCheckout = async () => {
    if (amountPaid < total && paymentMethod === 'Tunai') {
      alert('Uang diterima kurang dari total pembayaran!');
      return;
    }

    const receiptNo = `INV-${Date.now()}`;
    const transaction = {
      receiptNo,
      date: new Date().toISOString(),
      subtotal,
      discount: calculatedDiscount,
      total,
      paymentMethod,
      amountPaid: paymentMethod === 'Tunai' ? Number(amountPaid) : total,
      change,
      profit
    };

    // Open window synchronously to avoid browser popup blocker
    const printWindow = window.open('', '_blank', 'width=300,height=600');

    // Save transaction
    const txId = await db.transactions.add(transaction);

    // Save items & update stock
    for (const item of cart) {
      await db.transactionItems.add({
        transactionId: txId,
        productId: item.id,
        name: item.name,
        qty: item.qty,
        price: item.sellPrice,
        hpp: item.hpp,
        subtotal: item.sellPrice * item.qty
      });

      // Reduce stock
      await db.products.update(item.id, {
        stock: item.stock - item.qty
      });
    }

    // Print Receipt
    if (printWindow) {
      printReceipt(transaction, cart, printWindow);
    } else {
      alert("Gagal mencetak struk. Mohon izinkan popup di browser Anda (Popup Blocker aktif).");
    }

    // Reset
    setCart([]);
    setShowCheckout(false);
    setAmountPaid(0);
    setDiscountNominal(0);
    setDiscountPercent(0);
  };

  const printReceipt = (tx, cartItems, printWindow) => {
    let itemsHtml = '';
    cartItems.forEach(item => {
      itemsHtml += `
        <div style="display:flex; justify-content:space-between; margin-bottom: 4px;">
          <span>${item.name} x${item.qty}</span>
          <span>Rp${(item.sellPrice * item.qty).toLocaleString('id-ID')}</span>
        </div>
      `;
    });

    const receiptHtml = `
      <html>
      <head>
        <title>Struk ${tx.receiptNo}</title>
        <style>
          body { font-family: monospace; font-size: 12px; width: 57mm; margin: 0 auto; padding: 10px; color: black; }
          .center { text-align: center; }
          .bold { font-weight: bold; }
          .line { border-top: 1px dashed #000; margin: 10px 0; }
          .row { display: flex; justify-content: space-between; margin-bottom: 4px; }
        </style>
      </head>
      <body>
        <div class="center">
          <h2 style="margin-bottom: 4px;">${settings?.storeName || 'Rissoul'}</h2>
          <div>${settings?.address || ''}</div>
          <div>${settings?.whatsapp || ''}</div>
        </div>
        <div class="line"></div>
        <div>No: ${tx.receiptNo}</div>
        <div>Tgl: ${new Date(tx.date).toLocaleString('id-ID')}</div>
        <div class="line"></div>
        ${itemsHtml}
        <div class="line"></div>
        <div class="row"><span>Subtotal:</span><span>Rp${tx.subtotal.toLocaleString('id-ID')}</span></div>
        <div class="row"><span>Diskon:</span><span>Rp${tx.discount.toLocaleString('id-ID')}</span></div>
        <div class="row bold" style="font-size:14px;"><span>Total:</span><span>Rp${tx.total.toLocaleString('id-ID')}</span></div>
        <div class="line"></div>
        <div class="row"><span>Bayar (${tx.paymentMethod}):</span><span>Rp${tx.amountPaid.toLocaleString('id-ID')}</span></div>
        <div class="row"><span>Kembali:</span><span>Rp${tx.change.toLocaleString('id-ID')}</span></div>
        <div class="line"></div>
        <div class="center" style="margin-top:20px;">
          ${settings?.receiptNote || 'Terima kasih'}
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
              window.close();
            }, 500);
          }
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(receiptHtml);
    printWindow.document.close();
  };

  return (
    <div className="pos-container page-animate">
      {/* Products Area */}
      <div className="products-area">
        <div className="search-bar">
          <Search size={20} color="var(--text-muted)" style={{ marginRight: '12px' }} />
          <input 
            type="text" 
            className="search-input" 
            placeholder="Cari varian risol..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="product-grid">
          {products?.map(p => (
            <div className="product-card" key={p.id} onClick={() => setSelectedProduct(p)} style={{ position: 'relative', overflow: 'hidden' }}>
              <div className="product-img-placeholder" style={{ width: '100%', height: '140px', marginBottom: '20px', borderRadius: '12px' }}>
                <Package size={48} style={{ opacity: 0.8 }} />
              </div>
              <div className="product-name" style={{ fontSize: '18px', marginBottom: '8px' }}>{p.name}</div>
              <div style={{ position: 'absolute', top: '16px', right: '16px', fontSize: '11px', padding: '4px 10px', backgroundColor: p.category.toLowerCase().includes('beku') || p.category.toLowerCase().includes('frozen') ? 'rgba(3, 105, 161, 0.1)' : 'rgba(194, 65, 12, 0.1)', color: p.category.toLowerCase().includes('beku') || p.category.toLowerCase().includes('frozen') ? '#0369a1' : '#c2410c', borderRadius: '20px', fontWeight: 'bold', backdropFilter: 'blur(4px)' }}>
                {p.category}
              </div>
              <div className="product-price" style={{ color: 'var(--text-main)' }}>Rp {p.sellPrice.toLocaleString('id-ID')}</div>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '12px', padding: '4px 12px', backgroundColor: 'var(--bg-color)', borderRadius: '12px' }}>
                Stok: <span style={{ fontWeight: 600, color: p.stock <= 10 ? 'var(--danger)' : 'inherit' }}>{p.stock}</span> {p.unit}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Cart Area */}
      <div className="cart-area" style={{ border: 'none' }}>
        <div className="cart-header" style={{ backgroundColor: 'var(--surface)' }}>
          <div className="cart-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <ShoppingCart size={24} className="text-primary" /> Pesanan Saat Ini
          </div>
        </div>
        
        <div className="cart-body">
          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '40px' }}>
              <ShoppingCart size={48} style={{ opacity: 0.2, marginBottom: '16px' }} />
              <div>Belum ada produk di keranjang</div>
            </div>
          ) : (
            cart.map(item => (
              <div className="cart-item" key={item.cartId}>
                <div className="cart-item-info">
                  <div className="cart-item-name">{item.name}</div>
                  <div className="cart-item-price" style={{ color: 'var(--primary-dark)', fontWeight: 600 }}>Rp {item.sellPrice.toLocaleString('id-ID')}</div>
                </div>
                <div className="cart-item-actions">
                  <div style={{ display: 'flex', alignItems: 'center', backgroundColor: 'var(--bg-color)', borderRadius: '20px', padding: '2px' }}>
                    <button className="qty-btn" onClick={() => updateQty(item.cartId, -1)} disabled={item.qty <= 1}>
                      <Minus size={14} />
                    </button>
                    <span style={{ width: '28px', textAlign: 'center', fontWeight: 'bold', fontSize: '14px' }}>{item.qty}</span>
                    <button className="qty-btn" onClick={() => updateQty(item.cartId, 1)}>
                      <Plus size={14} />
                    </button>
                  </div>
                  <button className="btn-icon danger" style={{ marginLeft: '12px' }} onClick={() => removeItem(item.cartId)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="cart-footer">
          <div className="summary-row" style={{ color: 'var(--text-muted)' }}>
            <span>Subtotal</span>
            <span style={{ color: 'var(--text-main)', fontWeight: 500 }}>Rp {subtotal.toLocaleString('id-ID')}</span>
          </div>
          <div className="summary-row" style={{ alignItems: 'center' }}>
            <span style={{ color: 'var(--text-muted)' }}>Diskon</span>
            <input 
              type="number" 
              className="form-control"
              style={{ width: '120px', textAlign: 'right', padding: '8px 12px', height: 'auto' }} 
              value={discountNominal || ''}
              onChange={(e) => {
                setDiscountNominal(e.target.value);
                setDiscountPercent(0);
              }}
              placeholder="Nominal Rp"
            />
          </div>
          <div className="summary-total" style={{ borderTopStyle: 'dashed' }}>
            <span>Total Tagihan</span>
            <span>Rp {total.toLocaleString('id-ID')}</span>
          </div>
          <button 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '24px', padding: '16px', fontSize: '18px', borderRadius: '12px' }}
            disabled={cart.length === 0}
            onClick={() => setShowCheckout(true)}
          >
            Bayar Sekarang
          </button>
        </div>
      </div>

      {/* Checkout Modal */}
      {showCheckout && (
        <div className="modal-overlay">
          <div className="modal-content page-animate">
            <div className="modal-header">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><Wallet size={24} className="text-primary"/> Pembayaran</h2>
              <button className="close-btn" onClick={() => setShowCheckout(false)}>&times;</button>
            </div>
            
            <div style={{ marginBottom: '32px', padding: '24px', backgroundColor: 'var(--bg-color)', borderRadius: '16px', textAlign: 'center' }}>
              <div style={{ color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 500 }}>Total Tagihan</div>
              <div style={{ fontSize: '36px', fontWeight: 'bold', color: 'var(--primary-dark)' }}>
                Rp {total.toLocaleString('id-ID')}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Metode Pembayaran</label>
              <select 
                className="form-control" 
                value={paymentMethod}
                onChange={(e) => {
                  setPaymentMethod(e.target.value);
                  if (e.target.value !== 'Tunai') setAmountPaid(total);
                }}
              >
                <option value="Tunai">Tunai</option>
                <option value="QRIS">QRIS</option>
              </select>
            </div>

            {paymentMethod === 'Tunai' && (
              <div className="form-group">
                <label className="form-label">Uang Diterima (Rp)</label>
                <input 
                  type="number" 
                  className="form-control" 
                  value={amountPaid || ''}
                  onChange={(e) => setAmountPaid(Number(e.target.value))}
                />
              </div>
            )}

            {paymentMethod === 'QRIS' && (
              <div style={{ textAlign: 'center', marginBottom: '24px', padding: '16px', border: '1px solid var(--border)', borderRadius: '8px' }}>
                <p style={{ marginBottom: '12px', fontWeight: 'bold' }}>Silakan Scan QRIS</p>
                <QrCode size={160} style={{ margin: '0 auto' }} color="var(--primary)" />
                <p style={{ marginTop: '12px', fontSize: '14px', color: 'var(--text-muted)' }}>Atas Nama: {settings?.storeName || 'Rissoul'}</p>
              </div>
            )}

            {paymentMethod === 'Tunai' && amountPaid >= total && (
              <div style={{ padding: '16px', backgroundColor: 'var(--success)', color: 'white', borderRadius: '8px', marginBottom: '24px', textAlign: 'center', fontWeight: 'bold', fontSize: '20px' }}>
                Kembalian: Rp {change.toLocaleString('id-ID')}
              </div>
            )}

            <button 
              className="btn btn-primary" 
              style={{ width: '100%', padding: '16px', fontSize: '18px' }}
              onClick={handleCheckout}
            >
              <Printer size={20} /> Cetak Struk & Selesai
            </button>
          </div>
        </div>
      )}

      {/* Variant Selection Modal */}
      {selectedProduct && (
        <div className="modal-overlay">
          <div className="modal-content page-animate" style={{ maxWidth: '420px', textAlign: 'center' }}>
            <div className="product-img-placeholder" style={{ margin: '0 auto 24px', width: '80px', height: '80px', borderRadius: '50%' }}>
              <Package size={32} />
            </div>
            <h2 style={{ marginBottom: '8px' }}>{selectedProduct.name}</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>Pilih varian penyajian untuk produk ini.</p>
            
            <div style={{ display: 'flex', gap: '16px' }}>
              <button 
                className="btn" 
                style={{ flex: 1, padding: '16px', fontSize: '16px', backgroundColor: '#fff3ed', color: '#c2410c', border: '1px solid #ffd8c4' }}
                onClick={() => addToCart(selectedProduct, 'Goreng')}
              >
                Goreng
              </button>
              <button 
                className="btn" 
                style={{ flex: 1, padding: '16px', fontSize: '16px', backgroundColor: '#f0f9ff', color: '#0369a1', border: '1px solid #bae6fd' }}
                onClick={() => addToCart(selectedProduct, 'Beku')}
              >
                Beku (Frozen)
              </button>
            </div>
            
            <button className="btn" style={{ width: '100%', marginTop: '24px', backgroundColor: 'transparent', color: 'var(--text-muted)' }} onClick={() => setSelectedProduct(null)}>
              Batal
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
