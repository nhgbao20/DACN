let products = [];
let cart = loadCart();
let currentUser = null;
let isOrdering = false;
let currentOrderRequestId = sessionStorage.getItem('pendingOrderRequestId') || null;

// Biểu tượng tạm cho khung ảnh (theo category_id) khi chưa có ảnh thật
const categoryInfo = {
    1: { name: 'Chuột', icon: '🖱️' },
    2: { name: 'Bàn phím', icon: '⌨️' },
    3: { name: 'Tai nghe', icon: '🎧' },
    4: { name: 'USB', icon: '💾' }
};

function loadCart() {
    try {
        const raw = JSON.parse(localStorage.getItem('cart'));
        if (!Array.isArray(raw)) {
            return [];
        }
        return raw
            .filter(item => Number.isInteger(Number(item.id)) && Number(item.quantity) > 0)
            .map(item => ({
                id: Number(item.id),
                quantity: Number(item.quantity),
                name: item.name ? String(item.name) : '',
                price: Number(item.price) || 0
            }));
    } catch {
        return [];
    }
}

function saveCart() {
    const compact = cart.map(item => ({
        id: item.id,
        quantity: item.quantity
    }));
    localStorage.setItem('cart', JSON.stringify(compact));
}

function formatPrice(value) {
    return Number(value).toLocaleString('vi-VN') + 'đ';
}

// Tạo phần tử khung ảnh an toàn (không dùng innerHTML)
function createProductImageElement(product, onClick) {
    const imgBox = document.createElement('div');
    imgBox.className = 'product-img';
    if (onClick) {
        imgBox.addEventListener('click', onClick);
    }

    if (product.image_url) {
        const img = document.createElement('img');
        img.src = product.image_url;
        img.alt = product.name;
        imgBox.appendChild(img);
    } else {
        const info = categoryInfo[product.category_id];
        imgBox.textContent = info ? info.icon : '📦';
    }

    return imgBox;
}

// Thông báo nhỏ ở cuối màn hình
function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) {
        return;
    }
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 1800);
}

// Đọc phản hồi JSON và kiểm tra response.ok
async function fetchJson(url, options = {}) {
    const response = await fetch(url, {
        credentials: 'same-origin',
        ...options
    });

    let data = null;
    try {
        data = await response.json();
    } catch {
        data = null;
    }

    if (!response.ok) {
        const message = (data && data.message) || `Yêu cầu thất bại (mã ${response.status}).`;
        const error = new Error(message);
        error.status = response.status;
        error.data = data;
        throw error;
    }

    return data;
}


// =========================
// HIỂN THỊ DANH SÁCH SẢN PHẨM
// =========================

function renderProductStatus(message, isError = false) {
    const productContainer = document.getElementById('product-list');
    if (!productContainer) {
        return;
    }
    productContainer.replaceChildren();
    const p = document.createElement('p');
    p.textContent = message;
    if (isError) {
        p.style.color = 'var(--danger)';
    }
    productContainer.appendChild(p);
}

function displayProducts(productList) {
    const productContainer = document.getElementById('product-list');
    if (!productContainer) {
        return;
    }

    productContainer.replaceChildren();

    if (productList.length === 0) {
        renderProductStatus('Không tìm thấy sản phẩm.');
        return;
    }

    productList.forEach(product => {
        const info = categoryInfo[product.category_id];
        const lowStock = product.stock <= 5;

        const card = document.createElement('div');
        card.className = 'product';

        const imgBox = createProductImageElement(product, () => showProductDetail(product.id));
        card.appendChild(imgBox);

        const body = document.createElement('div');
        body.className = 'product-body';

        if (info) {
            const tag = document.createElement('span');
            tag.className = 'tag';
            tag.textContent = info.name;
            body.appendChild(tag);
        }

        const title = document.createElement('h3');
        title.textContent = product.name;
        body.appendChild(title);

        const desc = document.createElement('p');
        desc.className = 'desc';
        desc.textContent = product.description || '';
        body.appendChild(desc);

        const price = document.createElement('div');
        price.className = 'price';
        price.textContent = formatPrice(product.price);
        body.appendChild(price);

        const stock = document.createElement('p');
        stock.className = lowStock ? 'stock low' : 'stock';
        stock.textContent = product.stock > 0 ? `Còn lại: ${product.stock}` : 'Hết hàng';
        body.appendChild(stock);

        const actions = document.createElement('div');
        actions.className = 'actions';

        const detailBtn = document.createElement('button');
        detailBtn.type = 'button';
        detailBtn.className = 'btn btn-outline';
        detailBtn.textContent = 'Xem chi tiết';
        detailBtn.addEventListener('click', () => showProductDetail(product.id));

        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'btn';
        addBtn.textContent = product.stock > 0 ? 'Thêm vào giỏ' : 'Hết hàng';
        addBtn.disabled = product.stock <= 0;
        addBtn.addEventListener('click', () => addToCart(product.id));

        actions.appendChild(detailBtn);
        actions.appendChild(addBtn);
        body.appendChild(actions);

        card.appendChild(body);
        productContainer.appendChild(card);
    });
}


