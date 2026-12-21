import { createContext, useContext, useEffect, useMemo, useState } from 'react';
const CartContext = createContext(null);
const read = () => { try { return JSON.parse(localStorage.getItem('pc-shop-cart') || '[]'); } catch { return []; } };
export function CartProvider({ children }) {
  const [items, setItems] = useState(read);
  useEffect(() => localStorage.setItem('pc-shop-cart', JSON.stringify(items)), [items]);
  const add = (product, quantity=1) => setItems(current => { const found = current.find(x => x._id === product._id); return found ? current.map(x => x._id === product._id ? { ...x, quantity: Math.min(20, x.quantity + quantity) } : x) : [...current, { ...product, quantity }]; });
  const update = (id, quantity) => setItems(current => current.map(x => x._id === id ? { ...x, quantity: Math.max(1, Math.min(20, Number(quantity)||1)) } : x));
  const remove = id => setItems(current => current.filter(x => x._id !== id));
  const clear = () => setItems([]);
  const total = useMemo(() => items.reduce((sum,x) => sum + Number(x.price)*x.quantity,0), [items]);
  const count = items.reduce((sum,x) => sum + x.quantity,0);
  return <CartContext.Provider value={{ items, add, update, remove, clear, total, count }}>{children}</CartContext.Provider>;
}
export const useCart = () => useContext(CartContext);
