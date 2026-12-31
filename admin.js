
/* =========================================
   SAANVI ADMIN PANEL
   Supabase Authentication + Order Management
   Product Management preserved
   ========================================= */

const PRODUCT_KEY = "saanvi_products_custom";
const DELETED_KEY = "saanvi_deleted_products";
const ADMIN_UID = "9564c967-dce3-4ac5-8176-ae69fa8d0e03";

let selectedProductImage = "";
let isSaving = false;
let adminSupabase = null;
let adminOrders = [];
let orderLoading = false;

/* ---------- SUPABASE ---------- */

function getSupabase() {
    if (!window.supabase ||
        !window.SAANVI_SUPABASE_URL ||
        !window.SAANVI_SUPABASE_KEY) {
        throw new Error("Supabase configuration is missing.");
    }

    if (!adminSupabase) {
        adminSupabase = window.supabase.createClient(
            window.SAANVI_SUPABASE_URL,
            window.SAANVI_SUPABASE_KEY
        );
    }

    return adminSupabase;
}

/* ---------- STORAGE: PRODUCTS ---------- */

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

function showMessage(message) {
    alert(message);
}

function formatDate(value) {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleString("en-IN");
}

/* ---------- AUTHENTICATION ---------- */

async function adminLogin() {
    const email = getElement("adminEmail");
    const password = getElement("adminPassword");

    if (!email || !password) return;

    if (!email.value.trim() || !password.value) {
        showMessage("Please enter email and password.");
        return;
    }

    try {
        const client = getSupabase();

        const { data, error } = await client.auth.signInWithPassword({
            email: email.value.trim(),
            password: password.value
        });

        if (error) throw error;

        if (!data.user || data.user.id !== ADMIN_UID) {
            await client.auth.signOut();
            showMessage("Access denied. This account is not the SAANVI admin.");
            return;
        }

        password.value = "";
        await loadAdmin();

    } catch (error) {
        console.error("Admin login error:", error);
        showMessage("Login failed: " + (error.message || "Please try again."));
    }
}

async function checkAdminSession() {
    try {
        const client = getSupabase();

        const { data, error } = await client.auth.getSession();

        if (error) throw error;

        const user = data.session?.user;

        if (user && user.id === ADMIN_UID) {
            await loadAdmin();
        } else {
            if (user) await client.auth.signOut();
            showLogin();
        }

    } catch (error) {
        console.error("Session check failed:", error);
        showLogin();
    }
}

function showLogin() {
    if (getElement("loginPanel")) {
        getElement("loginPanel").hidden = false;
    }

    if (getElement("dashboard")) {
        getElement("dashboard").hidden = true;
    }
}

async function loadAdmin() {
    if (getElement("loginPanel")) {
        getElement("loginPanel").hidden = true;
    }

    if (getElement("dashboard")) {
        getElement("dashboard").hidden = false;
    }

    await refreshOrders();
    renderAdmin();
}

async function adminLogout() {
    try {
        const client = getSupabase();
        const { error } = await client.auth.signOut();

        if (error) throw error;

        location.reload();

    } catch (error) {
        showMessage("Logout failed: " + error.message);
    }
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

    if (id === "orders") {
        refreshOrders();
    }

    if (id === "products") {
        renderProducts();
    }

    renderStats();
}

/* ---------- SUPABASE ORDERS ---------- */

async function refreshOrders() {
    if (orderLoading) return;

    orderLoading = true;

    const container = getElement("adminOrders");

    if (container) {
        container.innerHTML = "<p>Loading customer orders...</p>";
    }

    try {
        const client = getSupabase();

        const { data, error } = await client
            .from("orders")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) throw error;

        adminOrders = Array.isArray(data) ? data : [];

        renderStats();
        renderOrders();

    } catch (error) {
        console.error("Order loading error:", error);

        if (container) {
            container.innerHTML =
                "<p>Could not load orders: " +
                escapeHtml(error.message) +
                "</p>";
        }

    } finally {
        orderLoading = false;
    }
}

function renderStats() {
    const products = getProducts();

    if (getElement("statProducts")) {
        getElement("statProducts").textContent = products.length;
    }

    if (getElement("statOrders")) {
        getElement("statOrders").textContent = adminOrders.length;
    }

    if (getElement("statRevenue")) {
        const revenue = adminOrders
            .filter(order => order.status !== "Cancelled")
            .reduce(
                (sum, order) => sum + Number(order.total || 0),
                0
            );

        getElement("statRevenue").textContent = money(revenue);
    }
}

function renderAdmin() {
    renderStats();
    renderProducts();
    renderOrders();
}

/* ---------- ORDER DISPLAY ---------- */

