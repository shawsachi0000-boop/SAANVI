
/* =========================================
   SAANVI ADMIN PANEL - FINAL VERSION
   ========================================= */

const PRODUCT_KEY = "saanvi_products_custom";
const DELETED_KEY = "saanvi_deleted_products";
const ORDER_KEY = "saanvi_order_enquiries";
const ADMIN_SESSION = "saanvi_admin_preview";

let selectedProductImage = "";
let isSaving = false;

/* ---------- STORAGE ---------- */

function readStorage(key, fallback = []) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return Array.isArray(value) ? value : fallback;
    } catch (error) {
        return fallback;
    }
}

function getProducts() {
    const saved = readStorage(PRODUCT_KEY, null);
    if (saved !== null) return saved;

    return Array.isArray(window.SAANVI_PRODUCTS)
        ? window.SAANVI_PRODUCTS
        : [];
}

function putProducts(products) {
    localStorage.setItem(PRODUCT_KEY, JSON.stringify(products));
}

function getDeletedProducts() {
    return readStorage(DELETED_KEY);
}

function putDeletedProducts(products) {
    localStorage.setItem(DELETED_KEY, JSON.stringify(products));
}

function getOrders() {
    return readStorage(ORDER_KEY);
}

/* ---------- HELPERS ---------- */

