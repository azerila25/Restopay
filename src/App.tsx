/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "motion/react";
import { ShoppingCart, Plus, Minus, CreditCard, ChevronRight, X } from "lucide-react";

interface MenuItem {
  id: string;
  name: string;
  price: number;
  image: string;
  description: string;
}

const MENU_ITEMS: MenuItem[] = [
  {
    id: "nasi-ayam",
    name: "Nasi Ayam",
    price: 25000,
    image: "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?q=80&w=500&auto=format&fit=crop",
    description: "Nasi hangat dengan ayam goreng krispi dan sambal spesial.",
  },
  {
    id: "air-mineral",
    name: "Air Mineral",
    price: 5000,
    image: "https://images.unsplash.com/photo-1564419320461-6870880221ad?q=80&w=500&auto=format&fit=crop",
    description: "Air mineral dingin 600ml.",
  },
];

export default function App() {
  const [cart, setCart] = useState<{ [id: string]: number }>({});
  const [loading, setLoading] = useState(false);
  const [showCart, setShowCart] = useState(false);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([_, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = MENU_ITEMS.find((m) => m.id === id)!;
        return { ...item, qty };
      });
  }, [cart]);

  const totalAmount = useMemo(() => {
    return cartItems.reduce((acc, item) => acc + item.price * item.qty, 0);
  }, [cartItems]);

  const updateQty = (id: string, delta: number) => {
    setCart((prev) => ({
      ...prev,
      [id]: Math.max(0, (prev[id] || 0) + delta),
    }));
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0) return;
    setLoading(true);
    try {
      const response = await axios.post("/api/create-transaction", {
        items: cartItems.map((item) => ({
          id: item.id,
          price: item.price,
          quantity: item.qty,
          name: item.name,
        })),
        totalAmount,
      });

      const { token } = response.data;
      // @ts-ignore
      window.snap.pay(token, {
        onSuccess: function (result: any) {
          console.log("success", result);
          setCart({});
          setShowCart(false);
        },
        onPending: function (result: any) {
          console.log("pending", result);
        },
        onError: function (result: any) {
          console.log("error", result);
        },
        onClose: function () {
          console.log("customer closed the popup without finishing the payment");
        },
      });
    } catch (error) {
      console.error("Checkout failed:", error);
      alert("Gagal memproses pembayaran. Periksa console untuk detail.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen max-w-md mx-auto bg-white shadow-sm relative overflow-hidden font-sans">
      {/* Header */}
      <header className="px-6 pt-12 pb-6 border-b border-neutral-100 flex justify-between items-center bg-white sticky top-0 z-10">
        <div>
          <h1 className="font-display text-3xl text-neutral-900">RestoPay</h1>
          <p className="text-neutral-500 text-sm mt-1 uppercase tracking-wider font-medium">Simple Ordering</p>
        </div>
        <button 
          onClick={() => setShowCart(true)}
          className="relative p-2 rounded-full hover:bg-neutral-50 transition-colors"
          id="cart-button"
        >
          <ShoppingCart className="w-6 h-6 text-neutral-800" />
          {cartItems.length > 0 && (
            <motion.span 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-1 -right-1 bg-neutral-900 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full"
            >
              {cartItems.reduce((acc, i) => acc + i.qty, 0)}
            </motion.span>
          )}
        </button>
      </header>

      {/* Menu List */}
      <main className="p-6 space-y-8">
        <div className="space-y-6">
          {MENU_ITEMS.map((item) => (
            <motion.div 
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4 group"
              id={`item-${item.id}`}
            >
              <div className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-2xl bg-neutral-100 shadow-sm transition-transform duration-500 group-hover:scale-105">
                <img 
                  src={item.image} 
                  alt={item.name} 
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-between flex-1 py-1">
                <div>
                  <h3 className="font-semibold text-neutral-900 text-lg">{item.name}</h3>
                  <p className="text-neutral-500 text-xs line-clamp-2 mt-1">{item.description}</p>
                </div>
                <div className="flex justify-between items-end">
                  <span className="font-display font-bold text-neutral-900">
                    Rp {item.price.toLocaleString("id-ID")}
                  </span>
                  <div className="flex items-center gap-3 bg-neutral-100 p-1 rounded-full px-2">
                    <button 
                      onClick={() => updateQty(item.id, -1)}
                      className="p-1 rounded-full bg-white shadow-sm hover:bg-neutral-50"
                      disabled={(cart[item.id] || 0) === 0}
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-sm font-medium min-w-[1rem] text-center">
                      {cart[item.id] || 0}
                    </span>
                    <button 
                      onClick={() => updateQty(item.id, 1)}
                      className="p-1 rounded-full bg-white shadow-sm hover:bg-neutral-50 text-neutral-900"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </main>

      {/* Bottom Floating Bar */}
      <AnimatePresence>
        {totalAmount > 0 && !showCart && (
          <motion.div 
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 w-full max-w-sm px-6 z-20"
          >
            <button 
              onClick={() => setShowCart(true)}
              className="w-full bg-neutral-900 text-white rounded-2xl p-4 flex justify-between items-center shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
              id="checkout-preview-button"
            >
              <div className="text-left">
                <p className="text-[10px] uppercase font-bold tracking-widest opacity-60">Total Order</p>
                <p className="font-display text-xl font-bold">Rp {totalAmount.toLocaleString("id-ID")}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">Review Cart</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cart Drawer */}
      <AnimatePresence>
        {showCart && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCart(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white rounded-t-[32px] p-8 z-40 shadow-2xl"
              id="cart-drawer"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="font-display text-2xl text-neutral-900">Your Order</h2>
                <button 
                  onClick={() => setShowCart(false)}
                  className="p-2 rounded-full bg-neutral-100 hover:bg-neutral-200 transition-colors"
                >
                  <X className="w-5 h-5 text-neutral-600" />
                </button>
              </div>

              <div className="space-y-6 max-h-[50vh] overflow-y-auto pr-2 scrollbar-hide">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex justify-between items-center">
                    <div className="flex gap-4 items-center">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-neutral-100">
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <h4 className="font-medium text-neutral-900">{item.name}</h4>
                        <p className="text-xs text-neutral-500">
                          {item.qty} x Rp {item.price.toLocaleString("id-ID")}
                        </p>
                      </div>
                    </div>
                    <span className="font-semibold text-neutral-900">
                      Rp {(item.price * item.qty).toLocaleString("id-ID")}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-8 pt-8 border-t border-neutral-100">
                <div className="flex justify-between items-center mb-6">
                  <p className="text-neutral-500 font-medium uppercase tracking-widest text-[10px]">Grand Total</p>
                  <p className="font-display text-3xl font-bold text-neutral-900">Rp {totalAmount.toLocaleString("id-ID")}</p>
                </div>
                <button 
                  onClick={handleCheckout}
                  disabled={loading || cartItems.length === 0}
                  className="w-full bg-neutral-900 text-white rounded-2xl p-5 flex items-center justify-center gap-3 font-semibold shadow-inner disabled:opacity-50 hover:bg-neutral-800 transition-colors"
                  id="pay-button"
                >
                  {loading ? (
                    <motion.div 
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full"
                    />
                  ) : (
                    <>
                      <CreditCard className="w-5 h-5" />
                      <span>Bayar Sekarang</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
