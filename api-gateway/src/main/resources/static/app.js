const state = {
  token: sessionStorage.getItem("commerce-token"),
  user: null,
  products: [],
  orders: [],
};

const money = new Intl.NumberFormat(undefined, { style: "currency", currency: "INR" });
const productList = document.querySelector("#product-list");
const ordersList = document.querySelector("#orders-list");
const notice = document.querySelector("#notice");
let noticeTimer;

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
  clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.classList.toggle("error", type === "error");
  notice.hidden = false;
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 5000);
}

function setService(id, stateName, label) {
  const badge = document.querySelector(`#status-${id}`);
  if (!badge) return;
  badge.className = `status-badge status-${stateName}`;
  badge.textContent = label;
}

function updateAccount() {
  const signedIn = Boolean(state.token && state.user);
  document.querySelector("#account-forms").hidden = signedIn;
  document.querySelector("#account-details").hidden = !signedIn;
  document.querySelector("#logout-button").hidden = !signedIn;
  document.querySelector("#session-label").textContent = signedIn
    ? `${state.user.name || state.user.email} · ${state.user.role}`
    : "Guest session";

  if (signedIn) {
    document.querySelector("#account-avatar").textContent = (state.user.name || state.user.email || "?")
      .trim().charAt(0).toUpperCase();
    document.querySelector("#account-name").textContent = state.user.name || "Signed in";
    document.querySelector("#account-email").textContent = state.user.email || "";
    document.querySelector("#account-role").textContent = state.user.role || "USER";
    document.querySelector("#product-editor").hidden = state.user.role !== "ADMIN";
  } else {
    document.querySelector("#product-editor").hidden = true;
  }
}

function renderProducts() {
  if (!state.products.length) {
    productList.innerHTML = '<div class="empty-state">No products found. Try a different search.</div>';
    return;
  }
  const isAdmin = state.user?.role === "ADMIN";
  const canOrder = Boolean(state.token);
  productList.innerHTML = state.products.map(product => `
    <article class="product-card" data-product-id="${escapeHtml(product.id)}">
      <div class="product-main">
        <div class="product-info">
          <span class="product-category">${escapeHtml(product.category)}</span>
          <h3>${escapeHtml(product.name)}</h3>
          <p class="product-description">${escapeHtml(product.description || "No description")}</p>
        </div>
        <span class="product-price">${money.format(Number(product.price))}</span>
      </div>
      <div class="product-controls">
        <label>Order qty
          <input class="order-quantity" type="number" min="0" max="100" step="1" value="0" ${canOrder ? "" : "disabled"}>
        </label>
        <button class="button button-quiet button-small" type="button" data-action="check-stock">Check stock</button>
        ${isAdmin ? `<label class="stock-input">Set stock
          <input class="stock-quantity" type="number" min="0" step="1" value="0">
        </label>
        <button class="button button-quiet button-small" type="button" data-action="set-stock">Save stock</button>` : ""}
        <span class="stock-value" aria-live="polite">Stock not checked</span>
        <div class="product-actions">
          <button class="button button-quiet button-small" type="button" data-action="product-details">Details</button>
          ${isAdmin ? `
          <button class="button button-quiet button-small" type="button" data-action="edit-product">Edit</button>
          <button class="button button-danger button-small" type="button" data-action="delete-product">Delete</button>` : ""}
        </div>
      </div>
      <div class="product-details" hidden></div>
    </article>
  `).join("");
}

async function loadProducts(query = document.querySelector("#product-search").value.trim()) {
  const params = new URLSearchParams({ page: "0", size: "50" });
  if (query) params.set("q", query);
  const category = document.querySelector("#category-filter").value.trim();
  if (category) params.set("category", category);
  const page = await api(`/api/products?${params}`);
  state.products = page.content || [];
  renderProducts();
  setService("products", "up", "UP");
  return state.products;
}

function orderDetailsMarkup(order) {
  const items = (order.items || []).map(item =>
    `${escapeHtml(item.quantity)} × ${escapeHtml(item.productName)} (${money.format(Number(item.lineTotal))})`
  ).join("<br>");
  return `<div class="order-details">${items || "No line items"}${order.failureReason ? `<br>Reason: ${escapeHtml(order.failureReason)}` : ""}</div>`;
}

function renderOrders() {
  if (!state.token) {
    ordersList.innerHTML = '<div class="empty-state">Sign in to view and manage your orders.</div>';
    return;
  }
  if (!state.orders.length) {
    ordersList.innerHTML = '<div class="empty-state">No orders yet. Select products above to place your first order.</div>';
    return;
  }
  ordersList.innerHTML = state.orders.map(order => `
    <article class="order-row" data-order-id="${escapeHtml(order.id)}">
      <div><strong class="order-id">${escapeHtml(order.id)}</strong><div class="order-meta">${escapeHtml(new Date(order.createdAt).toLocaleString())} · ${order.items?.length || 0} item(s)</div></div>
      <span class="role-badge">${escapeHtml(order.status)}</span>
      <span class="order-total">${money.format(Number(order.totalAmount))}</span>
      <div class="order-buttons">
        <button class="button button-quiet button-small" type="button" data-action="order-details">Details</button>
        ${["PENDING", "CONFIRMED"].includes(order.status) ? `<button class="button button-danger button-small" type="button" data-action="cancel-order">Cancel</button>` : ""}
      </div>
    </article>
  `).join("");
}

