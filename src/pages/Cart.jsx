import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiTrash2, FiPlus, FiMinus, FiShoppingBag, FiArrowRight, FiArrowLeft } from 'react-icons/fi';
import { useCart } from '../context/CartContext';
import { resolveMediaUrl } from '../utils/productImages';

const Cart = () => {
  const { items, removeItem, updateQty, clearCart, totalItems, subtotal, shippingCost, totalAmount } = useCart();
  const [stockError, setStockError] = useState('');

  const handleQtyChange = (variantId, nextQty) => {
    setStockError('');
    const res = updateQty(variantId, nextQty);
    if (res && !res.ok) setStockError(res.error);
  };

  if (items.length === 0) {
    return (
      <main style={{ paddingTop: '80px', minHeight: '85vh', backgroundColor: '#FAF9F6' }}>
        <section style={{ padding: '7rem 0', textAlign: 'center' }}>
          <div className="container">
            <FiShoppingBag size={56} style={{ color: 'rgba(82,12,11,0.25)', marginBottom: '1.25rem' }} />
            <h1 className="font-sans fw-bold mb-2" style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)' }}>
              Your Shopping Cart is Empty
            </h1>
            <p className="text-muted mb-4" style={{ maxWidth: '440px', margin: '0 auto 2rem' }}>
              Explore our ready-to-ship factory warehouse inventory or submit a custom manufacturing request.
            </p>
            <div className="d-flex justify-content-center gap-3 flex-wrap">
              <Link to="/shop" className="btn text-white font-sans fw-bold text-uppercase px-4 py-3" style={{ backgroundColor: 'var(--color-primary)', fontSize: '0.82rem', letterSpacing: '0.08em' }}>
                Browse Warehouse Stock <FiArrowRight className="ms-1" />
              </Link>
              <Link to="/custom-manufacturing" className="btn btn-outline-dark font-sans fw-bold text-uppercase px-4 py-3" style={{ fontSize: '0.82rem', letterSpacing: '0.08em' }}>
                Custom Manufacturing
              </Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main style={{ paddingTop: '80px', minHeight: '100vh', backgroundColor: '#FAF9F6' }}>
      <section style={{ backgroundColor: '#1A0303', padding: '3.5rem 0 2.5rem' }}>
        <div className="container">
          <span style={{ color: 'var(--color-accent1)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Direct Factory Checkout
          </span>
          <h1 className="font-sans fw-bold text-white mb-0 mt-1" style={{ fontSize: 'clamp(2rem, 4vw, 3.2rem)' }}>
            YOUR SHOPPING <span className="editorial-italic" style={{ color: 'var(--color-accent1)' }}>Cart</span>
          </h1>
        </div>
      </section>

      <section style={{ padding: '3.5rem 0 5rem' }}>
        <div className="container">
          {stockError && <div className="alert alert-warning mb-4">{stockError}</div>}

          <div className="row gy-4 align-items-start">
            <div className="col-lg-8">
              <div className="bg-white p-4 rounded shadow-sm border">
                <div className="d-flex align-items-center justify-content-between pb-3 mb-3 border-bottom">
                  <h5 className="font-sans fw-bold mb-0 text-uppercase" style={{ fontSize: '0.9rem', letterSpacing: '0.06em' }}>
                    {totalItems} Unit{totalItems !== 1 ? 's' : ''} Selected
                  </h5>
                  <button onClick={clearCart} className="btn btn-sm btn-link text-danger text-decoration-none p-0 d-inline-flex align-items-center gap-1">
                    <FiTrash2 size={14} /> Clear Cart
                  </button>
                </div>

                {items.map((item) => (
                  <div key={item.variantId} className="d-flex gap-3 py-3 border-bottom align-items-start">
                    <Link to={`/product/${item.productId}`} style={{ flexShrink: 0 }}>
                      <img
                        src={resolveMediaUrl(item.imageUrl)}
                        alt={item.name}
                        style={{ width: '92px', height: '110px', objectFit: 'cover', borderRadius: '4px' }}
                      />
                    </Link>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="d-flex justify-content-between align-items-start gap-2">
                        <div>
                          <span className="text-uppercase fw-bold" style={{ fontSize: '0.68rem', color: 'var(--color-primary)', letterSpacing: '0.08em' }}>
                            {item.category}
                          </span>
                          <Link to={`/product/${item.productId}`} className="text-decoration-none">
                            <h6 className="font-sans fw-bold text-dark mb-1">{item.name}</h6>
                          </Link>
                          <div className="text-muted small mb-2">
                            Size: <strong>{item.size}</strong> &bull; Color: <strong>{item.color}</strong> &bull; <code className="small">{item.sku}</code>
                          </div>
                        </div>
                        <div className="text-end">
                          <div className="font-sans fw-bold text-dark">${(item.unitPrice * item.qty).toFixed(2)}</div>
                          <div className="text-muted" style={{ fontSize: '0.78rem' }}>${item.unitPrice.toFixed(2)} each</div>
                        </div>
                      </div>

                      <div className="d-flex align-items-center justify-content-between mt-2">
                        <div className="d-flex align-items-center gap-2">
                          <div style={{ display: 'flex', alignItems: 'center', border: '1px solid rgba(0,0,0,0.15)', borderRadius: '4px' }}>
                            <button
                              type="button"
                              onClick={() => handleQtyChange(item.variantId, item.qty - 1)}
                              style={{ width: '32px', height: '32px', border: 'none', background: 'none', cursor: 'pointer' }}
                              aria-label="Decrease quantity"
                            >
                              <FiMinus size={13} />
                            </button>
                            <span style={{ width: '38px', textAlign: 'center', fontWeight: 700, fontSize: '0.9rem' }}>
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              disabled={item.qty >= item.maxAvailable}
                              onClick={() => handleQtyChange(item.variantId, item.qty + 1)}
                              style={{ width: '32px', height: '32px', border: 'none', background: 'none', cursor: item.qty >= item.maxAvailable ? 'not-allowed' : 'pointer', opacity: item.qty >= item.maxAvailable ? 0.4 : 1 }}
                              aria-label="Increase quantity"
                            >
                              <FiPlus size={13} />
                            </button>
                          </div>
                          <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                            Max available: {item.maxAvailable}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.variantId)}
                          className="btn btn-sm btn-link text-muted p-1"
                          aria-label={`Remove ${item.name}`}
                        >
                          <FiTrash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                <div className="mt-3">
                  <Link to="/shop" className="text-dark text-decoration-none font-sans fw-semibold small d-inline-flex align-items-center gap-1">
                    <FiArrowLeft size={14} /> Continue Shopping
                  </Link>
                </div>
              </div>
            </div>

            <div className="col-lg-4">
              <div style={{ backgroundColor: '#1A0303', color: '#fff', padding: '2rem', borderRadius: '8px', position: 'sticky', top: '96px' }}>
                <h5 className="font-sans fw-bold text-uppercase mb-3" style={{ fontSize: '0.9rem', letterSpacing: '0.08em' }}>
                  Order Summary
                </h5>
                <div className="border-top border-secondary pt-3 mb-3">
                  <div className="d-flex justify-content-between mb-2 small">
                    <span className="text-white-50">Subtotal ({totalItems} items)</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="d-flex justify-content-between mb-2 small">
                    <span className="text-white-50">Factory Shipping</span>
                    <span>{shippingCost === 0 ? 'FREE' : `$${shippingCost.toFixed(2)}`}</span>
                  </div>
                  {shippingCost > 0 && (
                    <div className="text-white-50" style={{ fontSize: '0.75rem' }}>
                      Free shipping on orders $250+
                    </div>
                  )}
                </div>

                <div className="border-top border-secondary pt-3 mb-4 d-flex justify-content-between align-items-center">
                  <span className="font-sans fw-bold text-uppercase small">Total</span>
                  <span className="font-sans fw-bold fs-4" style={{ color: 'var(--color-accent1)' }}>
                    ${totalAmount.toFixed(2)}
                  </span>
                </div>

                <Link
                  to="/checkout"
                  className="btn w-100 text-white font-sans fw-bold text-uppercase py-3 d-flex align-items-center justify-content-center gap-2"
                  style={{ backgroundColor: 'var(--color-primary)', fontSize: '0.82rem', letterSpacing: '0.08em' }}
                >
                  Proceed to Checkout <FiArrowRight size={15} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Cart;
