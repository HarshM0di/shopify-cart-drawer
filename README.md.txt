<!-- cart-drawer.liquid - Add to snippets folder -->
<div id="cart-drawer" class="cart-drawer" data-cart-drawer>
  <div class="cart-drawer__overlay" data-cart-overlay></div>
  
  <div class="cart-drawer__container">
    <!-- Header -->
    <div class="cart-drawer__header">
      <h2 class="cart-drawer__title">Your Cart (<span data-cart-count>0</span>)</h2>
      <button class="cart-drawer__close" data-cart-close aria-label="Close cart">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M18 6L6 18M6 6l12 12" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </button>
    </div>

    <!-- Cart Items -->
    <div class="cart-drawer__items" data-cart-items>
      <div class="cart-drawer__empty" data-cart-empty>
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
        </svg>
        <p>Your cart is empty</p>
      </div>
      <!-- Items will be dynamically inserted here -->
    </div>

    <!-- Upsell Section -->
    <div class="cart-drawer__upsell" data-cart-upsell style="display: none;">
      <h3 class="cart-drawer__upsell-title">✨ You May Also Like</h3>
      <div class="cart-drawer__upsell-grid" data-upsell-products>
        <!-- Upsell products from collection -->
        {% assign upsell_collection = collections['recommended'] %}
        {% for product in upsell_collection.products limit: 3 %}
          <div class="cart-upsell-item" data-product-id="{{ product.id }}">
            <img src="{{ product.featured_image | img_url: '100x100', crop: 'center' }}" 
                 alt="{{ product.title }}" 
                 class="cart-upsell-item__image">
            <div class="cart-upsell-item__content">
              <h4 class="cart-upsell-item__title">{{ product.title }}</h4>
              <p class="cart-upsell-item__price">{{ product.price | money }}</p>
            </div>
            <button class="cart-upsell-item__add" 
                    data-upsell-add="{{ product.variants.first.id }}"
                    data-product-title="{{ product.title }}">
              Add
            </button>
          </div>
        {% endfor %}
      </div>
    </div>

    <!-- Footer -->
    <div class="cart-drawer__footer" data-cart-footer style="display: none;">
      <div class="cart-drawer__subtotal">
        <span>Subtotal:</span>
        <span class="cart-drawer__subtotal-amount" data-cart-subtotal>$0.00</span>
      </div>
      <button class="cart-drawer__checkout" data-cart-checkout>
        Proceed to Checkout
      </button>
      <p class="cart-drawer__shipping-note">Free shipping on orders over $50</p>
    </div>
  </div>
</div>

<style>
/* cart-drawer.css - Add to assets folder */
.cart-drawer__overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.3s ease, visibility 0.3s ease;
  z-index: 999;
}

.cart-drawer__container {
  position: fixed;
  top: 0;
  right: 0;
  height: 100%;
  width: 100%;
  max-width: 500px;
  background: #fff;
  transform: translateX(100%);
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  box-shadow: -2px 0 20px rgba(0, 0, 0, 0.1);
}

.cart-drawer--open .cart-drawer__overlay {
  opacity: 1;
  visibility: visible;
}

.cart-drawer--open .cart-drawer__container {
  transform: translateX(0);
}

.cart-drawer__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  flex-shrink: 0;
}

.cart-drawer__title {
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0;
}

.cart-drawer__close {
  background: transparent;
  border: none;
  color: white;
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 50%;
  transition: background 0.2s;
}

.cart-drawer__close:hover {
  background: rgba(255, 255, 255, 0.2);
}

.cart-drawer__items {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
}

.cart-drawer__empty {
  text-align: center;
  padding: 3rem 1rem;
  color: #6b7280;
}

.cart-drawer__empty svg {
  margin: 0 auto 1rem;
  stroke: #d1d5db;
}