async function loadOrders() {
  if (!state.token) {
    state.orders = [];
    renderOrders();
    setService("orders", "locked", "SIGN IN");
    return;
  }
  state.orders = await api("/api/orders");
  renderOrders();
  setService("orders", "up", "UP");
}

async function loadProfile() {
  if (!state.token) {
    state.user = null;
    updateAccount();
    setService("users", "locked", "SIGN IN");
    return;
  }
  const profile = await api("/api/users/me");
  state.user = { ...(state.user || {}), ...profile };
  updateAccount();
  setService("users", "up", "UP");
}

async function checkGateway() {
  try {
    const health = await api("/actuator/health");
    setService("gateway", health.status === "UP" ? "up" : "down", health.status || "DOWN");
  } catch {
    setService("gateway", "down", "DOWN");
  }
}

async function checkInventory() {
  if (!state.token) {
    setService("inventory", "locked", "SIGN IN");
    return;
  }
  if (!state.products.length) {
    setService("inventory", "waiting", "NO PRODUCTS");
    return;
  }
  try {
    await api(`/api/inventory/${encodeURIComponent(state.products[0].id)}`);
    setService("inventory", "up", "UP");
  } catch (error) {
    if (error.status === 403) {
      setService("inventory", "locked", "ADMIN ONLY");
    } else if (error.status === 401) {
      setService("inventory", "locked", "SIGN IN");
    } else {
      setService("inventory", "down", "DOWN");
    }
  }
}

async function refreshAll() {
  document.querySelector("#last-checked").textContent = "Refreshing…";
  await Promise.all([checkGateway(), loadProducts().catch(error => {
    setService("products", "down", "DOWN");
    productList.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
  })]);
  await Promise.all([
    loadProfile().catch(error => {
      setService("users", "down", error.status === 401 ? "TOKEN EXPIRED" : "DOWN");
      if (error.status === 401) announce("Your session expired. Please sign in again.", "error");
    }),
    checkInventory(),
    loadOrders().catch(error => {
      setService("orders", "down", error.status === 401 ? "TOKEN EXPIRED" : "DOWN");
    }),
  ]);
  document.querySelector("#last-checked").textContent = `Checked ${new Date().toLocaleTimeString()}`;
}

function setLoggedIn(auth) {
  state.token = auth.token;
  state.user = auth.user;
  sessionStorage.setItem("commerce-token", auth.token);
  updateAccount();
}

function clearSession() {
  state.token = null;
  state.user = null;
  sessionStorage.removeItem("commerce-token");
  updateAccount();
  renderProducts();
  state.orders = [];
  renderOrders();
  setService("users", "locked", "SIGN IN");
  setService("inventory", "locked", "SIGN IN");
  setService("orders", "locked", "SIGN IN");
}

document.querySelectorAll("[data-auth-mode]").forEach(button => {
  button.addEventListener("click", () => {
    const register = button.dataset.authMode === "register";
    document.querySelector("#login-form").hidden = register;
    document.querySelector("#register-form").hidden = !register;
    document.querySelectorAll(".auth-tab").forEach(tab => tab.classList.toggle("active", tab === button));
  });
});

document.querySelector("#login-form").addEventListener("submit", async event => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget));
  try {
    const auth = await api("/api/auth/login", { method: "POST", body: values });
    setLoggedIn(auth);
    await refreshAll();
    announce(`Signed in as ${auth.user.email}.`);
  } catch (error) {
    announce(error.message, "error");
  }
});

document.querySelector("#register-form").addEventListener("submit", async event => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget));
  try {
    await api("/api/auth/register", { method: "POST", body: values });
    const auth = await api("/api/auth/login", {
      method: "POST",
      body: { email: values.email, password: values.password },
    });
    setLoggedIn(auth);
    await refreshAll();
    announce("Account created and signed in.");
  } catch (error) {
    announce(error.message, "error");
  }
});

document.querySelector("#logout-button").addEventListener("click", () => {
  clearSession();
  announce("Signed out.");
});

document.querySelector("#refresh-button").addEventListener("click", refreshAll);
document.querySelector("#load-orders-button").addEventListener("click", async () => {
  try {
    await loadOrders();
  } catch (error) {
    announce(error.message, "error");
  }
});