// =========================
// LẤY DANH SÁCH SẢN PHẨM
// =========================

function syncCartWithProducts() {
    if (products.length === 0) {
        return;
    }

    const productMap = new Map(products.map(p => [p.id, p]));
    cart = cart
        .filter(item => productMap.has(item.id))
        .map(item => {
            const prod = productMap.get(item.id);
            return {
                id: prod.id,
                name: prod.name,
                price: Number(prod.price),
                quantity: item.quantity
            };
        });

    displayCart();
}

async function loadProducts() {
    const productContainer = document.getElementById('product-list');
    if (!productContainer) {
        return;
    }

    renderProductStatus('Đang tải danh sách sản phẩm...');

    try {
        const data = await fetchJson('/api/products');
        products = Array.isArray(data) ? data : [];
        syncCartWithProducts();
        filterProducts();
    } catch (error) {
        console.error('Lỗi khi lấy sản phẩm:', error);
        renderProductStatus(error.message || 'Không thể tải danh sách sản phẩm. Vui lòng thử lại.', true);
    }
}


// =========================
// TÌM KIẾM + LỌC SẢN PHẨM
// =========================

const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search');
const categoryFilter = document.getElementById('category-filter');

function filterProducts() {
    if (!searchInput || !categoryFilter) {
        displayProducts(products);
        return;
    }

    const keyword = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;

    const filteredProducts = products.filter(product => {
        const matchName = product.name.toLowerCase().includes(keyword);
        const matchCategory =
            category === 'all' ||
            String(product.category_id) === category;

        return matchName && matchCategory;
    });

    displayProducts(filteredProducts);
}

if (searchInput) {
    searchInput.addEventListener('input', filterProducts);
}

if (clearSearchBtn) {
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        filterProducts();
        searchInput.focus();
    });
}

if (categoryFilter) {
    categoryFilter.addEventListener('change', filterProducts);
}


// =========================
// HIỂN THỊ CHI TIẾT SẢN PHẨM
// =========================

function showProductDetail(productId) {
    const product = products.find(item => item.id === productId);
    const detail = document.getElementById('product-detail');

    if (!product || !detail) {
        return;
    }

    detail.replaceChildren();

    const wrapper = document.createElement('div');
    wrapper.className = 'product-detail';

    wrapper.appendChild(createProductImageElement(product));

    const content = document.createElement('div');
    const info = categoryInfo[product.category_id];

    if (info) {
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = info.name;
        content.appendChild(tag);
    }

    const title = document.createElement('h2');
    title.textContent = product.name;
    content.appendChild(title);

    const desc = document.createElement('p');
    desc.textContent = product.description || '';
    content.appendChild(desc);

    const price = document.createElement('div');
    price.className = 'price';
    price.textContent = formatPrice(product.price);
    content.appendChild(price);

    const stock = document.createElement('p');
    stock.className = 'stock';
    stock.textContent = product.stock > 0 ? `Số lượng còn lại: ${product.stock}` : 'Hết hàng';
    content.appendChild(stock);

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn';
    addBtn.textContent = product.stock > 0 ? 'Thêm vào giỏ hàng' : 'Hết hàng';
    addBtn.disabled = product.stock <= 0;
    addBtn.addEventListener('click', () => addToCart(product.id));
    content.appendChild(addBtn);

    wrapper.appendChild(content);
    detail.appendChild(wrapper);

    detail.scrollIntoView({
        behavior: 'smooth'
    });
}


