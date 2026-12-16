import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext(null);
const CART_KEY = 'z7_cart_v2';

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, [items]);

  /**
   * Add a specific sellable product variant to cart, enforcing availableStock.
   */
  const addItem = (product, variant, qty = 1) => {
    if (!variant) return { ok: false, error: 'Please select a size and color variant.' };
    const maxAvailable = variant.inventory?.availableStock ?? 0;
    if (maxAvailable <= 0) {
      return { ok: false, error: 'This variant is currently out of stock.' };
    }

    let result = { ok: true };
    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === variant.id);
      const nextQty = (existing ? existing.qty : 0) + qty;
      if (nextQty > maxAvailable) {
        result = {
          ok: false,
          error: `Only ${maxAvailable} unit(s) available in warehouse stock.`,
        };
        return prev;
      }

      if (existing) {
        return prev.map((i) =>
          i.variantId === variant.id
            ? { ...i, qty: nextQty, maxAvailable, unitPrice: Number(variant.sellingPrice) }
            : i
        );
      }

      return [
        ...prev,
        {
          variantId: variant.id,
          productId: product.id,
          sku: variant.sku,
          name: product.name,
          category: product.categoryName || product.category?.name || '',
          size: variant.size,
          color: variant.color,
          unitPrice: Number(variant.sellingPrice),
          imageUrl: product.imageUrl || product.images?.[0]?.url || '',
          maxAvailable,
          qty,
        },
      ];
    });
    return result;
  };

  const removeItem = (variantId) =>
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));

  const updateQty = (variantId, qty) => {
    if (qty < 1) {
      removeItem(variantId);
      return { ok: true };
    }
    let result = { ok: true };
    setItems((prev) =>
      prev.map((i) => {
        if (i.variantId !== variantId) return i;
        if (qty > i.maxAvailable) {
          result = {
            ok: false,
            error: `Maximum available stock is ${i.maxAvailable}.`,
          };
          return i;
        }
        return { ...i, qty };
      })
    );
    return result;
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
  const shippingCost = items.length === 0 ? 0 : subtotal >= 250 ? 0 : 15;
  const totalAmount = subtotal + shippingCost;

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQty,
        clearCart,
        totalItems,
        subtotal,
        shippingCost,
        totalAmount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
