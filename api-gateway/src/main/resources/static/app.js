"use strict";

const CART_KEY = "morrow-cart";
const tokenKey = "commerce-token";
const pageName = document.body.dataset.page;
const money = new Intl.NumberFormat(undefined, { style: "currency", currency: "INR" });

let invalidCartData = false;

function readCart() {
  try {
    const stored = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    if (!Array.isArray(stored)) throw new TypeError("Cart data must be an array.");
    return stored.filter(item =>
      item &&
      typeof item.productId === "string" &&
      Number.isInteger(Number(item.quantity)) &&
      Number(item.quantity) > 0
    ).map(item => ({ ...item, quantity: Number(item.quantity) }));
  } catch (error) {
    invalidCartData = true;
    console.error("Could not read the saved cart.", error);
    try {
      localStorage.removeItem(CART_KEY);
    } catch (removeError) {
      console.error("Could not reset unreadable cart data.", removeError);
    }
    return [];
  }
}

const state = {
  token: sessionStorage.getItem(tokenKey),
  user: null,
  products: [],
  cart: readCart(),
  currentProduct: null,
  cartProducts: [],
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  if (state.token) headers.set("Authorization", `Bearer ${state.token}`);

  const response = await fetch(path, {
    ...options,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!response.ok) {
    const message = data && typeof data === "object"
      ? data.message || data.error || data.detail
      : data;
    const error = new Error(message || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function announce(message, type = "success") {
  const region = $("#toast-region");
  if (!region) return;
  region.innerHTML = `<div class="toast toast-${type}" role="status">${escapeHtml(message)}</div>`;
  clearTimeout(announce.timer);
  announce.timer = setTimeout(() => { region.innerHTML = ""; }, 4200);
}

function productImage(product) {
  const text = `${product.name || ""} ${product.category || ""}`.toLowerCase();
  const images = [
    [/watch|clock|timepiece/, "photo-1523275335684-37898b6baf30"],
    [/headphone|audio|speaker|music/, "photo-1505740420928-5e560c06d30e"],
    [/camera|photo|lens/, "photo-1516035069371-29a1b244cc32"],
    [/keyboard|mouse|computer|laptop|electronics/, "photo-1519389950473-47ba0277781c"],
    [/shoe|sneaker|footwear/, "photo-1542291026-7eec264c27ff"],
    [/shirt|clothing|apparel|wear/, "photo-1521572163474-6864f9cf17ab"],
    [/bag|tote|backpack|wallet/, "photo-1548036328-c9fa89d128fa"],
    [/skin|beauty|serum|cream|care/, "photo-1608248543803-ba4f8c70ae0b"],
    [/book|journal|notebook/, "photo-1544947950-fa07a98d237f"],
    [/chair|sofa|furniture|home|decor|lamp/, "photo-1494438639946-1ebd1d20bf85"],
    [/mug|cup|kitchen|ceramic/, "photo-1514228742587-6b1558fcca3d"],
    [/jewel|ring|necklace|bracelet/, "photo-1617038220319-276d3cfab638"],
  ];
  const match = images.find(([pattern]) => pattern.test(text));
  const source = match ? match[1] : "photo-1490312278390-ab64016e0aa9";
  return `https://images.unsplash.com/${source}?auto=format&fit=crop&w=900&q=85`;
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    state.cart = cart;
    updateHeader();
    return true;
  } catch (error) {
    console.error("Could not save the cart.", error);
    announce("Your browser could not save the bag. Check its storage settings and try again.", "error");
    return false;
  }
}

function cartCount() {
  return state.cart.reduce((total, item) => total + item.quantity, 0);
}

function renderShell() {
  $("#site-header").innerHTML = `
    <div class="announcement-bar">A little more lovely, delivered to your door <span aria-hidden="true">✳</span> Thoughtful finds, always.</div>
    <header class="site-header">
      <div class="nav-inner page-width">
        <button id="mobile-nav-toggle" class="mobile-nav-toggle" type="button" aria-label="Open navigation" aria-expanded="false"><span></span><span></span></button>
        <a class="brand" href="/" aria-label="Morrow home"><span class="brand-symbol">m.</span><span>morrow</span></a>
        <nav id="primary-nav" class="primary-nav" aria-label="Main navigation">
          <a data-nav="shop" href="/products.html">Shop</a>
          <a data-nav="orders" href="/orders.html">Orders</a>
          <a data-nav="story" href="/#our-story">Our story</a>
          <a data-nav="admin" id="admin-nav-link" href="/admin.html" hidden>Studio</a>
        </nav>
        <form id="header-search-form" class="header-search" role="search">
          <span aria-hidden="true" class="search-glyph">⌕</span>
          <input name="q" type="search" placeholder="Find something lovely" aria-label="Search products">
        </form>
        <div class="header-actions">
          <a class="account-link" href="/account.html"><span class="account-glyph" aria-hidden="true">○</span><span id="header-account-label">Account</span></a>
          <a class="bag-link" href="/cart.html"><span>Bag</span><span id="cart-count" class="bag-count">0</span></a>
          <button id="logout-button" class="logout-button" type="button" hidden>Sign out</button>
        </div>
      </div>
    </header>`;

  $("#site-footer").innerHTML = `
    <footer class="site-footer">
      <div class="footer-main page-width">
        <div class="footer-brand"><a class="brand" href="/"><span class="brand-symbol">m.</span><span>morrow</span></a><p>Thoughtful things for the everyday.</p></div>
        <div><p class="footer-label">EXPLORE</p><a href="/products.html">Shop all</a><a href="/orders.html">Your orders</a><a href="/account.html">Your account</a></div>
        <div><p class="footer-label">THE BACK ROOM</p><a href="/services.html">Service status</a><a href="http://localhost:8761" target="_blank" rel="noreferrer">Discovery dashboard ↗</a></div>
        <div class="footer-note"><span class="tiny-sun" aria-hidden="true">✳</span><p>Made for real homes,<br>and the people in them.</p></div>
      </div>
      <div class="footer-bottom page-width"><span>© ${new Date().getFullYear()} Morrow demo storefront</span><span>Built on a little help from microservices.</span></div>
    </footer>`;

  const pageNav = pageName === "home" || pageName === "products" || pageName === "product"
    ? "shop"
    : pageName;
  const active = $(`[data-nav="${pageNav}"]`);
  if (active) active.classList.add("active");
  updateHeader();

  $("#mobile-nav-toggle").addEventListener("click", event => {
    const button = event.currentTarget;
    const expanded = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!expanded));
    $("#primary-nav").classList.toggle("nav-open", !expanded);
  });

  $("#logout-button").addEventListener("click", () => {
    clearSession();
    announce("You’ve signed out.");
    window.location.assign("/");
  });

  $("#header-search-form").addEventListener("submit", event => {
    event.preventDefault();
    const query = new FormData(event.currentTarget).get("q").toString().trim();
    const target = new URL("/products.html", window.location.origin);
    if (query) target.searchParams.set("q", query);
    window.location.assign(target.href);
  });

  if (invalidCartData) announce("We couldn’t read the saved bag, so it wasn’t loaded.", "error");
}

function updateHeader() {
  const label = $("#header-account-label");
  if (label) label.textContent = state.user ? `Hello, ${(state.user.name || state.user.email || "there").split(" ")[0]}` : "Account";
  const count = $("#cart-count");
  if (count) count.textContent = String(cartCount());
  const adminLink = $("#admin-nav-link");
  if (adminLink) adminLink.hidden = state.user?.role !== "ADMIN";
  const logoutButton = $("#logout-button");
  if (logoutButton) logoutButton.hidden = !state.user;
}

function setSession(auth) {
  state.token = auth.token;
  state.user = auth.user;
  sessionStorage.setItem(tokenKey, auth.token);
  updateHeader();
}

function clearSession() {
  state.token = null;
  state.user = null;
  sessionStorage.removeItem(tokenKey);
  updateHeader();
}

async function loadProfile() {
  if (!state.token) {
    state.user = null;
    updateHeader();
    return null;
  }
  const profile = await api("/api/users/me");
  state.user = { ...(state.user || {}), ...profile };
  updateHeader();
  return state.user;
}

function formatPrice(value) {
  const amount = Number(value);
  return money.format(Number.isFinite(amount) ? amount : 0);
}

function productCardMarkup(product, index) {
  const id = escapeHtml(product.id);
  const name = escapeHtml(product.name);
  const category = escapeHtml(product.category || "Everyday");
  const description = escapeHtml(product.description || "");
  const image = escapeHtml(productImage(product));
  return `
    <article class="product-card">
      <a class="product-card-image" href="/product.html?id=${encodeURIComponent(product.id)}" aria-label="View ${name}">
        <img src="${image}" alt="${name}" loading="${index < 4 ? "eager" : "lazy"}">
        <span class="image-index">${String(index + 1).padStart(2, "0")}</span>
      </a>
      <div class="product-card-info">
        <div class="product-card-title"><div><p class="product-category">${category}</p><h3><a href="/product.html?id=${encodeURIComponent(product.id)}">${name}</a></h3></div><strong>${formatPrice(product.price)}</strong></div>
        ${description ? `<p class="product-card-description">${description}</p>` : ""}
        <button class="quick-add" type="button" data-action="add-to-cart" data-product-id="${id}">Add to bag <span aria-hidden="true">+</span></button>
      </div>
    </article>`;
}

function renderProducts(target, products) {
  if (!target) return;
  if (!products.length) {
    target.innerHTML = "";
    return;
  }
  target.innerHTML = products.map(productCardMarkup).join("");
}

async function fetchProducts({ query = "", category = "", size = 50 } = {}) {
  const params = new URLSearchParams({ page: "0", size: String(size) });
  if (query) params.set("q", query);
  if (category) params.set("category", category);
  const result = await api(`/api/products?${params}`);
  state.products = result.content || [];
  return state.products;
}

function addToCart(product, quantity = 1) {
  const count = Math.max(1, Math.min(99, Math.trunc(Number(quantity) || 1)));
  const existing = state.cart.find(item => item.productId === String(product.id));
  const next = existing
    ? state.cart.map(item => item.productId === String(product.id)
      ? { ...item, quantity: Math.min(99, item.quantity + count) }
      : item)
    : [...state.cart, {
      productId: String(product.id),
      quantity: count,
      name: product.name,
      category: product.category,
      price: Number(product.price),
    }];
  if (saveCart(next)) announce(`${product.name} added to your bag.`);
}

function safeReturnTarget() {
  const value = new URLSearchParams(window.location.search).get("returnTo");
  if (value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return value;
  return "/account.html";
}

function loginUrl(returnTo = window.location.pathname + window.location.search) {
  return `/login.html?returnTo=${encodeURIComponent(returnTo)}`;
}

async function initHome() {
  const target = $("#featured-products");
  try {
    const products = await fetchProducts({ size: 4 });
    renderProducts(target, products.slice(0, 4));
    if (!products.length) target.innerHTML = '<div class="empty-state">The collection is being prepared. Please check back soon.</div>';
  } catch (error) {
    target.innerHTML = `<div class="empty-state">We couldn’t load the collection: ${escapeHtml(error.message)}</div>`;
  }
  target.addEventListener("click", handleQuickAdd);
}

async function initCatalog() {
  const target = $("#catalog-products");
  const params = new URLSearchParams(window.location.search);
  const query = params.get("q") || "";
  const search = $("#header-search-form input");
  if (search) search.value = query;

  try {
    const allProducts = await fetchProducts({ query, size: 50 });
    const categories = [...new Set(allProducts.map(product => product.category).filter(Boolean))].sort();
    const selected = params.get("category") || "";
    const products = selected
      ? await fetchProducts({ query, category: selected, size: 50 })
      : allProducts;
    $("#category-chips").innerHTML = [
      `<button class="category-chip ${selected ? "" : "selected"}" type="button" data-category-filter="">Everything</button>`,
      ...categories.map(category => `<button class="category-chip ${category === selected ? "selected" : ""}" type="button" data-category-filter="${escapeHtml(category)}">${escapeHtml(category)}</button>`),
    ].join("");
    $("#product-count").textContent = `${products.length} ${products.length === 1 ? "piece" : "pieces"}`;
    if (query) $(".listing-intro > div").insertAdjacentHTML("beforeend", `<p class="search-summary">Showing results for “${escapeHtml(query)}”</p>`);
    renderProducts(target, products);
    $("#catalog-empty").hidden = products.length > 0;
  } catch (error) {
    target.innerHTML = `<div class="empty-state">We couldn’t load the collection: ${escapeHtml(error.message)}</div>`;
  }

  $("#category-chips").addEventListener("click", event => {
    const button = event.target.closest("[data-category-filter]");
    if (!button) return;
    const next = new URL(window.location.href);
    if (button.dataset.categoryFilter) next.searchParams.set("category", button.dataset.categoryFilter);
    else next.searchParams.delete("category");
    window.location.assign(next.href);
  });
  $("#sort-products").addEventListener("change", event => {
    const sorted = [...state.products];
    if (event.target.value === "price-low") sorted.sort((a, b) => Number(a.price) - Number(b.price));
    if (event.target.value === "price-high") sorted.sort((a, b) => Number(b.price) - Number(a.price));
    if (event.target.value === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
    renderProducts(target, sorted);
  });
  target.addEventListener("click", handleQuickAdd);
}

function handleQuickAdd(event) {
  const button = event.target.closest('[data-action="add-to-cart"]');
  if (!button) return;
  const product = state.products.find(item => String(item.id) === button.dataset.productId);
  if (product) addToCart(product);
}

async function initProduct() {
  const id = new URLSearchParams(window.location.search).get("id");
  const target = $("#product-detail");
  if (!id) {
    target.innerHTML = '<div class="empty-state">Choose a piece from the <a href="/products.html">collection</a> to see its details.</div>';
    return;
  }
  try {
    const product = await api(`/api/products/${encodeURIComponent(id)}`);
    state.currentProduct = product;
    $("#product-breadcrumb").textContent = product.name;
    document.title = `${product.name} — Morrow`;
    const image = escapeHtml(productImage(product));
    target.innerHTML = `
      <section class="product-detail-layout">
        <div class="product-detail-image"><img src="${image}" alt="${escapeHtml(product.name)}"></div>
        <div class="product-detail-copy">
          <p class="eyebrow">${escapeHtml(product.category || "THE MORROW COLLECTION")}</p>
          <h1>${escapeHtml(product.name)}</h1>
          <p class="detail-price">${formatPrice(product.price)}</p>
          <div class="detail-rule"></div>
          <p class="detail-description">${escapeHtml(product.description || "A thoughtful everyday piece, chosen for its useful details and enduring appeal.")}</p>
          <div id="availability" class="availability-note"><span class="availability-dot"></span><span>Checking availability…</span></div>
          <div class="detail-actions">
            <label class="quantity-field">Quantity<input id="detail-quantity" type="number" min="1" max="99" value="1" inputmode="numeric"></label>
            <button id="detail-add-to-bag" class="button button-dark" type="button">Add to bag <span aria-hidden="true">→</span></button>
          </div>
          <p class="detail-footnote">A lovely choice. Orders are placed securely through the demo order service; no payment is collected.</p>
          <div class="detail-accordions">
            <details><summary>About this piece <span>+</span></summary><p>${escapeHtml(product.description || "Selected for everyday use, with a focus on lasting materials and thoughtful form.")}</p></details>
            <details><summary>Delivery & returns <span>+</span></summary><p>This demo connects to the order service. Shipping and payment providers are not configured.</p></details>
          </div>
        </div>
      </section>`;

    $("#detail-add-to-bag").addEventListener("click", () => {
      addToCart(product, $("#detail-quantity").value);
    });
    if (!state.token) {
      $("#availability").innerHTML = `<span class="availability-dot muted-dot"></span><span><a href="${loginUrl()}">Sign in</a> to check availability.</span>`;
    } else {
      try {
        const stock = await api(`/api/inventory/${encodeURIComponent(product.id)}`);
        const available = Number(stock.availableQuantity);
        $("#availability").innerHTML = `<span class="availability-dot"></span><span>${available > 0 ? `${available} available` : "Currently unavailable"}</span>`;
      } catch (error) {
        const message = error.status === 401 || error.status === 403
          ? "Availability details are restricted for this account."
          : `Availability could not be checked: ${escapeHtml(error.message)}`;
        $("#availability").innerHTML = `<span class="availability-dot muted-dot"></span><span>${message}</span>`;
      }
    }
  } catch (error) {
    target.innerHTML = `<div class="empty-state">We couldn’t find that piece: ${escapeHtml(error.message)} <a href="/products.html">Return to the collection</a>.</div>`;
  }
}

function cartItemMarkup(item, index) {
  const product = item.product || item;
  const image = escapeHtml(productImage(product));
  const id = escapeHtml(item.productId);
  const name = escapeHtml(product.name || item.name || "Unavailable piece");
  const price = formatPrice(product.price ?? item.price);
  return `
    <article class="cart-item" data-product-id="${id}">
      <a class="cart-item-image" href="/product.html?id=${encodeURIComponent(item.productId)}"><img src="${image}" alt="${name}" loading="lazy"></a>
      <div class="cart-item-copy"><p class="product-category">${escapeHtml(product.category || item.category || "Morrow")}</p><h2><a href="/product.html?id=${encodeURIComponent(item.productId)}">${name}</a></h2>${item.unavailable ? '<p class="unavailable-note">This piece is no longer in the collection.</p>' : ""}<button class="remove-link" type="button" data-cart-action="remove">Remove</button></div>
      <label class="cart-quantity">Qty<input data-cart-quantity type="number" min="1" max="99" value="${Number(item.quantity)}" aria-label="Quantity for ${name}"></label>
      <strong class="cart-line-price">${price}</strong>
    </article>`;
}

async function loadCartProducts() {
  state.cartProducts = await Promise.all(state.cart.map(async item => {
    try {
      const product = await api(`/api/products/${encodeURIComponent(item.productId)}`);
      return { ...item, product, unavailable: false };
    } catch (error) {
      if (error.status === 404) return { ...item, unavailable: true };
      throw error;
    }
  }));
}

function renderCart() {
  const target = $("#cart-content");
  if (!state.cartProducts.length) {
    target.innerHTML = `
      <div class="empty-bag"><span class="empty-bag-mark">m.</span><h2>Your bag is taking a breather.</h2><p>There’s nothing here just yet. Take a look around and find something you’ll love.</p><a class="button button-dark" href="/products.html">Explore the collection <span aria-hidden="true">→</span></a></div>`;
    return;
  }
  const subtotal = state.cartProducts.reduce((total, item) => {
    const price = Number(item.product?.price ?? item.price) || 0;
    return total + price * item.quantity;
  }, 0);
  const hasUnavailable = state.cartProducts.some(item => item.unavailable);
  target.innerHTML = `
    <section class="cart-items"><div class="cart-list-heading"><span>PIECE</span><span>QUANTITY</span><span>PRICE</span></div>${state.cartProducts.map(cartItemMarkup).join("")}</section>
    <aside class="cart-summary"><p class="eyebrow">YOUR ORDER</p><div class="summary-row"><span>Bag subtotal</span><strong>${formatPrice(subtotal)}</strong></div><p class="summary-note">The order service confirms the final total when you place the order. This demo does not collect payment.</p>
      ${state.token
        ? `<button id="place-order" class="button button-dark button-full" type="button" ${hasUnavailable ? "disabled" : ""}>Place order <span aria-hidden="true">→</span></button>`
        : `<a class="button button-dark button-full" href="${loginUrl("/cart.html")}">Sign in to continue <span aria-hidden="true">→</span></a>`}
      ${hasUnavailable ? '<p class="unavailable-note">Remove unavailable pieces before placing your order.</p>' : ""}
      <a class="summary-continue" href="/products.html">Continue browsing</a>
    </aside>`;

  $$(".cart-item", target).forEach(row => {
    row.querySelector('[data-cart-action="remove"]').addEventListener("click", async () => {
      const next = state.cart.filter(item => item.productId !== row.dataset.productId);
      if (saveCart(next)) await initCart();
    });
    row.querySelector("[data-cart-quantity]").addEventListener("change", async event => {
      const quantity = Math.max(1, Math.min(99, Math.trunc(Number(event.target.value) || 1)));
      const next = state.cart.map(item => item.productId === row.dataset.productId ? { ...item, quantity } : item);
      if (saveCart(next)) await initCart();
    });
  });

  const placeOrder = $("#place-order");
  if (placeOrder) placeOrder.addEventListener("click", placeCartOrder);
}

async function initCart() {
  const target = $("#cart-content");
  if (!state.cart.length) {
    state.cartProducts = [];
    renderCart();
    return;
  }
  target.innerHTML = '<div class="loading-state">Updating your bag…</div>';
  try {
    await loadCartProducts();
    renderCart();
  } catch (error) {
    target.innerHTML = `<div class="empty-state">Your bag couldn’t be updated: ${escapeHtml(error.message)}. Please try again.</div>`;
  }
}

async function placeCartOrder() {
  if (!state.token) {
    window.location.assign(loginUrl("/cart.html"));
    return;
  }
  const button = $("#place-order");
  button.disabled = true;
  try {
    const response = await api("/api/orders", {
      method: "POST",
      body: { items: state.cart.map(item => ({ productId: item.productId, quantity: item.quantity })) },
    });
    state.cart = [];
    try {
      localStorage.removeItem(CART_KEY);
    } catch (error) {
      console.error("The order was placed, but the saved bag could not be cleared.", error);
    }
    updateHeader();
    const query = response?.id ? `?placed=${encodeURIComponent(response.id)}` : "?placed=1";
    window.location.assign(`/orders.html${query}`);
  } catch (error) {
    button.disabled = false;
    announce(error.status === 401 ? "Please sign in again before placing your order." : error.message, "error");
  }
}

function orderDetailsMarkup(order) {
  const items = (order.items || []).map(item => `
    <div class="order-detail-item"><span>${escapeHtml(item.quantity)} × ${escapeHtml(item.productName)}</span><strong>${formatPrice(item.lineTotal)}</strong></div>`).join("");
  return `<div class="order-detail-content">${items || "<p>No line items were returned.</p>"}${order.failureReason ? `<p class="unavailable-note">${escapeHtml(order.failureReason)}</p>` : ""}</div>`;
}

function renderOrders(orders) {
  const target = $("#orders-content");
  if (!orders.length) {
    target.innerHTML = `<div class="empty-bag"><span class="empty-bag-mark">m.</span><h2>No orders just yet.</h2><p>Your next favourite might be a few clicks away.</p><a class="button button-dark" href="/products.html">Browse the collection <span aria-hidden="true">→</span></a></div>`;
    return;
  }
  target.innerHTML = `<div class="orders-list">${orders.map(order => `
    <article class="order-card" data-order-id="${escapeHtml(order.id)}">
      <div class="order-card-top"><div><p class="eyebrow">ORDER PLACED</p><span>${escapeHtml(new Date(order.createdAt).toLocaleString())}</span></div><div><p class="eyebrow">ORDER NUMBER</p><span class="order-number">${escapeHtml(order.id)}</span></div><div><p class="eyebrow">TOTAL</p><strong>${formatPrice(order.totalAmount)}</strong></div><span class="order-status status-${escapeHtml(String(order.status).toLowerCase())}">${escapeHtml(order.status)}</span></div>
      <div class="order-card-bottom"><span>${order.items?.length || 0} ${order.items?.length === 1 ? "piece" : "pieces"} in this order</span><div class="order-buttons"><button class="text-link-button" type="button" data-order-action="details">View details <span aria-hidden="true">↓</span></button>${["PENDING", "CONFIRMED"].includes(order.status) ? '<button class="text-link-button cancel-link" type="button" data-order-action="cancel">Cancel order</button>' : ""}</div></div>
    </article>`).join("")}</div>`;
}

async function initOrders() {
  const target = $("#orders-content");
  const placed = new URLSearchParams(window.location.search).get("placed");
  if (!state.token) {
    target.innerHTML = `<div class="empty-bag"><span class="empty-bag-mark">m.</span><h2>Sign in to see your orders.</h2><p>Your order history is saved to your account.</p><a class="button button-dark" href="${loginUrl()}">Sign in <span aria-hidden="true">→</span></a></div>`;
    return;
  }
  try {
    const orders = await api("/api/orders");
    renderOrders(orders || []);
    if (placed) announce("Your order was sent to the order service.");
  } catch (error) {
    if (error.status === 401) clearSession();
    target.innerHTML = `<div class="empty-state">We couldn’t load your orders: ${escapeHtml(error.message)} <a href="${loginUrl()}">Sign in again</a>.</div>`;
  }

  target.addEventListener("click", async event => {
    const button = event.target.closest("[data-order-action]");
    if (!button) return;
    const row = button.closest("[data-order-id]");
    const id = row.dataset.orderId;
    try {
      if (button.dataset.orderAction === "details") {
        const existing = row.querySelector(".order-detail-content");
        if (existing) {
          existing.remove();
          button.innerHTML = 'View details <span aria-hidden="true">↓</span>';
          return;
        }
        const order = await api(`/api/orders/${encodeURIComponent(id)}`);
        row.insertAdjacentHTML("beforeend", orderDetailsMarkup(order));
        button.innerHTML = 'Hide details <span aria-hidden="true">↑</span>';
      } else if (button.dataset.orderAction === "cancel") {
        if (!window.confirm("Cancel this order?")) return;
        await api(`/api/orders/${encodeURIComponent(id)}/cancel`, { method: "POST" });
        const orders = await api("/api/orders");
        renderOrders(orders || []);
        announce("Order cancellation requested.");
      }
    } catch (error) {
      announce(error.status === 401 ? "Please sign in again to manage orders." : error.message, "error");
    }
  });
}

function renderAccount() {
  const target = $("#account-content");
  if (!state.user) {
    target.innerHTML = `<div class="account-empty"><p class="eyebrow">WELCOME TO MORROW</p><h2>A good place to keep things.</h2><p>Sign in to see your profile and order history, or create an account to get started.</p><a class="button button-dark" href="${loginUrl("/account.html")}">Sign in or create account <span aria-hidden="true">→</span></a></div>`;
    return;
  }
  const initial = escapeHtml((state.user.name || state.user.email || "M").trim().charAt(0).toUpperCase());
  target.innerHTML = `
    <section class="account-card">
      <div class="account-profile"><span class="account-avatar">${initial}</span><div><p class="eyebrow">SIGNED IN AS</p><h2>${escapeHtml(state.user.name || "Morrow customer")}</h2><p>${escapeHtml(state.user.email || "")}</p></div><span class="role-pill">${escapeHtml(state.user.role || "USER")}</span></div>
      <div class="account-link-grid"><a href="/orders.html"><span class="account-link-number">01</span><span><strong>Your orders</strong><small>See order status and details</small></span><span aria-hidden="true">→</span></a><a href="/products.html"><span class="account-link-number">02</span><span><strong>Keep browsing</strong><small>Find another everyday favourite</small></span><span aria-hidden="true">→</span></a>${state.user.role === "ADMIN" ? '<a href="/admin.html"><span class="account-link-number">03</span><span><strong>Studio</strong><small>Manage products and inventory</small></span><span aria-hidden="true">→</span></a>' : ""}</div>
    </section>
    <p class="account-help">This demo account is managed by the User Service. Your password is never shown here.</p>`;
}

async function initAccount() {
  if (state.token) {
    try {
      await loadProfile();
    } catch (error) {
      if (error.status === 401) clearSession();
      else announce(`Account details could not be loaded: ${error.message}`, "error");
    }
  }
  renderAccount();
}

function setAdminMessage(html) {
  const message = $("#admin-access-message");
  message.innerHTML = html;
  message.hidden = false;
}

function renderAdminProducts(products) {
  $("#admin-products").innerHTML = products.length ? products.map(product => `
    <article class="admin-product" data-product-id="${escapeHtml(product.id)}">
      <img src="${escapeHtml(productImage(product))}" alt="" loading="lazy">
      <div class="admin-product-copy"><p class="product-category">${escapeHtml(product.category)}</p><h3>${escapeHtml(product.name)}</h3><span>${formatPrice(product.price)}</span><span class="admin-stock-value" aria-live="polite"></span></div>
      <div class="admin-product-actions"><button class="button button-outline button-small" type="button" data-admin-action="stock">Check stock</button><label>Set stock<input data-stock-quantity type="number" min="0" step="1" value="0"></label><button class="button button-outline button-small" type="button" data-admin-action="set-stock">Save stock</button><button class="button button-outline button-small" type="button" data-admin-action="edit">Edit</button><button class="button button-outline button-small danger-outline" type="button" data-admin-action="delete">Delete</button></div>
    </article>`).join("") : '<div class="empty-state">No products in the catalog yet. Add the first piece above.</div>';
}

async function initAdmin() {
  if (!state.token) {
    setAdminMessage(`The studio is for administrators. <a href="${loginUrl("/admin.html")}">Sign in to continue</a>.`);
    return;
  }
  try {
    await loadProfile();
  } catch (error) {
    if (error.status === 401) clearSession();
    setAdminMessage(`We couldn’t verify your account: ${escapeHtml(error.message)} <a href="${loginUrl("/admin.html")}">Sign in again</a>.`);
    return;
  }
  if (state.user?.role !== "ADMIN") {
    setAdminMessage("This area requires an ADMIN account. New registrations receive the standard USER role.");
    return;
  }
  $("#admin-workspace").hidden = false;
  $("#new-product-button").hidden = false;
  await loadAdminProducts();
  $("#reload-admin").addEventListener("click", loadAdminProducts);
  $("#new-product-button").addEventListener("click", () => {
    clearProductForm();
    $("#product-form").scrollIntoView({ behavior: "smooth", block: "center" });
    $("#product-form").elements.name.focus();
  });
  $("#clear-product-form").addEventListener("click", clearProductForm);
  $("#product-form").addEventListener("submit", saveProduct);
  $("#admin-products").addEventListener("click", handleAdminAction);
}

async function loadAdminProducts() {
  try {
    const products = await fetchProducts({ size: 100 });
    renderAdminProducts(products);
  } catch (error) {
    $("#admin-products").innerHTML = `<div class="empty-state">Catalog couldn’t be loaded: ${escapeHtml(error.message)}</div>`;
  }
}

function clearProductForm() {
  const form = $("#product-form");
  form.reset();
  form.elements.id.value = "";
  $("#product-form-title").textContent = "Add a new piece";
}

async function saveProduct(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form));
  const id = values.id;
  const body = {
    name: values.name,
    category: values.category,
    price: Number(values.price),
    description: values.description,
  };
  try {
    await api(id ? `/api/products/${encodeURIComponent(id)}` : "/api/products", {
      method: id ? "PUT" : "POST",
      body,
    });
    clearProductForm();
    await loadAdminProducts();
    announce(id ? "Piece updated in the catalog." : "Piece added to the catalog.");
  } catch (error) {
    announce(error.status === 403 ? "Product changes require an ADMIN account." : error.message, "error");
  }
}

async function handleAdminAction(event) {
  const button = event.target.closest("[data-admin-action]");
  if (!button) return;
  const row = button.closest("[data-product-id]");
  const id = row.dataset.productId;
  const product = state.products.find(item => String(item.id) === id);
  if (!product) {
    await loadAdminProducts();
    return;
  }
  try {
    if (button.dataset.adminAction === "edit") {
      const form = $("#product-form");
      form.elements.id.value = product.id;
      form.elements.name.value = product.name;
      form.elements.category.value = product.category;
      form.elements.price.value = product.price;
      form.elements.description.value = product.description || "";
      $("#product-form-title").textContent = "Edit this piece";
      form.scrollIntoView({ behavior: "smooth", block: "center" });
    } else if (button.dataset.adminAction === "delete") {
      if (!window.confirm(`Remove "${product.name}" from the catalog?`)) return;
      await api(`/api/products/${encodeURIComponent(id)}`, { method: "DELETE" });
      await loadAdminProducts();
      announce("Piece removed from the catalog.");
    } else if (button.dataset.adminAction === "stock") {
      const stock = await api(`/api/inventory/${encodeURIComponent(id)}`);
      row.querySelector(".admin-stock-value").textContent = `${stock.availableQuantity} available`;
    } else if (button.dataset.adminAction === "set-stock") {
      const quantity = Number(row.querySelector("[data-stock-quantity]").value);
      const stock = await api(`/api/inventory/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: { quantity },
      });
      row.querySelector(".admin-stock-value").textContent = `${stock.availableQuantity} available`;
      announce("Inventory updated.");
    }
  } catch (error) {
    announce(error.status === 403 ? "This operation requires an ADMIN account." : error.message, "error");
  }
}

async function runServiceChecks() {
  const checked = $("#services-checked");
  if (checked) checked.textContent = "Checking service connections…";
  const update = (service, stateName, label) => {
    const card = $(`[data-service="${service}"]`);
    if (!card) return;
    const badge = $(".service-state", card);
    badge.className = `service-state ${stateName}`;
    badge.textContent = label;
  };
  const markApiReachability = async (service, request) => {
    try {
      await request();
      update(service, "online", "Reachable");
    } catch (error) {
      update(service, error.status === 401 || error.status === 403 || error.status === 404 ? "online" : "offline",
        error.status === 401 || error.status === 403 ? "Reachable · restricted" : error.status === 404 ? "Reachable" : "Unavailable");
    }
  };

  const protectedChecks = state.token
    ? [
      markApiReachability("users", () => api("/api/users/me")),
      markApiReachability("orders", () => api("/api/orders")),
      (async () => {
        try {
          const products = await api("/api/products?page=0&size=1");
          const first = products.content?.[0];
          if (!first) {
            update("inventory", "checking", "No products");
            return;
          }
          await api(`/api/inventory/${encodeURIComponent(first.id)}`);
          update("inventory", "online", "Reachable");
        } catch (error) {
          update("inventory", error.status === 401 || error.status === 403 || error.status === 404 ? "online" : "offline",
            error.status === 401 || error.status === 403 ? "Reachable · restricted" : error.status === 404 ? "Reachable" : "Unavailable");
        }
      })(),
    ]
    : [
      Promise.resolve(update("users", "checking", "Sign in to check")),
      Promise.resolve(update("orders", "checking", "Sign in to check")),
      Promise.resolve(update("inventory", "checking", "Sign in to check")),
    ];

  await Promise.all([
    (async () => {
      try {
        const health = await api("/actuator/health");
        update("gateway", health.status === "UP" ? "online" : "offline", health.status || "Unavailable");
      } catch {
        update("gateway", "offline", "Unavailable");
      }
    })(),
    markApiReachability("products", () => api("/api/products?page=0&size=1")),
    ...protectedChecks,
  ]);
  if (checked) checked.textContent = `Last checked ${new Date().toLocaleTimeString()}`;
}

function initServices() {
  $("#refresh-services").addEventListener("click", runServiceChecks);
  runServiceChecks();
}

function setAuthMode(mode) {
  const register = mode === "register";
  $("#login-form").hidden = register;
  $("#register-form").hidden = !register;
  $$(".auth-tab").forEach(tab => tab.classList.toggle("active", tab.dataset.authMode === mode));
  $("#auth-title").innerHTML = register ? "Make yourself <em>at home.</em>" : "Welcome <em>back.</em>";
  $("#auth-subtitle").textContent = register
    ? "Create an account to keep your orders and details together."
    : "Sign in to see your orders and keep your favourites close.";
}

async function submitLogin(event) {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget));
  try {
    const auth = await api("/api/auth/login", { method: "POST", body: values });
    setSession(auth);
    window.location.assign(safeReturnTarget());
  } catch (error) {
    announce(error.message, "error");
  }
}

async function submitRegistration(event) {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget));
  try {
    await api("/api/auth/register", { method: "POST", body: values });
    const auth = await api("/api/auth/login", {
      method: "POST",
      body: { email: values.email, password: values.password },
    });
    setSession(auth);
    window.location.assign(safeReturnTarget());
  } catch (error) {
    announce(error.message, "error");
  }
}

function initLogin() {
  $$("[data-auth-mode]").forEach(button => button.addEventListener("click", () => setAuthMode(button.dataset.authMode)));
  $("#login-form").addEventListener("submit", submitLogin);
  $("#register-form").addEventListener("submit", submitRegistration);
  if (new URLSearchParams(window.location.search).get("mode") === "register") setAuthMode("register");
  if (state.user) window.location.replace(safeReturnTarget());
}

async function start() {
  renderShell();
  if (state.token) {
    try {
      await loadProfile();
    } catch (error) {
      if (error.status === 401) {
        clearSession();
      } else {
        console.error("Could not restore the signed-in profile.", error);
      }
    }
  }
  switch (pageName) {
    case "home": await initHome(); break;
    case "products": await initCatalog(); break;
    case "product": await initProduct(); break;
    case "login": initLogin(); break;
    case "cart": await initCart(); break;
    case "orders": await initOrders(); break;
    case "account": await initAccount(); break;
    case "admin": await initAdmin(); break;
    case "services": initServices(); break;
    default: break;
  }
}

start();