.cart-item {
  display: flex;
  gap: 1rem;
  padding: 1rem;
  background: #f9fafb;
  border-radius: 0.5rem;
  margin-bottom: 1rem;
  transition: all 0.3s ease;
  animation: slideIn 0.3s ease;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.cart-item:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.cart-item__image {
  width: 80px;
  height: 80px;
  object-fit: cover;
  border-radius: 0.5rem;
  flex-shrink: 0;
}

.cart-item__content {
  flex: 1;
}

.cart-item__title {
  font-weight: 600;
  color: #1f2937;
  margin: 0 0 0.5rem;
  font-size: 0.95rem;
}

.cart-item__price {
  color: #667eea;
  font-weight: 700;
  margin-bottom: 0.5rem;
}

.cart-item__quantity {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.quantity-controls {
  display: flex;
  align-items: center;
  gap: 0;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  overflow: hidden;
}

.quantity-btn {
  background: transparent;
  border: none;
  padding: 0.5rem 0.75rem;
  cursor: pointer;
  transition: background 0.2s;
  color: #6b7280;
}

.quantity-btn:hover {
  background: #f3f4f6;
}

.quantity-input {
  width: 3rem;
  text-align: center;
  border: none;
  font-weight: 600;
  padding: 0.5rem;
}

.cart-item__remove {
  background: transparent;
  border: none;
  color: #ef4444;
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 0.5rem;
  transition: background 0.2s;
}

.cart-item__remove:hover {
  background: #fee2e2;
}

.cart-item__total {
  text-align: right;
  font-weight: 700;
  color: #1f2937;
}

.cart-drawer__upsell {
  padding: 1.5rem;
  background: #faf5ff;
  border-top: 2px solid #e9d5ff;
}

.cart-drawer__upsell-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: #1f2937;
  margin: 0 0 1rem;
}

.cart-drawer__upsell-grid {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.cart-upsell-item {
  display: flex;
  gap: 1rem;
  align-items: center;
  padding: 1rem;
  background: white;
  border: 1px solid #e9d5ff;
  border-radius: 0.5rem;
  transition: all 0.3s ease;
}

.cart-upsell-item:hover {
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.15);
  transform: translateY(-2px);
}

.cart-upsell-item__image {
  width: 60px;
  height: 60px;
  object-fit: cover;
  border-radius: 0.5rem;
  flex-shrink: 0;
}

.cart-upsell-item__content {
  flex: 1;
}

.cart-upsell-item__title {
  font-size: 0.9rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0 0 0.25rem;
}

.cart-upsell-item__price {
  color: #667eea;
  font-weight: 700;
  font-size: 0.9rem;
  margin: 0;
}

.cart-upsell-item__add {
  background: #667eea;
  color: white;
  border: none;
  padding: 0.5rem 1.25rem;
  border-radius: 0.5rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  flex-shrink: 0;
}

.cart-upsell-item__add:hover {
  background: #5568d3;
  transform: scale(1.05);
}

.cart-upsell-item__add.added {
  background: #10b981;
}

.cart-drawer__footer {
  padding: 1.5rem;
  background: #f9fafb;
  border-top: 1px solid #e5e7eb;
  flex-shrink: 0;
}

.cart-drawer__subtotal {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  font-size: 1.1rem;
}

.cart-drawer__subtotal-amount {
  font-size: 1.5rem;
  font-weight: 700;
  color: #667eea;
}

.cart-drawer__checkout {
  width: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  padding: 1rem;
  border-radius: 0.5rem;
  font-size: 1.1rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.cart-drawer__checkout:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.4);
}

.cart-drawer__shipping-note {
  text-align: center;
  font-size: 0.85rem;
  color: #6b7280;
  margin: 0.75rem 0 0;
}

@media (max-width: 640px) {
  .cart-drawer__container {
    max-width: 100%;
  }
}
</style>

<script>
// cart-drawer.js - Add to assets folder
class CartDrawer {
  constructor() {
    this.drawer = document.querySelector('[data-cart-drawer]');
    this.overlay = document.querySelector('[data-cart-overlay]');
    this.closeBtn = document.querySelector('[data-cart-close]');
    this.itemsContainer = document.querySelector('[data-cart-items]');
    this.emptyState = document.querySelector('[data-cart-empty]');
    this.upsellSection = document.querySelector('[data-cart-upsell]');
    this.footer = document.querySelector('[data-cart-footer]');
    this.countElement = document.querySelector('[data-cart-count]');
    this.subtotalElement = document.querySelector('[data-cart-subtotal]');
    this.checkoutBtn = document.querySelector('[data-cart-checkout]');
    
    this.init();
  }

  init() {
    // Event listeners
    document.querySelectorAll('[data-cart-open]').forEach(btn => {
      btn.addEventListener('click', () => this.open());
    });

    this.closeBtn?.addEventListener('click', () => this.close());
    this.overlay?.addEventListener('click', () => this.close());
    
    // Upsell add buttons
    document.querySelectorAll('[data-upsell-add]').forEach(btn => {
      btn.addEventListener('click', (e) => this.addUpsell(e));
    });

    // Checkout button
    this.checkoutBtn?.addEventListener('click', () => {
      window.location.href = '/checkout';
    });

    // Check session storage for drawer state
    if (sessionStorage.getItem('cartDrawerOpen') === 'true') {
      this.open();
    }

    // Initial cart fetch
    this.updateCart();
  }

  open() {
    this.drawer.classList.add('cart-drawer--open');
    document.body.style.overflow = 'hidden';
    sessionStorage.setItem('cartDrawerOpen', 'true');
  }

  close() {
    this.drawer.classList.remove('cart-drawer--open');
    document.body.style.overflow = '';
    sessionStorage.setItem('cartDrawerOpen', 'false');
  }

  async updateCart() {
    try {
      const response = await fetch('/cart.js');
      const cart = await response.json();
      this.renderCart(cart);
    } catch (error) {
      console.error('Error fetching cart:', error);
    }
  }