function getElement(id) {
    return document.getElementById(id);
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function money(value) {
    return "₹" + Number(value || 0).toLocaleString("en-IN");
}

/* ---------- LOGIN / LOGOUT ---------- */

function adminLogin() {
    const email = getElement("adminEmail");
    const password = getElement("adminPassword");

    if (!email || !password) return;

    if (!email.value.trim() || !password.value.trim()) {
        alert("Please enter email and password.");
        return;
    }

    // Demo login only. This is NOT secure authentication.
    sessionStorage.setItem(ADMIN_SESSION, "1");
    loadAdmin();
}

function loadAdmin() {
    if (getElement("loginPanel")) {
        getElement("loginPanel").hidden = true;
    }

    if (getElement("dashboard")) {
        getElement("dashboard").hidden = false;
    }

    renderAdmin();
}

function adminLogout() {
    sessionStorage.removeItem(ADMIN_SESSION);
    location.reload();
}

/* ---------- TABS ---------- */

function showAdminTab(id, button) {
    const tabs = {
        overview: "overview",
        products: "productsTab",
        orders: "ordersTab"
    };

    Object.values(tabs).forEach(tabId => {
        const element = getElement(tabId);
        if (element) element.hidden = true;
    });

    const target = getElement(tabs[id]);
    if (target) target.hidden = false;

    document.querySelectorAll(".admin-tabs button").forEach(btn => {
        btn.classList.remove("active");
    });

    if (button) button.classList.add("active");

    if (id === "products") renderAdmin();
    if (id === "orders") renderAdmin();
}

/* ---------- DASHBOARD ---------- */

function renderAdmin() {
    const products = getProducts();
    const deleted = getDeletedProducts();
    const orders = getOrders();

    if (getElement("statProducts")) {
        getElement("statProducts").textContent = products.length;
    }

    if (getElement("statOrders")) {
        getElement("statOrders").textContent = orders.length;
    }

    if (getElement("statRevenue")) {
        const revenue = orders.reduce(
            (total, order) => total + Number(order.total || 0),
            0
        );
        getElement("statRevenue").textContent = money(revenue);
    }

    renderProducts();
    renderOrders();

    const deletedCount = getElement("statDeleted");
    if (deletedCount) deletedCount.textContent = deleted.length;
}

/* ---------- PRODUCT LIST ---------- */

function renderProducts() {
    const container = getElement("adminProducts");
    if (!container) return;

    const products = getProducts();

    if (!products.length) {
        container.innerHTML =
            '<tr><td colspan="5">No products found.</td></tr>';
        return;
    }

    container.innerHTML = products.map(product => `
        <tr>
            <td>
                ${product.image
                    ? `<img src="${product.image}" alt="Product"
                        style="width:55px;height:55px;object-fit:cover;border-radius:8px">`
                    : escapeHtml(product.emoji || "🛍️")}
            </td>
            <td>${escapeHtml(product.name)}</td>
            <td>${escapeHtml(product.category)}</td>
            <td>${money(product.price)}</td>
            <td>
                <button type="button"
                    onclick="editProduct('${String(product.id)}')">
                    Edit
                </button>
                <button type="button"
                    onclick="deleteProduct('${String(product.id)}')">
                    Delete
                </button>
            </td>
        </tr>
    `).join("");
}

/* ---------- PRODUCT IMAGE ---------- */

function compressImage(file) {
    return new Promise((resolve, reject) => {
        if (!file || !file.type.startsWith("image/")) {
            reject(new Error("Please select a valid image."));
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            const image = new Image();

            image.onload = () => {
                const maxSize = 850;
                const scale = Math.min(
                    1,
                    maxSize / Math.max(image.width, image.height)
                );

                const canvas = document.createElement("canvas");
                canvas.width = Math.round(image.width * scale);
                canvas.height = Math.round(image.height * scale);

                const context = canvas.getContext("2d");
                context.drawImage(
                    image, 0, 0, canvas.width, canvas.height
                );

                resolve(canvas.toDataURL("image/jpeg", 0.65));
            };

            image.onerror = () => reject(new Error("Image could not load."));
            image.src = reader.result;
        };

        reader.onerror = () => reject(new Error("Image could not be read."));
        reader.readAsDataURL(file);
    });
}

async function handleProductImage(fileInput) {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;

    try {
        selectedProductImage = await compressImage(file);

        if (getElement("imagePreview")) {
            getElement("imagePreview").src = selectedProductImage;
        }

        if (getElement("imagePreviewWrap")) {
            getElement("imagePreviewWrap").hidden = false;
        }
    } catch (error) {
        alert(error.message);
        fileInput.value = "";
    }
}

function removeProductImage() {
    selectedProductImage = "";

    if (getElement("pImage")) getElement("pImage").value = "";

    if (getElement("imagePreviewWrap")) {
        getElement("imagePreviewWrap").hidden = true;
    }

    if (getElement("imagePreview")) {
        getElement("imagePreview").src = "";
    }
}

/* ---------- RESET PRODUCT FORM ---------- */

function resetProductForm() {
    const form = getElement("productForm");
    if (form) form.reset();

    if (getElement("editId")) {
        getElement("editId").value = "";
    }

    removeProductImage();
}

/* ---------- ADD / UPDATE PRODUCT ---------- */

function saveProduct(event) {
    if (event) event.preventDefault();

    if (isSaving) return;

    const name = getElement("pName");
    const category = getElement("pCategory");
    const price = getElement("pPrice");
    const emoji = getElement("pEmoji");
    const description = getElement("pDesc");
    const editId = getElement("editId");

    if (!name || !category || !price) {
        alert("Product form fields are missing. Check admin.html.");
        return;
    }

    const productName = name.value.trim();
    const productCategory = category.value.trim();
    const productPrice = Number(price.value);

    if (!productName || !productCategory || !price.value.trim()) {
        alert("Please fill all required product fields.");
        return;
    }

    if (!Number.isFinite(productPrice) || productPrice < 0) {
        alert("Please enter a valid product price.");
        return;
    }

    const products = getProducts();
    const existingId = editId ? editId.value : "";
    const productId = existingId || String(Date.now());

    const product = {
        id: productId,
        name: productName,
        category: productCategory,
        price: productPrice,
        emoji: emoji && emoji.value ? emoji.value : "🛍️",
        description: description ? description.value.trim() : "",
        image: selectedProductImage
    };

    const index = products.findIndex(
        item => String(item.id) === String(productId)
    );

    if (index >= 0) {
        products[index] = product;
    } else {
        products.unshift(product);
    }

    isSaving = true;

    try {
        putProducts(products);

        resetProductForm();
        renderAdmin();

        alert(index >= 0
            ? "Product updated successfully!"
            : "Product added successfully!");

    } catch (error) {
        alert("Storage is full. Please use a smaller product image.");
    } finally {
        isSaving = false;
    }
}

/* ---------- EDIT PRODUCT ---------- */

function editProduct(id) {
    const product = getProducts().find(
        item => String(item.id) === String(id)
    );

    if (!product) {
        alert("Product not found.");
        return;
    }

    getElement("editId").value = product.id;
    getElement("pName").value = product.name || "";
    getElement("pCategory").value = product.category || "";
    getElement("pPrice").value = product.price || "";
    getElement("pEmoji").value = product.emoji || "🛍️";
    getElement("pDesc").value = product.description || "";

    selectedProductImage = product.image || "";

    if (selectedProductImage) {
        getElement("imagePreview").src = selectedProductImage;
        getElement("imagePreviewWrap").hidden = false;
    } else {
        getElement("imagePreviewWrap").hidden = true;
    }

    showAdminTab(
        "products",
        document.querySelectorAll(".admin-tabs button")[1]
    );

    window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- DELETE PRODUCT ---------- */

function deleteProduct(id) {
    if (!confirm("Move this product to Recently Deleted?")) return;

    const products = getProducts();
    const product = products.find(
        item => String(item.id) === String(id)
    );

    if (!product) return;

    const remaining = products.filter(
        item => String(item.id) !== String(id)
    );

    const deleted = getDeletedProducts();
    deleted.unshift(product);

    try {
        putProducts(remaining);
        putDeletedProducts(deleted);
        renderAdmin();
        alert("Product moved to Recently Deleted.");
    } catch (error) {
        alert("Could not delete product. Storage may be full.");
    }
}

/* ---------- RESTORE PRODUCT ---------- */

function restoreProduct(id) {
    const deleted = getDeletedProducts();

    const product = deleted.find(
        item => String(item.id) === String(id)
    );

    if (!product) return;

    const products = getProducts();

    products.unshift(product);

    putProducts(products);
    putDeletedProducts(
        deleted.filter(item => String(item.id) !== String(id))
    );

    renderAdmin();
    renderDeletedProducts();

    alert("Product restored successfully!");
}

function permanentlyDeleteProduct(id) {
    if (!confirm("Permanently delete this product?")) return;

    const deleted = getDeletedProducts().filter(
        item => String(item.id) !== String(id)
    );

    putDeletedProducts(deleted);
    renderDeletedProducts();

    alert("Product permanently deleted.");
}

function renderDeletedProducts() {
    const container = getElement("deletedProducts");
    if (!container) return;

    const deleted = getDeletedProducts();

    if (!deleted.length) {
        container.innerHTML = "<p>No deleted products.</p>";
        return;
    }

    container.innerHTML = deleted.map(product => `
        <div class="deleted-product">
            <strong>${escapeHtml(product.name)}</strong>
            <button type="button"
                onclick="restoreProduct('${String(product.id)}')">
                Restore
            </button>
            <button type="button"
                onclick="permanentlyDeleteProduct('${String(product.id)}')">
                Delete Permanently
            </button>
        </div>
    `).join("");
}

/* ---------- ORDERS ---------- */

function renderOrders() {
    const container = getElement("adminOrders");
    if (!container) return;

    const orders = getOrders();

    if (!orders.length) {
        container.innerHTML = "<p>No orders found.</p>";
        return;
    }

    container.innerHTML = orders.map(order => `
        <div class="admin-order">
            <h4>${escapeHtml(order.name || "Customer")}</h4>
            <p>Order ID: ${escapeHtml(order.id || "N/A")}</p>
            <p>Total: ${money(order.total)}</p>
            <p>Status: ${escapeHtml(order.status || "Pending")}</p>

            <select
                onchange="changeOrderStatus('${String(order.id)}', this.value)">
                <option value="Pending" ${order.status === "Pending" ? "selected" : ""}>Pending</option>
                <option value="Confirmed" ${order.status === "Confirmed" ? "selected" : ""}>Confirmed</option>
                <option value="Processing" ${order.status === "Processing" ? "selected" : ""}>Processing</option>
                <option value="Shipped" ${order.status === "Shipped" ? "selected" : ""}>Shipped</option>
                <option value="Delivered" ${order.status === "Delivered" ? "selected" : ""}>Delivered</option>
                <option value="Cancelled" ${order.status === "Cancelled" ? "selected" : ""}>Cancelled</option>
            </select>
        </div>
    `).join("");
}

function changeOrderStatus(id, status) {
    const orders = getOrders();

    const order = orders.find(
        item => String(item.id) === String(id)
    );

    if (!order) return;

    order.status = status;

    localStorage.setItem(ORDER_KEY, JSON.stringify(orders));

    renderOrders();
    renderAdmin();
}

/* ---------- SEARCH ---------- */

function searchProducts(query) {
    const container = getElement("adminProducts");
    if (!container) return;

    const search = String(query || "").toLowerCase();

    const products = getProducts().filter(product =>
        String(product.name || "").toLowerCase().includes(search) ||
        String(product.category || "").toLowerCase().includes(search)
    );

    if (!products.length) {
        container.innerHTML =
            '<tr><td colspan="5">No matching products.</td></tr>';
        return;
    }

    container.innerHTML = products.map(product => `
        <tr>
            <td>${product.image
                ? `<img src="${product.image}" style="width:55px;height:55px;object-fit:cover">`
                : escapeHtml(product.emoji || "🛍️")}</td>
            <td>${escapeHtml(product.name)}</td>
            <td>${escapeHtml(product.category)}</td>
            <td>${money(product.price)}</td>
            <td>
                <button type="button" onclick="editProduct('${String(product.id)}')">Edit</button>
                <button type="button" onclick="deleteProduct('${String(product.id)}')">Delete</button>
            </td>
        </tr>
    `).join("");
}

/* ---------- INITIALIZE ---------- */

function initializeAdmin() {
    const form = getElement("productForm");

    if (form) {
        form.addEventListener("submit", saveProduct);
    }

    const fileInput = getElement("pImage");

    if (fileInput) {
        fileInput.addEventListener("change", () => {
            handleProductImage(fileInput);
        });
    }

    const searchInput = getElement("productSearch");

    if (searchInput) {
        searchInput.addEventListener("input", () => {
            searchProducts(searchInput.value);
        });
    }

    if (sessionStorage.getItem(ADMIN_SESSION) === "1") {
        loadAdmin();
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeAdmin);
} else {
    initializeAdmin();
}