document.querySelector("#search-form").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    await loadProducts();
  } catch (error) {
    announce(error.message, "error");
  }
});

document.querySelector("#product-list").addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const card = button.closest(".product-card");
  const product = state.products.find(item => item.id === card.dataset.productId);
  if (!product) return;

  try {
    if (button.dataset.action === "product-details") {
      const details = card.querySelector(".product-details");
      if (!details.hidden) {
        details.hidden = true;
        return;
      }
      const result = await api(`/api/products/${encodeURIComponent(product.id)}`);
      details.innerHTML = `Product ID: ${escapeHtml(result.id)}<br>Created: ${escapeHtml(new Date(result.createdAt).toLocaleString())}<br>Updated: ${escapeHtml(new Date(result.updatedAt).toLocaleString())}`;
      details.hidden = false;
    } else if (button.dataset.action === "check-stock") {
      const stock = await api(`/api/inventory/${encodeURIComponent(product.id)}`);
      card.querySelector(".stock-value").textContent = `${stock.availableQuantity} available`;
      setService("inventory", "up", "UP");
    } else if (button.dataset.action === "set-stock") {
      const quantity = Number(card.querySelector(".stock-quantity").value);
      const stock = await api(`/api/inventory/${encodeURIComponent(product.id)}`, {
        method: "PUT",
        body: { quantity },
      });
      card.querySelector(".stock-value").textContent = `${stock.availableQuantity} available`;
      setService("inventory", "up", "UP");
      announce("Inventory updated.");
    } else if (button.dataset.action === "edit-product") {
      const form = document.querySelector("#product-form");
      form.elements.id.value = product.id;
      form.elements.name.value = product.name;
      form.elements.category.value = product.category;
      form.elements.price.value = product.price;
      form.elements.description.value = product.description || "";
      document.querySelector("#product-editor").open = true;
      form.scrollIntoView({ behavior: "smooth", block: "center" });
    } else if (button.dataset.action === "delete-product") {
      if (!window.confirm(`Delete "${product.name}"?`)) return;
      await api(`/api/products/${encodeURIComponent(product.id)}`, { method: "DELETE" });
      await loadProducts();
      announce("Product deleted.");
    }
  } catch (error) {
    if (error.status === 401) {
      announce(button.dataset.action === "check-stock"
        ? "Sign in to check inventory."
        : "Sign in before changing products or inventory.", "error");
    } else if (error.status === 403) {
      announce(button.dataset.action.includes("product")
        ? "Product changes require an ADMIN account."
        : "Inventory access requires an ADMIN account.", "error");
    }
    else announce(error.message, "error");
  }
});

document.querySelector("#product-form").addEventListener("submit", async event => {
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
    form.reset();
    form.elements.id.value = "";
    await loadProducts();
    announce(id ? "Product updated." : "Product created.");
  } catch (error) {
    if (error.status === 401) announce("Sign in before changing products.", "error");
    else if (error.status === 403) announce("Product changes require an ADMIN account.", "error");
    else announce(error.message, "error");
  }
});

document.querySelector("#clear-product-form").addEventListener("click", () => {
  const form = document.querySelector("#product-form");
  form.reset();
  form.elements.id.value = "";
});

document.querySelector("#create-order-button").addEventListener("click", async () => {
  if (!state.token) {
    announce("Sign in before placing an order.", "error");
    return;
  }
  const items = [...document.querySelectorAll(".product-card")].map(card => ({
    productId: card.dataset.productId,
    quantity: Number(card.querySelector(".order-quantity").value),
  })).filter(item => item.quantity > 0);
  if (!items.length) {
    announce("Choose at least one product quantity first.", "error");
    return;
  }
  try {
    await api("/api/orders", { method: "POST", body: { items } });
    document.querySelectorAll(".order-quantity").forEach(input => { input.value = 0; });
    await Promise.all([loadOrders(), loadProducts()]);
    announce("Order submitted.");
  } catch (error) {
    announce(error.status === 401 ? "Sign in before managing orders." : error.message, "error");
  }
});

ordersList.addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const row = button.closest(".order-row");
  const id = row.dataset.orderId;
  try {
    if (button.dataset.action === "order-details") {
      const order = await api(`/api/orders/${encodeURIComponent(id)}`);
      row.querySelector(".order-details")?.remove();
      row.insertAdjacentHTML("beforeend", orderDetailsMarkup(order));
    } else if (button.dataset.action === "cancel-order") {
      await api(`/api/orders/${encodeURIComponent(id)}/cancel`, { method: "POST" });
      await loadOrders();
      announce("Order cancelled.");
    }
  } catch (error) {
    announce(error.status === 401 ? "Sign in before managing orders." : error.message, "error");
  }
});

async function start() {
  updateAccount();
  if (state.token) {
    try {
      await loadProfile();
    } catch {
      clearSession();
    }
  }
  await refreshAll();
}

start();
