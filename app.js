/* =====================================
   SAANVI - Storefront Application
   ===================================== */

const STORE = {
  whatsappNumber: "91XXXXXXXXXX"
};

const DEFAULT_PRODUCTS = window.SAANVI_PRODUCTS || [];
const cats = window.SAANVI_CATEGORIES || [];

const CUSTOM_KEY = "saanvi_products_custom";

let cart = JSON.parse(localStorage.getItem("saanvi_cart_v2") || "[]");
let wishlist = JSON.parse(localStorage.getItem("saanvi_wishlist_v1") || "[]");

function getAllProducts() {
  let custom = [];

  try {
    custom = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]");
  } catch (e) {
    custom = [];
  }

  const products = [...DEFAULT_PRODUCTS];

  custom.forEach(item => {
    const index = products.findIndex(p => p.id === item.id);

    if (index >= 0) {
      products[index] = item;
    } else {
      products.unshift(item);
    }
  });

  return products;
}

let data = getAllProducts();

const money = n =>
  "₹" + Number(n || 0).toLocaleString("en-IN");

function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function productImage(p) {
  if (p.image) {
    return `<img src="${safeText(p.image)}"
      alt="${safeText(p.name)}"
      style="width:100%;height:100%;object-fit:cover">`;
  }

  return `<span>${safeText(p.emoji || "🛍️")}</span>`;
}

/* Categories */

function buildCats() {
  const el = document.getElementById("catgrid");
  if (!el) return;

  el.innerHTML = cats.map(c => `
    <div class="category" onclick="filterCat('${safeText(c[0])}')">
      <div class="catpic">${c[1]}</div>
      <strong>${safeText(c[0])}</strong>
    </div>
  `).join("");
}

function filterCat(category) {
  const search = document.getElementById("search");

  if (search) search.value = category;

  document.getElementById("trending")
    ?.scrollIntoView({ behavior: "smooth" });

  renderProducts();
}

/* Product Listing */

function renderProducts() {
  data = getAllProducts();

  const el = document.getElementById("products");
  if (!el) return;

  const query = (
    document.getElementById("search")?.value || ""
  ).toLowerCase();

  const items = data.filter(p =>
    `${p.name} ${p.category} ${p.description || ""}`
      .toLowerCase()
      .includes(query)
  );

  el.innerHTML = items.map(p => `
    <article class="product">

      <a href="product.html?id=${encodeURIComponent(p.id)}"
         style="color:inherit;text-decoration:none">

        <div class="prodimg">
          ${productImage(p)}
        </div>

      </a>

      <div class="prodinfo">

        <div class="prodcat">
          ${safeText(p.category)}
        </div>

        <h3>
          <a href="product.html?id=${encodeURIComponent(p.id)}"
             style="color:inherit;text-decoration:none">
            ${safeText(p.name)}
          </a>
        </h3>

        <div style="font-size:12px;color:#888">
          ${safeText(p.description || "")}
        </div>

        <div class="price">
          ${money(p.price)}
        </div>

        <div style="display:flex;gap:7px">
          <button class="add" onclick="add('${safeText(p.id)}')">
            ADD TO CART
          </button>

          <button class="add"
            style="width:44px;flex:none"
            onclick="toggleWish('${safeText(p.id)}')">
            ♡
          </button>
        </div>

      </div>
    </article>
  `).join("") || "<p>No products found.</p>";
}

/* Cart */

function save() {
  localStorage.setItem("saanvi_cart_v2", JSON.stringify(cart));

  const count = document.getElementById("count");

  if (count) {
    count.textContent = cart.reduce(
      (sum, item) => sum + item.qty, 0
    );
  }
}

function add(id) {
  const product = data.find(p => String(p.id) === String(id));

  if (!product) {
    toast("Product not found");
    return;
  }

  const item = cart.find(x => String(x.id) === String(id));

  if (item) {
    item.qty++;
  } else {
    cart.push({ id: product.id, qty: 1 });
  }

  save();
  toast("Added to cart");
}

function openCart() {
  drawCart();

  document.getElementById("drawer")?.classList.add("open");
  document.getElementById("overlay")?.classList.add("show");
}

function closeCart() {
  document.getElementById("drawer")?.classList.remove("open");
  document.getElementById("overlay")?.classList.remove("show");
}

function drawCart() {
  data = getAllProducts();

  const el = document.getElementById("cartbody");
  if (!el) return;

  el.innerHTML = cart.length
    ? cart.map(item => {
        const p = data.find(
          x => String(x.id) === String(item.id)
        );

        if (!p) return "";

        return `
          <div class="cartrow">

            <div class="cartemoji">
              ${p.image
                ? `<img src="${safeText(p.image)}"
                    style="width:100%;height:100%;object-fit:cover">`
                : safeText(p.emoji || "🛍️")}
            </div>

            <div>
              <h4>${safeText(p.name)}</h4>
              <small>${money(p.price)}</small>

              <div class="qty">
                <button onclick="qty('${safeText(p.id)}',-1)">−</button>
                ${item.qty}
                <button onclick="qty('${safeText(p.id)}',1)">+</button>
              </div>
            </div>

            <b>${money(p.price * item.qty)}</b>

          </div>
        `;
      }).join("")
    : '<p style="text-align:center;color:#888;padding:30px">Your cart is empty.</p>';

  const subtotal = document.getElementById("subtotal");

  if (subtotal) {
    subtotal.textContent = money(
      cart.reduce((sum, item) => {
        const p = data.find(
          x => String(x.id) === String(item.id)
        );

        return sum + (p ? p.price * item.qty : 0);
      }, 0)
    );
  }
}