// =========================
// THÊM SẢN PHẨM VÀO GIỎ
// =========================

function addToCart(productId) {
    const product = products.find(item => item.id === productId);
    if (!product) {
        return;
    }

    if (product.stock <= 0) {
        showToast('Sản phẩm hiện đã hết hàng');
        return;
    }

    const existingProduct = cart.find(item => item.id === productId);

    if (existingProduct) {
        if (existingProduct.quantity >= product.stock) {
            showToast(`Chỉ còn ${product.stock} sản phẩm trong kho`);
            return;
        }
        existingProduct.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            quantity: 1
        });
    }

    displayCart();
    showToast('Đã thêm vào giỏ hàng');
}


// =========================
// TĂNG / GIẢM / XÓA
// =========================

function increaseQuantity(productId) {
    const item = cart.find(entry => entry.id === productId);
    if (!item) {
        return;
    }

    const product = products.find(entry => entry.id === productId);
    if (product && item.quantity >= product.stock) {
        showToast(`Chỉ còn ${product.stock} sản phẩm trong kho`);
        return;
    }

    item.quantity++;
    displayCart();
}

function decreaseQuantity(productId) {
    const item = cart.find(entry => entry.id === productId);
    if (!item) {
        return;
    }

    if (item.quantity > 1) {
        item.quantity--;
        displayCart();
    } else {
        removeFromCart(productId);
    }
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    displayCart();
}


// =========================
// HIỂN THỊ GIỎ HÀNG
// =========================

function displayCart() {
    saveCart();

    const cartCount = document.getElementById('cart-count');
    if (cartCount) {
        cartCount.textContent = String(
            cart.reduce((sum, item) => sum + item.quantity, 0)
        );
    }

    const cartSection = document.getElementById('cart');
    const cartItemsContainer = document.getElementById('cart-items');
    if (!cartSection || !cartItemsContainer) {
        return;
    }

    // Chỉ làm mới danh sách giỏ hàng, không xóa form giao hàng bên ngoài.
    cartItemsContainer.replaceChildren();

    const heading = document.createElement('h2');
    heading.textContent = 'Giỏ hàng';
    cartItemsContainer.appendChild(heading);

    if (cart.length === 0) {
        const orderForm = document.getElementById('order-form');
        if (orderForm) orderForm.remove();
        const emptyText = document.createElement('p');
        emptyText.textContent = 'Giỏ hàng của bạn đang trống.';
        cartItemsContainer.appendChild(emptyText);
        return;
    }

    let total = 0;

    cart.forEach(item => {
        const product = products.find(p => p.id === item.id);
        const itemName = product ? product.name : (item.name || `Sản phẩm #${item.id}`);
        const itemPrice = product ? Number(product.price) : Number(item.price || 0);
        const itemTotal = itemPrice * item.quantity;
        total += itemTotal;

        const row = document.createElement('div');
        row.className = 'cart-item';

        const infoDiv = document.createElement('div');
        const h3 = document.createElement('h3');
        h3.textContent = itemName;
        const priceP = document.createElement('p');
        priceP.textContent = `Giá: ${formatPrice(itemPrice)}`;
        infoDiv.appendChild(h3);
        infoDiv.appendChild(priceP);

        const qtyDiv = document.createElement('div');
        qtyDiv.className = 'qty';

        const decBtn = document.createElement('button');
        decBtn.type = 'button';
        decBtn.textContent = '-';
        decBtn.addEventListener('click', () => decreaseQuantity(item.id));

        const qtySpan = document.createElement('span');
        qtySpan.textContent = String(item.quantity);

        const incBtn = document.createElement('button');
        incBtn.type = 'button';
        incBtn.textContent = '+';
        incBtn.addEventListener('click', () => increaseQuantity(item.id));

        qtyDiv.appendChild(decBtn);
        qtyDiv.appendChild(qtySpan);
        qtyDiv.appendChild(incBtn);

        const totalP = document.createElement('p');
        totalP.className = 'total';
        totalP.textContent = formatPrice(itemTotal);

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'btn-remove';
        removeBtn.textContent = 'Xóa';
        removeBtn.addEventListener('click', () => removeFromCart(item.id));

        row.appendChild(infoDiv);
        row.appendChild(qtyDiv);
        row.appendChild(totalP);
        row.appendChild(removeBtn);

        cartItemsContainer.appendChild(row);
    });

    const summary = document.createElement('div');
    summary.className = 'cart-summary';

    const totalHeading = document.createElement('h3');
    totalHeading.textContent = 'Tổng tiền: ';
    const totalSpan = document.createElement('span');
    totalSpan.textContent = formatPrice(total);
    totalHeading.appendChild(totalSpan);

    const orderBtn = document.createElement('button');
    orderBtn.type = 'button';
    orderBtn.className = 'btn';
    orderBtn.textContent = 'Đặt hàng';
    orderBtn.addEventListener('click', showOrderForm);

    summary.appendChild(totalHeading);
    summary.appendChild(orderBtn);
    cartItemsContainer.appendChild(summary);
}