  renderCart(cart) {
    // Update count
    this.countElement.textContent = cart.item_count;

    // Show/hide empty state
    if (cart.items.length === 0) {
      this.emptyState.style.display = 'block';
      this.upsellSection.style.display = 'none';
      this.footer.style.display = 'none';
      
      // Clear items container except empty state
      const items = this.itemsContainer.querySelectorAll('.cart-item');
      items.forEach(item => item.remove());
      return;
    }

    this.emptyState.style.display = 'none';
    this.upsellSection.style.display = 'block';
    this.footer.style.display = 'block';

    // Render items
    this.itemsContainer.innerHTML = cart.items.map(item => this.renderItem(item)).join('');
    
    // Add event listeners to quantity controls
    this.attachQuantityListeners();
    
    // Update subtotal
    this.subtotalElement.textContent = this.formatMoney(cart.total_price);
  }

  renderItem(item) {
    return `
      <div class="cart-item" data-line-key="${item.key}">
        <img src="${item.featured_image?.url || item.image}" 
             alt="${item.title}" 
             class="cart-item__image">
        <div class="cart-item__content">
          <h3 class="cart-item__title">${item.product_title}</h3>
          ${item.variant_title ? `<p class="cart-item__variant">${item.variant_title}</p>` : ''}
          <p class="cart-item__price">${this.formatMoney(item.price)}</p>
          <div class="cart-item__quantity">
            <div class="quantity-controls">
              <button class="quantity-btn" data-quantity-decrease="${item.key}" aria-label="Decrease quantity">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path d="M5 12h14" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
              <input type="number" 
                     class="quantity-input" 
                     value="${item.quantity}" 
                     min="0"
                     data-quantity-input="${item.key}"
                     aria-label="Quantity">
              <button class="quantity-btn" data-quantity-increase="${item.key}" aria-label="Increase quantity">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path d="M12 5v14M5 12h14" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
            </div>
            <button class="cart-item__remove" data-remove-item="${item.key}" aria-label="Remove item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke-width="2"/>
              </svg>
            </button>
          </div>
        </div>
        <div class="cart-item__total">
          ${this.formatMoney(item.line_price)}
        </div>
      </div>
    `;
  }

  attachQuantityListeners() {
    // Decrease buttons
    document.querySelectorAll('[data-quantity-decrease]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const key = e.currentTarget.dataset.quantityDecrease;
        const input = document.querySelector(`[data-quantity-input="${key}"]`);
        const newQty = Math.max(0, parseInt(input.value) - 1);
        this.updateQuantity(key, newQty);
      });
    });

    // Increase buttons
    document.querySelectorAll('[data-quantity-increase]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const key = e.currentTarget.dataset.quantityIncrease;
        const input = document.querySelector(`[data-quantity-input="${key}"]`);
        const newQty = parseInt(input.value) + 1;
        this.updateQuantity(key, newQty);
      });
    });

    // Direct input
    document.querySelectorAll('[data-quantity-input]').forEach(input => {
      input.addEventListener('change', (e) => {
        const key = e.target.dataset.quantityInput;
        const newQty = Math.max(0, parseInt(e.target.value) || 0);
        this.updateQuantity(key, newQty);
      });
    });

    // Remove buttons
    document.querySelectorAll('[data-remove-item]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const key = e.currentTarget.dataset.removeItem;
        this.updateQuantity(key, 0);
      });
    });
  }

  async updateQuantity(key, quantity) {
    try {
      const response = await fetch('/cart/change.js', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: key,
          quantity: quantity
        })
      });

      const cart = await response.json();
      this.renderCart(cart);
      
      // Dispatch custom event for cart update
      document.dispatchEvent(new CustomEvent('cart:updated', { detail: cart }));
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  }

  async addUpsell(e) {
    const btn = e.currentTarget;
    const variantId = btn.dataset.upsellAdd;
    const productTitle = btn.dataset.productTitle;
    
    btn.disabled = true;
    btn.textContent = 'Adding...';

    try {
      const response = await fetch('/cart/add.js', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: variantId,
          quantity: 1
        })
      });

      if (response.ok) {
        btn.textContent = '✓ Added';
        btn.classList.add('added');
        
        setTimeout(() => {
          btn.textContent = 'Add';
          btn.classList.remove('added');
          btn.disabled = false;
        }, 2000);

        this.updateCart();
      } else {
        throw new Error('Failed to add item');
      }
    } catch (error) {
      console.error('Error adding upsell:', error);
      btn.textContent = 'Error';
      setTimeout(() => {
        btn.textContent = 'Add';
        btn.disabled = false;
      }, 2000);
    }
  }

  formatMoney(cents) {
    return (cents / 100).toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD'
    });
  }
}

// Initialize on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new CartDrawer());
} else {
  new CartDrawer();
}

// Listen for cart updates from other sources
document.addEventListener('cart:updated', (e) => {
  console.log('Cart updated:', e.detail);
});
</script>