function qty(id, amount) {
  const item = cart.find(
    x => String(x.id) === String(id)
  );

  if (!item) return;

  item.qty += amount;

  if (item.qty <= 0) {
    cart = cart.filter(
      x => String(x.id) !== String(id)
    );
  }

  save();
  drawCart();
}

function checkout() {
  if (!cart.length) {
    toast("Your cart is empty");
    return;
  }

  location.href = "checkout.html";
}

/* Wishlist */

function toggleWish(id) {
  const exists = wishlist.some(
    x => String(x) === String(id)
  );

  if (exists) {
    wishlist = wishlist.filter(
      x => String(x) !== String(id)
    );
  } else {
    const p = data.find(
      x => String(x.id) === String(id)
    );

    if (!p) return;

    wishlist.push(p.id);
  }

  localStorage.setItem(
    "saanvi_wishlist_v1",
    JSON.stringify(wishlist)
  );

  const count = document.getElementById("wishcount");

  if (count) count.textContent = wishlist.length;

  toast(exists ? "Removed from wishlist" : "Added to wishlist");
}

function openWishlist() {
  drawWishlist();

  document.getElementById("wishdrawer")?.classList.add("open");
  document.getElementById("wishoverlay")?.classList.add("show");
}

function closeWishlist() {
  document.getElementById("wishdrawer")?.classList.remove("open");
  document.getElementById("wishoverlay")?.classList.remove("show");
}

function drawWishlist() {
  data = getAllProducts();

  const el = document.getElementById("wishbody");
  if (!el) return;

  el.innerHTML = wishlist.length
    ? wishlist.map(id => {
        const p = data.find(
          x => String(x.id) === String(id)
        );

        if (!p) return "";

        return `
          <div class="cartrow">

            <div class="cartemoji">
              ${p.image
                ? `<img src="${safeText(p.image)}"
                    style="width:100%;height:100%;object-fit:cover">`
                : safeText(p.emoji || "🛍️")}
            </div>

            <div>
              <h4>${safeText(p.name)}</h4>
              <small>${money(p.price)}</small>

              <div class="qty">
                <button onclick="add('${safeText(p.id)}')">
                  Add to cart
                </button>

                <button onclick="toggleWish('${safeText(p.id)}');drawWishlist()">
                  Remove
                </button>
              </div>
            </div>

          </div>
        `;
      }).join("")
    : '<p style="text-align:center;color:#888;padding:30px">Your wishlist is empty.</p>';
}

/* Product Details */

function renderProductDetail() {
  const root = document.getElementById("productDetail");
  if (!root) return;

  data = getAllProducts();

  const id = new URLSearchParams(location.search).get("id");

  const p = data.find(
    x => String(x.id) === String(id)
  );

  if (!p) {
    root.innerHTML = "<p>Product not found.</p>";
    return;
  }

  root.innerHTML = `
    <div class="panel-card"
      style="display:grid;grid-template-columns:1fr 1fr;gap:25px">

      <div class="prodimg"
        style="height:300px;font-size:100px">
        ${productImage(p)}
      </div>

      <div>
        <div class="prodcat">
          ${safeText(p.category)}
        </div>

        <h1 class="page-title">
          ${safeText(p.name)}
        </h1>

        <p>${safeText(p.description || "")}</p>

        <h2>${money(p.price)}</h2>

        <button class="primary-btn"
          onclick="add('${safeText(p.id)}')">
          ADD TO CART
        </button>

        <p class="muted">
          Availability and delivery will be confirmed by the store.
        </p>
      </div>

    </div>
  `;
}

/* Notifications */

function toast(message) {
  let el = document.getElementById("toast");

  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    document.body.appendChild(el);
  }

  el.textContent = message;
  el.style.display = "block";

  clearTimeout(window.saanviToastTimer);

  window.saanviToastTimer = setTimeout(() => {
    el.style.display = "none";
  }, 2400);
}

/* Policy Popup */

function policy(title, message) {
  const a = document.getElementById("ptitle");
  const b = document.getElementById("ptext");
  const modal = document.getElementById("policymodal");

  if (a && b && modal) {
    a.textContent = title;
    b.textContent = message;
    modal.classList.add("show");
  }
}

/* Order Enquiry */

function sendOrder(event) {
  event.preventDefault();

  if (!cart.length) {
    toast("Your cart is empty");
    return;
  }

  const orders = JSON.parse(
    localStorage.getItem("saanvi_order_enquiries") || "[]"
  );

  const total = cart.reduce((sum, item) => {
    const p = data.find(
      x => String(x.id) === String(item.id)
    );

    return sum + (p ? p.price * item.qty : 0);
  }, 0);

  const order = {
    id: Date.now(),
    name: document.getElementById("name").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    address: document.getElementById("address").value.trim(),
    products: cart,
    total,
    status: "Pending",
    date: new Date().toISOString()
  };

  orders.push(order);

  localStorage.setItem(
    "saanvi_order_enquiries",
    JSON.stringify(orders)
  );

  cart = [];
  save();

  document.getElementById("modal")?.classList.remove("show");

  toast("Order request saved on this device");
}

/* Start Application */

function init() {
  data = getAllProducts();

  buildCats();
  renderProducts();
  save();

  const wishCount = document.getElementById("wishcount");

  if (wishCount) {
    wishCount.textContent = wishlist.length;
  }

  const year = document.getElementById("year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  renderProductDetail();
}

document.addEventListener("DOMContentLoaded", init);
