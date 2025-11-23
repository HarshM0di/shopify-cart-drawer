import React, { useState, useEffect } from 'react';
import { ShoppingCart, X, Plus, Minus, Trash2 } from 'lucide-react';

const ShopifyCartDrawer = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [cartItems, setCartItems] = useState([
    {
      id: 1,
      title: "Hydrating Serum",
      price: 4999,
      quantity: 1,
      image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=200&h=200&fit=crop"
    },
    {
      id: 2,
      title: "Vitamin C Moisturizer",
      price: 3499,
      quantity: 2,
      image: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=200&h=200&fit=crop"
    }
  ]);

  const [upsellProducts] = useState([
    {
      id: 101,
      title: "Gentle Cleanser",
      price: 2499,
      image: "https://images.unsplash.com/photo-1556228852-80c3733a4977?w=200&h=200&fit=crop"
    },
    {
      id: 102,
      title: "Night Cream",
      price: 5999,
      image: "https://images.unsplash.com/photo-1612817288484-6f916006741a?w=200&h=200&fit=crop"
    },
    {
      id: 103,
      title: "Eye Serum",
      price: 3999,
      image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=200&h=200&fit=crop"
    }
  ]);

  const [addingProduct, setAddingProduct] = useState(null);

  useEffect(() => {
    const savedState = sessionStorage.getItem('cartDrawerOpen');
    if (savedState === 'true') {
      setIsOpen(true);
    }
  }, []);

  useEffect(() => {
    sessionStorage.setItem('cartDrawerOpen', isOpen);
  }, [isOpen]);

  const calculateSubtotal = () => {
    return cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  };

  const formatPrice = (cents) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  const updateQuantity = (id, newQuantity) => {
    if (newQuantity < 1) return;
    setCartItems(prevItems =>
      prevItems.map(item =>
        item.id === id ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const removeItem = (id) => {
    setCartItems(prevItems => prevItems.filter(item => item.id !== id));
  };

  const addUpsellToCart = (product) => {
    setAddingProduct(product.id);
    
    setTimeout(() => {
      const existingItem = cartItems.find(item => item.id === product.id);
      
      if (existingItem) {
        updateQuantity(product.id, existingItem.quantity + 1);
      } else {
        setCartItems(prevItems => [...prevItems, { ...product, quantity: 1 }]);
      }
      
      setAddingProduct(null);
    }, 500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 p-8">
      {/* Header */}
      <div className="max-w-6xl mx-auto mb-8">
        <div className="flex justify-between items-center bg-white rounded-lg shadow-sm p-6">
          <h1 className="text-2xl font-bold text-gray-800">Dermatouch Store</h1>
          <button
            onClick={() => setIsOpen(true)}
            className="relative bg-purple-600 text-white p-3 rounded-full hover:bg-purple-700 transition-all duration-300 hover:scale-110"
          >
            <ShoppingCart size={24} />
            {cartItems.length > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold animate-pulse">
                {cartItems.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity duration-300"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Cart Drawer */}
      <div
        className={`fixed top-0 right-0 h-full w-full md:w-[500px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="h-full flex flex-col">
          {/* Header */}
          <div className="flex justify-between items-center p-6 border-b border-gray-200 bg-gradient-to-r from-purple-600 to-pink-600 text-white">
            <h2 className="text-2xl font-bold">Your Cart</h2>
            <button
              onClick={() => setIsOpen(false)}
              className="p-2 hover:bg-white/20 rounded-full transition-colors"
            >
              <X size={24} />
            </button>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-6">
            {cartItems.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingCart size={64} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 text-lg">Your cart is empty</p>
              </div>
            ) : (
              <div className="space-y-4">
                {cartItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 bg-gray-50 p-4 rounded-lg transition-all duration-300 hover:shadow-md"
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-20 h-20 object-cover rounded-lg"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800 mb-1">{item.title}</h3>
                      <p className="text-purple-600 font-bold mb-2">
                        {formatPrice(item.price)}
                      </p>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 bg-white rounded-lg border border-gray-200">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="p-2 hover:bg-gray-100 rounded-l-lg transition-colors"
                          >
                            <Minus size={16} />
                          </button>
                          <span className="w-12 text-center font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="p-2 hover:bg-gray-100 rounded-r-lg transition-colors"
                          >
                            <Plus size={16} />
                          </button>
                        </div>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-gray-800">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Upsell Section */}
            {cartItems.length > 0 && (
              <div className="mt-8">
                <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <span className="text-2xl">✨</span>
                  You May Also Like
                </h3>
                <div className="grid grid-cols-1 gap-4">
                  {upsellProducts.map((product) => (
                    <div
                      key={product.id}
                      className="flex gap-4 bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-lg border border-purple-200 transition-all duration-300 hover:shadow-lg"
                    >
                      <img
                        src={product.image}
                        alt={product.title}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-800 text-sm mb-1">
                          {product.title}
                        </h4>
                        <p className="text-purple-600 font-bold text-sm">
                          {formatPrice(product.price)}
                        </p>
                      </div>
                      <button
                        onClick={() => addUpsellToCart(product)}
                        disabled={addingProduct === product.id}
                        className={`self-center px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-300 ${
                          addingProduct === product.id
                            ? 'bg-green-500 text-white'
                            : 'bg-purple-600 text-white hover:bg-purple-700 hover:scale-105'
                        }`}
                      >
                        {addingProduct === product.id ? '✓ Added' : 'Add'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          {cartItems.length > 0 && (
            <div className="border-t border-gray-200 p-6 bg-gray-50">
              <div className="flex justify-between items-center mb-4">
                <span className="text-lg font-semibold text-gray-700">Subtotal:</span>
                <span className="text-2xl font-bold text-purple-600">
                  {formatPrice(calculateSubtotal())}
                </span>
              </div>
              <button className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-4 rounded-lg font-bold text-lg hover:from-purple-700 hover:to-pink-700 transition-all duration-300 hover:scale-105 shadow-lg">
                Proceed to Checkout
              </button>
              <p className="text-center text-sm text-gray-500 mt-3">
                Free shipping on orders over $50
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Demo Instructions */}
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">
            Interactive Cart Drawer Demo
          </h2>
          <div className="space-y-2 text-gray-600">
            <p>✓ Click the cart icon to open the drawer</p>
            <p>✓ Update quantities with +/- buttons (instant AJAX-style updates)</p>
            <p>✓ Remove items with the trash icon</p>
            <p>✓ Add upsell products - they animate when added</p>
            <p>✓ Drawer state persists in session storage</p>
            <p>✓ Fully responsive design with smooth animations</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShopifyCartDrawer;