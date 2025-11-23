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
    
    this.isUpdating = false;
    this.cartState = null;
    
    this.init();
  }

  init() {
    if (!this.drawer) {
      console.warn('Cart drawer not found in DOM');
      return;
    }

    this.attachEventListeners();
    this.restoreDrawerState();
    this.updateCart();
    this.listenForCartUpdates();
  }

  attachEventListeners() {
    document.querySelectorAll('[data-cart-open]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this.open();
      });
    });

    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.close());
    }
    
    if (this.overlay) {
      this.overlay.addEventListener('click', () => this.close());
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.drawer.classList.contains('cart-drawer--open')) {
        this.close();
      }
    });

    document.querySelectorAll('[data-upsell-add]').forEach(btn => {
      btn.addEventListener('click', (e) => this.handleUpsellAdd(e));
    });

    if (this.checkoutBtn) {
      this.checkoutBtn.addEventListener('click', () => {
        window.location.href = '/checkout';
      });
    }
  }

  open() {
    this.drawer.classList.add('cart-drawer--open');
    document.body.style.overflow = 'hidden';
    sessionStorage.setItem('cartDrawerOpen', 'true');
    
    this.updateCart();
    this.dispatchEvent('drawer:opened');
  }

  close() {
    this.drawer.classList.remove('cart-drawer--open');
    document.body.style.overflow = '';
    sessionStorage.setItem('cartDrawerOpen', 'false');
    
    this.dispatchEvent('drawer:closed');
  }

  restoreDrawerState() {
    if (sessionStorage.getItem('cartDrawerOpen') === 'true') {
      this.open();
    }
  }

  async updateCart() {
    if (this.isUpdating) return;
    
    this.isUpdating = true;
    
    try {
      const response = await fetch('/cart.js', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const cart = await response.json();
      this.cartState = cart;
      this.renderCart(cart);
      
      this.dispatchEvent('cart:updated', cart);
      
    } catch (error) {
      console.error('Error fetching cart:', error);
      this.showError('Failed to load cart. Please refresh the page.');
    } finally {
      this.isUpdating = false;
    }
  }

  renderCart(cart) {
    if (this.countElement) {
      this.countElement.textContent = cart.item_count;
      
      document.querySelectorAll('[data-cart-count]').forEach(el => {
        el.textContent = cart.item_count;
      });
    }

    if (cart.items.length === 0) {
      this.showEmptyState();
    } else {
      this.showCartItems(cart);
    }
  }

  showEmptyState() {
    if (this.emptyState) this.emptyState.style.display = 'block';
    if (this.upsellSection) this.upsellSection.style.display = 'none';
    if (this.footer) this.footer.style.display = 'none';
    
    const items = this.itemsContainer.querySelectorAll('.cart-item');
    items.forEach(item => item.remove());
  }

  showCartItems(cart) {
    if (this.emptyState) this.emptyState.style.display = 'none';
    if (this.upsellSection) this.upsellSection.style.display = 'block';
    if (this.footer) this.footer.style.display = 'block';

    const itemsHTML = cart.items.map(item => this.renderItem(item)).join('');
    
    const itemsToRemove = this.itemsContainer.querySelectorAll('.cart-item');
    itemsToRemove.forEach(item => item.remove());
    
    if (this.emptyState) {
      this.emptyState.insertAdjacentHTML('afterend', itemsHTML);
    } else {
      this.itemsContainer.innerHTML = itemsHTML;
    }
    
    this.attachItemListeners();
    
    if (this.subtotalElement) {
      this.subtotalElement.textContent = this.formatMoney(cart.total_price);
    }
  }

  renderItem(item) {
    const imageUrl = item.featured_image?.url || item.image || '';
    const variantTitle = item.variant_title !== 'Default Title' ? item.variant_title : '';
    
    return `
      <div class="cart-item" data-line-key="${item.key}">
        <img 
          src="${imageUrl}" 
          alt="${this.escapeHtml(item.title)}" 
          class="cart-item__image"
          loading="lazy"
          width="80"
          height="80">
        
        <div class="cart-item__content">
          <h3 class="cart-item__title">${this.escapeHtml(item.product_title)}</h3>
          ${variantTitle ? `<p class="cart-item__variant">${this.escapeHtml(variantTitle)}</p>` : ''}
          <p class="cart-item__price">${this.formatMoney(item.price)}</p>
          
          <div class="cart-item__quantity">
            <div class="quantity-controls">
              <button 
                class="quantity-btn" 
                data-quantity-decrease="${item.key}" 
                aria-label="Decrease quantity"
                ${item.quantity <= 1 ? 'disabled' : ''}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M5 12h14" stroke-linecap="round"/>
                </svg>
              </button>
              
              <input 
                type="number" 
                class="quantity-input" 
                value="${item.quantity}" 
                min="1"
                max="99"
                data-quantity-input="${item.key}"
                aria-label="Quantity">
              
              <button 
                class="quantity-btn" 
                data-quantity-increase="${item.key}" 
                aria-label="Increase quantity">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 5v14M5 12h14" stroke-linecap="round"/>
                </svg>
              </button>
            </div>
            
            <button 
              class="cart-item__remove" 
              data-remove-item="${item.key}" 
              aria-label="Remove ${this.escapeHtml(item.title)}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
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

  attachItemListeners() {
    document.querySelectorAll('[data-quantity-decrease]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const key = e.currentTarget.dataset.quantityDecrease;
        const input = document.querySelector(`[data-quantity-input="${key}"]`);
        const newQty = Math.max(1, parseInt(input.value) - 1);
        await this.updateQuantity(key, newQty);
      });
    });

    document.querySelectorAll('[data-quantity-increase]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const key = e.currentTarget.dataset.quantityIncrease;
        const input = document.querySelector(`[data-quantity-input="${key}"]`);
        const newQty = parseInt(input.value) + 1;
        await this.updateQuantity(key, newQty);
      });
    });

    document.querySelectorAll('[data-quantity-input]').forEach(input => {
      input.addEventListener('change', async (e) => {
        const key = e.target.dataset.quantityInput;
        const newQty = Math.max(1, parseInt(e.target.value) || 1);
        e.target.value = newQty;
        await this.updateQuantity(key, newQty);
      });

      input.addEventListener('keypress', (e) => {
        if (!/[0-9]/.test(e.key)) {
          e.preventDefault();
        }
      });
    });

    document.querySelectorAll('[data-remove-item]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const key = e.currentTarget.dataset.removeItem;
        
        if (confirm('Remove this item from cart?')) {
          await this.updateQuantity(key, 0);
        }
      });
    });
  }

  async updateQuantity(key, quantity) {
    if (this.isUpdating) return;
    
    this.isUpdating = true;
    this.disableControls(key);
    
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

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const cart = await response.json();
      this.cartState = cart;
      this.renderCart(cart);
      
      this.dispatchEvent('cart:updated', cart);
      this.dispatchEvent('item:updated', { key, quantity });
      
    } catch (error) {
      console.error('Error updating quantity:', error);
      this.showError('Failed to update item. Please try again.');
      
      if (this.cartState) {
        this.renderCart(this.cartState);
      }
    } finally {
      this.isUpdating = false;
    }
  }

  async handleUpsellAdd(e) {
    const btn = e.currentTarget;
    const variantId = btn.dataset.upsellAdd;
    const productTitle = btn.dataset.productTitle;
    
    if (!variantId) return;
    
    const originalText = btn.textContent;
    const originalDisabled = btn.disabled;
    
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

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.description || 'Failed to add item');
      }

      const item = await response.json();
      
      btn.textContent = '✓ Added';
      btn.classList.add('added');
      
      await this.updateCart();
      
      this.dispatchEvent('upsell:added', { variantId, productTitle, item });
      
      setTimeout(() => {
        btn.textContent = originalText;
        btn.classList.remove('added');
        btn.disabled = originalDisabled;
      }, 2000);
      
    } catch (error) {
      console.error('Error adding upsell:', error);
      
      btn.textContent = '✗ Error';
      this.showError(error.message || 'Failed to add item to cart.');
      
      setTimeout(() => {
        btn.textContent = originalText;
        btn.disabled = originalDisabled;
      }, 2000);
    }
  }

  disableControls(key) {
    const controls = document.querySelectorAll(
      `[data-quantity-decrease="${key}"], 
       [data-quantity-increase="${key}"], 
       [data-quantity-input="${key}"], 
       [data-remove-item="${key}"]`
    );
    
    controls.forEach(control => {
      control.disabled = true;
    });
  }

  listenForCartUpdates() {
    document.addEventListener('cart:updated', (e) => {
      if (e.detail && e.detail !== this.cartState) {
        this.cartState = e.detail;
        this.renderCart(e.detail);
      }
    });
  }

  showError(message) {
    const errorEl = document.createElement('div');
    errorEl.className = 'cart-drawer__error';
    errorEl.textContent = message;
    errorEl.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #ef4444;
      color: white;
      padding: 1rem 1.5rem;
      border-radius: 0.5rem;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      z-index: 10000;
      animation: slideInRight 0.3s ease;
    `;
    
    document.body.appendChild(errorEl);
    
    setTimeout(() => {
      errorEl.style.animation = 'slideOutRight 0.3s ease';
      setTimeout(() => errorEl.remove(), 300);
    }, 3000);
  }

  formatMoney(cents) {
    if (typeof Shopify !== 'undefined' && Shopify.formatMoney) {
      return Shopify.formatMoney(cents, Shopify.money_format || '${{amount}}');
    }
    
    return '$' + (cents / 100).toFixed(2);
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  dispatchEvent(eventName, detail = null) {
    const event = new CustomEvent(eventName, {
      detail: detail,
      bubbles: true,
      cancelable: true
    });
    
    document.dispatchEvent(event);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.cartDrawer = new CartDrawer();
  });
} else {
  window.cartDrawer = new CartDrawer();
}

const style = document.createElement('style');
style.textContent = `
  @keyframes slideInRight {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slideOutRight {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(100%);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);