// =========================
// HIỂN THỊ FORM ĐẶT HÀNG
// =========================

function showOrderForm() {
    const cartSection = document.getElementById('cart');
    if (!cartSection || document.getElementById('order-form')) {
        return;
    }

    const formBox = document.createElement('div');
    formBox.id = 'order-form';

    const title = document.createElement('h3');
    title.textContent = 'Thông tin đặt hàng';
    formBox.appendChild(title);

    const phoneInput = document.createElement('input');
    phoneInput.type = 'text';
    phoneInput.id = 'order-phone';
    phoneInput.placeholder = 'Số điện thoại';
    if (currentUser && currentUser.phone) {
        phoneInput.value = currentUser.phone;
    }
    formBox.appendChild(phoneInput);

    const addressInput = document.createElement('input');
    addressInput.type = 'text';
    addressInput.id = 'order-address';
    addressInput.placeholder = 'Địa chỉ nhận hàng';
    if (currentUser && currentUser.address) {
        addressInput.value = currentUser.address;
    }
    formBox.appendChild(addressInput);

    const orderMsg = document.createElement('p');
    orderMsg.id = 'order-message';
    orderMsg.style.marginBottom = '10px';
    formBox.appendChild(orderMsg);

    const submitBtn = document.createElement('button');
    submitBtn.type = 'button';
    submitBtn.className = 'btn';
    submitBtn.textContent = 'Xác nhận đặt hàng';
    submitBtn.addEventListener('click', placeOrder);
    formBox.appendChild(submitBtn);

    cartSection.appendChild(formBox);

    formBox.scrollIntoView({
        behavior: 'smooth'
    });
}


// =========================
// ĐĂNG KÝ TÀI KHOẢN
// =========================

const registerForm = document.getElementById('register-form');

if (registerForm) {
    registerForm.addEventListener('submit', async function (event) {
        event.preventDefault();

        const fullName = document.getElementById('full-name').value.trim();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const phone = document.getElementById('phone').value.trim();
        const address = document.getElementById('address').value.trim();
        const message = document.getElementById('register-message');

        if (message) {
            message.textContent = 'Đang xử lý đăng ký...';
            message.style.color = 'var(--primary)';
        }

        try {
            const data = await fetchJson('/api/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    full_name: fullName,
                    email: email,
                    password: password,
                    phone: phone,
                    address: address
                })
            });

            if (message) {
                message.textContent = data.message;
            }

            registerForm.reset();
            alert('Đăng ký tài khoản thành công!');
            window.location.href = 'login.html';
        } catch (error) {
            console.error('Lỗi đăng ký:', error);
            if (message) {
                message.textContent = error.message || 'Đăng ký thất bại.';
                message.style.color = 'var(--danger)';
            }
        }
    });
}


// =========================
// ĐĂNG NHẬP
// =========================

const loginForm = document.getElementById('login-form');

if (loginForm) {
    loginForm.addEventListener('submit', async function (event) {
        event.preventDefault();

        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const message = document.getElementById('login-message');

        if (message) {
            message.textContent = 'Đang đăng nhập...';
            message.style.color = 'var(--primary)';
        }

        try {
            const data = await fetchJson('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            if (message) {
                message.textContent = data.message;
            }

            currentUser = data.user;
            alert('Đăng nhập thành công!');
            window.location.href = 'index.html';
        } catch (error) {
            console.error('Lỗi đăng nhập:', error);
            if (message) {
                message.textContent = error.message || 'Đăng nhập thất bại.';
                message.style.color = 'var(--danger)';
            }
        }
    });
}