function renderOrders() {
    const container = getElement("adminOrders");

    if (!container) return;

    if (!adminOrders.length) {
        container.innerHTML = "<p>No customer orders found.</p>";
        return;
    }

    const statuses = [
        "Pending",
        "Confirmed",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled"
    ];

    container.innerHTML = adminOrders.map(order => {
        const orderProducts = Array.isArray(order.products)
            ? order.products
            : [];

        const productHtml = orderProducts.map(product => `
            <li>
                ${escapeHtml(product.name || "Product")}
                × ${Number(product.quantity || 1)}
                — ${money(Number(product.price || 0) *
                    Number(product.quantity || 1))}
            </li>
        `).join("");

        const options = statuses.map(status => `
            <option value="${status}"
                ${order.status === status ? "selected" : ""}>
                ${status}
            </option>
        `).join("");

        return `
            <div class="admin-order"
                style="border:1px solid #eee;padding:16px;margin:12px 0;border-radius:10px">

                <h3>Order #${escapeHtml(order.id)}</h3>

                <p>
                    <strong>Customer:</strong>
                    ${escapeHtml(order.customer_name || "Customer")}
                </p>

                <p>
                    <strong>Phone:</strong>
                    ${escapeHtml(order.phone || "Not provided")}
                </p>

                <p>
                    <strong>Address:</strong>
                    ${escapeHtml(order.address || "Not provided")}
                </p>

                <p>
                    <strong>Products:</strong>
                </p>

                <ul>${productHtml || "<li>Product details unavailable</li>"}</ul>

                <p>
                    <strong>Total:</strong>
                    ${money(order.total)}
                </p>

                <p>
                    <strong>Order date:</strong>
                    ${escapeHtml(formatDate(order.created_at))}
                </p>

                <label><strong>Order Status</strong></label>

                <select
                    class="admin-field"
                    onchange="changeOrderStatus(${Number(order.id)}, this.value)">
                    ${options}
                </select>

            </div>
        `;
    }).join("");
}

/* ---------- UPDATE ORDER STATUS ---------- */

async function changeOrderStatus(id, status) {
    const allowedStatuses = [
        "Pending",
        "Confirmed",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled"
    ];

    if (!allowedStatuses.includes(status)) {
        showMessage("Invalid order status.");
        return;
    }

    try {
        const client = getSupabase();

        const { data, error } = await client
            .from("orders")
            .update({ status: status })
            .eq("id", id)
            .select("id,status")
            .single();

        if (error) throw error;

        const order = adminOrders.find(
            item => String(item.id) === String(data.id)
        );

        if (order) {
            order.status = data.status;
        }

        renderOrders();
        renderStats();

        showMessage("Order status updated successfully.");

    } catch (error) {
        console.error("Status update error:", error);

        showMessage(
            "Could not update order status: " +
            (error.message || "Please try again.")
        );

        await refreshOrders();
    }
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
                    image,
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );

                resolve(canvas.toDataURL("image/jpeg", 0.65));
            };

            image.onerror = () => {
                reject(new Error("Image could not load."));
            };

            image.src = reader.result;
        };

        reader.onerror = () => {
            reject(new Error("Image could not be read."));
        };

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
        showMessage(error.message);
        fileInput.value = "";
    }
}

function removeProductImage() {
    selectedProductImage = "";

    if (getElement("pImage")) {
        getElement("pImage").value = "";
    }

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
        showMessage("Product form fields are missing.");
        return;
    }

    const productName = name.value.trim();
    const productCategory = category.value.trim();
    const productPrice = Number(price.value);

    if (!productName || !productCategory || !price.value.trim()) {
        showMessage("Please fill all required product fields.");
        return;
    }

    if (!Number.isFinite(productPrice) || productPrice < 0) {
        showMessage("Please enter a valid product price.");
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

        showMessage(
            index >= 0
                ? "Product updated successfully!"
                : "Product added successfully!"
        );

    } catch (error) {
        showMessage("Storage is full. Please use a smaller image.");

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
        showMessage("Product not found.");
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

        showMessage("Product moved to Recently Deleted.");

    } catch (error) {
        showMessage("Could not delete product. Storage may be full.");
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

    showMessage("Product restored successfully!");
}

function permanentlyDeleteProduct(id) {
    if (!confirm("Permanently delete this product?")) return;

    const deleted = getDeletedProducts().filter(
        item => String(item.id) !== String(id)
    );

    putDeletedProducts(deleted);

    renderDeletedProducts();

    showMessage("Product permanently deleted.");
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

/* ---------- PRODUCT SEARCH ---------- */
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
            <td>
                ${product.image
                    ? `<img src="${product.image}"
                        style="width:55px;height:55px;object-fit:cover">`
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

    checkAdminSession();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeAdmin);
} else {
    initializeAdmin();
}

