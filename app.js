// FrigoBest UI — Filtreler, Sepet, Checkout, 9 E-ticaret Olayı
(function () {

  // ── ÜRÜN KATALOGU ──────────────────────────────────────────────
  const PRODUCTS = {
    '1': { id: '1', name: 'Samsung RS67A8811B1', brand: 'Samsung', price: 27999, category: 'No-Frost', emoji: '🧊', list: 'Ürün Listesi' },
    '2': { id: '2', name: 'LG GBB72SWUGN',       brand: 'LG',      price: 18999, category: 'No-Frost', emoji: '❄️', list: 'Ürün Listesi' },
    '3': { id: '3', name: 'Arçelik 270380 MI',   brand: 'Arçelik', price: 12999, category: 'Statik',   emoji: '🔵', list: 'Ürün Listesi' },
    '4': { id: '4', name: 'Bosch KIL82VFE0',     brand: 'Bosch',   price: 15499, category: 'Ankastre', emoji: '🏠', list: 'Ürün Listesi' },
    '5': { id: '5', name: 'Vestel Mini 45',       brand: 'Vestel',  price: 3299,  category: 'Mini Frigo',emoji: '🧴', list: 'Ürün Listesi' },
    '6': { id: '6', name: 'Siemens KA95FPEA0N',  brand: 'Siemens', price: 46999, category: 'No-Frost', emoji: '💎', list: 'Ürün Listesi' },
  };

  // ── SEPET STATE ────────────────────────────────────────────────
  // cart = [{ product: {...}, qty: N }]
  let cart = [];

  // ── E-TİCARET OLAY GÖNDERME ────────────────────────────────────
  function ecom(eventName, payload) {
    if (window.FGBTracker && window.FGBTracker.pushEcom) {
      window.FGBTracker.pushEcom(eventName, payload);
    }
  }

  // ── YARDIMCI ───────────────────────────────────────────────────
  function showToast(msg, color) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    if (color) t.style.background = color;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3000);
  }

  function fmtPrice(n) { return n.toLocaleString('tr-TR') + ' ₺'; }

  function getProductFromCard(el) {
    const card = el.closest('.product-card');
    return card ? PRODUCTS[card.dataset.productId] : null;
  }

  // ── FİLTRELER ──────────────────────────────────────────────────
  const filterBtns = document.querySelectorAll('.filter-btn');
  const cards = document.querySelectorAll('.product-card');
  let currentFilter = 'tumu';

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;

      const visible = [];
      cards.forEach(function (card) {
        const show = currentFilter === 'tumu' || card.dataset.category === currentFilter;
        card.classList.toggle('hidden', !show);
        if (show) visible.push(PRODUCTS[card.dataset.productId]);
      });

      // view_item_list — filtre değişiminde
      ecom('view_item_list', {
        item_list_name: currentFilter === 'tumu' ? 'Ürün Listesi' : currentFilter,
        filter: currentFilter,
        items: visible.filter(Boolean).map(function (p, i) {
          return { item_id: p.id, item_name: p.name, item_brand: p.brand, item_category: p.category, price: p.price, index: i };
        })
      });
    });
  });

  // ── VIEW_ITEM_LIST — sayfa ilk yüklendiğinde ürünler bölümü görününce ──
  const productSection = document.querySelector('[data-section="urunler"]');
  let itemListFired = false;
  if (productSection) {
    const listObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && !itemListFired) {
        itemListFired = true;
        const allProducts = Object.values(PRODUCTS);
        ecom('view_item_list', {
          item_list_name: 'Ürün Listesi',
          filter: 'tumu',
          items: allProducts.map(function (p, i) {
            return { item_id: p.id, item_name: p.name, item_brand: p.brand, item_category: p.category, price: p.price, index: i };
          })
        });
      }
    }, { threshold: 0.2 });
    listObserver.observe(productSection);
  }

  // ── VIEW_ITEM — ürün kartı ekrana girince ──────────────────────
  const viewedItems = new Set();
  const itemObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      const pid = entry.target.dataset.productId;
      if (!pid || viewedItems.has(pid)) return;
      viewedItems.add(pid);
      const p = PRODUCTS[pid];
      if (!p) return;
      ecom('view_item', {
        item_list_name: p.list,
        items: [{ item_id: p.id, item_name: p.name, item_brand: p.brand, item_category: p.category, price: p.price }]
      });
    });
  }, { threshold: 0.5 });

  cards.forEach(function (card) { itemObserver.observe(card); });

  // ── SELECT_ITEM — "İncele" butonuna tıklama ────────────────────
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-track-click]');
    if (!btn) return;
    const id = btn.dataset.trackClick || '';
    if (id.endsWith('-incele')) {
      const p = getProductFromCard(btn);
      if (!p) return;
      ecom('select_item', {
        item_list_name: p.list,
        items: [{ item_id: p.id, item_name: p.name, item_brand: p.brand, item_category: p.category, price: p.price }]
      });
      showToast(p.emoji + ' ' + p.name + ' inceleniyor...', '#8b5cf6');
    }
  });

  // ── ADD_TO_CART — "Sepete Ekle" butonuna tıklama ──────────────
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-track-click]');
    if (!btn) return;
    const id = btn.dataset.trackClick || '';
    if (!id.endsWith('-sepet')) return;

    const p = getProductFromCard(btn);
    if (!p) return;

    const existing = cart.find(function (item) { return item.product.id === p.id; });
    if (existing) {
      existing.qty++;
    } else {
      cart.push({ product: p, qty: 1 });
    }

    updateCartBadge();

    ecom('add_to_cart', {
      currency: 'TRY',
      value: p.price,
      items: [{ item_id: p.id, item_name: p.name, item_brand: p.brand, item_category: p.category, price: p.price, quantity: 1 }]
    });

    showToast(p.emoji + ' ' + p.name + ' sepete eklendi!');
  });

  // ── SEPET BADGE ────────────────────────────────────────────────
  const cartCountEl = document.getElementById('cart-count');
  function updateCartBadge() {
    const total = cart.reduce(function (s, i) { return s + i.qty; }, 0);
    if (cartCountEl) cartCountEl.textContent = total;
  }

  // ── VIEW_CART — sepet ikonuna tıklama ─────────────────────────
  const navCart = document.querySelector('.nav-cart');
  if (navCart) {
    navCart.style.cursor = 'pointer';
    navCart.addEventListener('click', function () {
      openCartModal();
      const items = cart.map(function (item) {
        return { item_id: item.product.id, item_name: item.product.name, item_brand: item.product.brand,
                 item_category: item.product.category, price: item.product.price, quantity: item.qty };
      });
      const value = cart.reduce(function (s, i) { return s + i.product.price * i.qty; }, 0);
      ecom('view_cart', { currency: 'TRY', value: value, items: items });
    });
  }

  // ── SEPET MODAL ────────────────────────────────────────────────
  const cartModal = document.getElementById('cart-modal');
  const cartClose = document.getElementById('cart-close');
  const cartItemsEl = document.getElementById('cart-items');
  const cartEmptyEl = document.getElementById('cart-empty');
  const cartFooter = document.getElementById('cart-footer');
  const cartTotalEl = document.getElementById('cart-total-price');
  const checkoutBtn = document.getElementById('checkout-btn');

  function openCartModal() {
    renderCart();
    if (cartModal) cartModal.classList.add('active');
  }

  function closeCartModal() {
    if (cartModal) cartModal.classList.remove('active');
  }

  if (cartClose) cartClose.addEventListener('click', closeCartModal);
  if (cartModal) cartModal.addEventListener('click', function (e) {
    if (e.target === cartModal) closeCartModal();
  });

  function renderCart() {
    if (!cartItemsEl) return;
    if (cart.length === 0) {
      cartItemsEl.innerHTML = '';
      if (cartEmptyEl) cartEmptyEl.style.display = 'block';
      if (cartFooter) cartFooter.style.display = 'none';
      return;
    }
    if (cartEmptyEl) cartEmptyEl.style.display = 'none';
    if (cartFooter) cartFooter.style.display = 'flex';

    cartItemsEl.innerHTML = cart.map(function (item, idx) {
      return '<div class="cart-item" data-cart-idx="' + idx + '">' +
        '<span class="cart-emoji">' + item.product.emoji + '</span>' +
        '<div class="cart-item-info">' +
          '<div class="cart-item-name">' + item.product.name + '</div>' +
          '<div class="cart-item-price">' + fmtPrice(item.product.price) + ' × ' + item.qty + '</div>' +
        '</div>' +
        '<button class="cart-remove-btn" data-remove-idx="' + idx + '">🗑</button>' +
        '</div>';
    }).join('');

    const total = cart.reduce(function (s, i) { return s + i.product.price * i.qty; }, 0);
    if (cartTotalEl) cartTotalEl.textContent = fmtPrice(total);

    // remove butonlarına listener
    cartItemsEl.querySelectorAll('[data-remove-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const idx = parseInt(btn.dataset.removeIdx);
        const item = cart[idx];
        if (!item) return;
        const p = item.product;

        ecom('remove_from_cart', {
          currency: 'TRY',
          value: p.price * item.qty,
          items: [{ item_id: p.id, item_name: p.name, item_brand: p.brand, item_category: p.category, price: p.price, quantity: item.qty }]
        });

        cart.splice(idx, 1);
        updateCartBadge();
        renderCart();
        showToast(p.name + ' sepetten çıkarıldı.', '#ef4444');
      });
    });
  }

  // ── BEGIN_CHECKOUT ─────────────────────────────────────────────
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', function () {
      if (cart.length === 0) return;
      closeCartModal();

      const items = cart.map(function (item) {
        return { item_id: item.product.id, item_name: item.product.name, item_brand: item.product.brand,
                 item_category: item.product.category, price: item.product.price, quantity: item.qty };
      });
      const value = cart.reduce(function (s, i) { return s + i.product.price * i.qty; }, 0);

      ecom('begin_checkout', { currency: 'TRY', value: value, items: items });
      openCheckoutModal(1);
    });
  }

  // ── CHECKOUT MODAL ─────────────────────────────────────────────
  const checkoutModal = document.getElementById('checkout-modal');
  const checkoutClose = document.getElementById('checkout-close');
  const shippingForm = document.getElementById('shipping-form');
  const paymentForm = document.getElementById('payment-form');
  const checkoutSuccess = document.getElementById('checkout-success');
  const checkoutTitle = document.getElementById('checkout-title');

  function openCheckoutModal(step) {
    if (!checkoutModal) return;
    checkoutModal.classList.add('active');
    showCheckoutStep(step);
  }

  function closeCheckoutModal() {
    if (checkoutModal) checkoutModal.classList.remove('active');
  }

  if (checkoutClose) checkoutClose.addEventListener('click', closeCheckoutModal);
  if (checkoutModal) checkoutModal.addEventListener('click', function (e) {
    if (e.target === checkoutModal) closeCheckoutModal();
  });

  function showCheckoutStep(step) {
    if (shippingForm) shippingForm.classList.toggle('hidden', step !== 1);
    if (paymentForm) paymentForm.classList.toggle('hidden', step !== 2);
    if (checkoutSuccess) checkoutSuccess.classList.toggle('hidden', step !== 3);

    const steps = document.querySelectorAll('.checkout-steps .step');
    steps.forEach(function (s, i) { s.classList.toggle('active', i < step); });

    const titles = { 1: '📦 Teslimat Bilgileri', 2: '💳 Ödeme Bilgileri', 3: '✅ Sipariş Tamamlandı' };
    if (checkoutTitle) checkoutTitle.textContent = titles[step] || '';
  }

  // ── ADD_SHIPPING_INFO ──────────────────────────────────────────
  if (shippingForm) {
    shippingForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const items = cart.map(function (item) {
        return { item_id: item.product.id, item_name: item.product.name, item_brand: item.product.brand,
                 item_category: item.product.category, price: item.product.price, quantity: item.qty };
      });
      const value = cart.reduce(function (s, i) { return s + i.product.price * i.qty; }, 0);

      ecom('add_shipping_info', {
        currency: 'TRY',
        value: value,
        shipping_tier: 'Standart',
        items: items
      });

      showCheckoutStep(2);
    });
  }

  // ── ADD_PAYMENT_INFO ───────────────────────────────────────────
  if (paymentForm) {
    paymentForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const items = cart.map(function (item) {
        return { item_id: item.product.id, item_name: item.product.name, item_brand: item.product.brand,
                 item_category: item.product.category, price: item.product.price, quantity: item.qty };
      });
      const value = cart.reduce(function (s, i) { return s + i.product.price * i.qty; }, 0);

      ecom('add_payment_info', {
        currency: 'TRY',
        value: value,
        payment_type: 'Kredi Kartı',
        items: items
      });

      // Sipariş tamamlandı
      cart = [];
      updateCartBadge();
      showCheckoutStep(3);
      setTimeout(closeCheckoutModal, 3000);
    });
  }

  // ── FLOATING AD KAPAT ──────────────────────────────────────────
  const adCloseBtn = document.getElementById('ad-close-btn');
  const floatingAd = document.getElementById('floating-ad');
  if (adCloseBtn && floatingAd) {
    adCloseBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      floatingAd.style.display = 'none';
    });
  }

  // ── NAV SCROLL HIGHLIGHT ───────────────────────────────────────
  const allSections = document.querySelectorAll('[data-section]');
  const navLinks = document.querySelectorAll('.nav-link');

  const navObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        navLinks.forEach(function (link) {
          link.classList.toggle('active', link.dataset.tab === entry.target.dataset.section);
        });
      }
    });
  }, { threshold: 0.4 });

  allSections.forEach(function (s) { navObserver.observe(s); });

  // ── NAV LİNK TAKİBİ ───────────────────────────────────────────
  navLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
    });
  });

  // ── İLETİŞİM FORMU ────────────────────────────────────────────
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      showToast('Mesajınız gönderildi!', '#10b981');
    });
  }

})();