// =========================
// ĐẶT HÀNG
// =========================

async function placeOrder() {
    if (isOrdering) return;

    const phoneInput = document.getElementById('order-phone');
    const addressInput = document.getElementById('order-address');
    const orderMessage = document.getElementById('order-message');

    if (!phoneInput || !addressInput) {
        return;
    }

    const phone = phoneInput.value.trim();
    const address = addressInput.value.trim();

    if (!phone || !address) {
        if (orderMessage) {
            orderMessage.textContent = 'Vui lòng nhập số điện thoại và địa chỉ nhận hàng.';
            orderMessage.style.color = 'var(--danger)';
        }
        return;
    }

    if (!currentUser) {
        alert('Vui lòng đăng nhập trước khi đặt hàng.');
        window.location.href = 'login.html';
        return;
    }

    if (!currentOrderRequestId) {
        currentOrderRequestId = (typeof crypto !== 'undefined' && crypto.randomUUID)
            ? crypto.randomUUID()
            : `order-${Date.now()}-${Math.random().toString(16).slice(2)}`;
        sessionStorage.setItem('pendingOrderRequestId', currentOrderRequestId);
    }

    isOrdering = true;
    const submitBtn = document.querySelector('#order-form button');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Đang xử lý...';
    }

    if (orderMessage) {
        orderMessage.textContent = 'Đang gửi đơn hàng...';
        orderMessage.style.color = 'var(--primary)';
    }

    try {
        const data = await fetchJson('/api/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                phone: phone,
                shipping_address: address,
                request_id: currentOrderRequestId,
                items: cart.map(item => ({
                    product_id: item.id,
                    quantity: item.quantity
                }))
            })
        });

        alert(`${data.message} Mã đơn hàng: #${data.order_id} - Tổng tiền: ${formatPrice(data.total_amount)}`);
        cart = [];
        currentOrderRequestId = null;
        sessionStorage.removeItem('pendingOrderRequestId');
        const orderForm = document.getElementById('order-form');
        if (orderForm) orderForm.remove();
        displayCart();
        await loadProducts();
    } catch (error) {
        console.error('Lỗi đặt hàng:', error);
        if (orderMessage) {
            orderMessage.textContent = error.message || 'Không thể đặt hàng. Vui lòng thử lại.';
            orderMessage.style.color = 'var(--danger)';
        }
        if (error.status === 401) {
            currentUser = null;
            renderAccountMenu();
        }
    } finally {
        isOrdering = false;
        if (submitBtn && submitBtn.isConnected) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Xác nhận đặt hàng';
        }
    }
}


// =========================
// HIỂN THỊ TRẠNG THÁI TÀI KHOẢN (THEO SESSION SERVER)
// =========================

function renderAccountMenu() {
    const accountMenu = document.getElementById('account-menu');
    if (!accountMenu) {
        return;
    }

    accountMenu.replaceChildren();

    if (currentUser) {
        const logoutLink = document.createElement('a');
        logoutLink.href = '#';
        logoutLink.textContent = `👤 ${currentUser.full_name} (Đăng xuất)`;
        logoutLink.addEventListener('click', (event) => {
            event.preventDefault();
            logout();
        });
        accountMenu.appendChild(logoutLink);
    } else {
        const loginLink = document.createElement('a');
        loginLink.href = 'login.html';
        loginLink.textContent = 'Đăng nhập';
        accountMenu.appendChild(loginLink);
    }
}

async function updateAccountMenu() {
    try {
        const data = await fetchJson('/api/me', { cache: 'no-store' });
        currentUser = data.user;
    } catch {
        currentUser = null;
    }
    renderAccountMenu();
}


// =========================
// ĐĂNG XUẤT
// =========================

async function logout() {
    try {
        const data = await fetchJson('/api/logout', { method: 'POST' });
        currentUser = null;
        renderAccountMenu();
        alert(data.message || 'Đã đăng xuất tài khoản.');
    } catch (error) {
        console.error('Lỗi đăng xuất:', error);
        alert(error.message || 'Đăng xuất thất bại. Vui lòng thử lại.');
    }
}


// =========================
// KHỞI TẠO KHI MỞ TRANG
// =========================

updateAccountMenu();
displayCart();
loadProducts();
window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        updateAccountMenu();
    }
});
