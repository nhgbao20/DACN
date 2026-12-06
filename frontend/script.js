let products = [];
let cart = loadCart();

function loadCart() {
    try {
        return JSON.parse(localStorage.getItem('cart')) || [];
    } catch {
        return [];
    }
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

// Biểu tượng tạm cho khung ảnh (theo category_id), sau này có ảnh thật thì dùng product.image
const categoryInfo = {
    1: { name: 'Chuột', icon: '🖱️' },
    2: { name: 'Bàn phím', icon: '⌨️' },
    3: { name: 'Tai nghe', icon: '🎧' },
    4: { name: 'USB', icon: '💾' }
};

function formatPrice(value) {
    return Number(value).toLocaleString('vi-VN') + 'đ';
}

// Trả về nội dung khung ảnh: ảnh thật nếu có, không thì icon
function productImage(product) {
    if (product.image_url) {
        return `<img src="${product.image_url}" alt="${product.name}">`;
    }
    const info = categoryInfo[product.category_id];
    return info ? info.icon : '📦';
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


// =========================
// HIỂN THỊ DANH SÁCH SẢN PHẨM
// =========================

function displayProducts(productList) {
    const productContainer = document.getElementById('product-list');

    if (!productContainer) {
        return;
    }

    productContainer.innerHTML = '';

    if (productList.length === 0) {
        productContainer.innerHTML = '<p>Không tìm thấy sản phẩm.</p>';
        return;
    }

    productList.forEach(product => {
        const info = categoryInfo[product.category_id];
        const lowStock = product.stock <= 5;

        productContainer.innerHTML += `
            <div class="product">
                <div class="product-img" onclick="showProductDetail(${product.id})">
                    ${productImage(product)}
                </div>

                <div class="product-body">
                    ${info ? `<span class="tag">${info.name}</span>` : ''}
                    <h3>${product.name}</h3>
                    <p class="desc">${product.description}</p>
                    <div class="price">${formatPrice(product.price)}</div>
                    <p class="stock ${lowStock ? 'low' : ''}">Còn lại: ${product.stock}</p>

                    <div class="actions">
                        <button class="btn btn-outline" onclick="showProductDetail(${product.id})">
                            Xem chi tiết
                        </button>
                        <button class="btn" onclick="addToCart(${product.id})">
                            Thêm vào giỏ
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
}


// =========================
// LẤY DANH SÁCH SẢN PHẨM
// =========================

const productContainer = document.getElementById('product-list');

if (productContainer) {
    fetch('/api/products')
        .then(response => response.json())
        .then(data => {
            products = data;
            displayProducts(products);
        })
        .catch(error => {
            console.error('Lỗi khi lấy sản phẩm:', error);
        });
}


// =========================
// TÌM KIẾM + LỌC SẢN PHẨM
// =========================

const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search');
const categoryFilter = document.getElementById('category-filter');

function filterProducts() {
    if (!searchInput || !categoryFilter) {
        return;
    }

    const keyword = searchInput.value.toLowerCase();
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

    if (!product) {
        return;
    }

    const detail = document.getElementById('product-detail');

    if (!detail) {
        return;
    }

    const info = categoryInfo[product.category_id];

    detail.innerHTML = `
        <div class="product-detail">
            <div class="product-img">${productImage(product)}</div>

            <div>
                ${info ? `<span class="tag">${info.name}</span>` : ''}
                <h2>${product.name}</h2>
                <p>${product.description}</p>
                <div class="price">${formatPrice(product.price)}</div>
                <p class="stock">Số lượng còn lại: ${product.stock}</p>

                <button class="btn" onclick="addToCart(${product.id})">
                    Thêm vào giỏ hàng
                </button>
            </div>
        </div>
    `;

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

    const existingProduct = cart.find(item => item.id === productId);

    if (existingProduct) {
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
    const item = cart.find(item => item.id === productId);

    if (item) {
        item.quantity++;
        displayCart();
    }
}

function decreaseQuantity(productId) {
    const item = cart.find(item => item.id === productId);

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

    // Cập nhật số lượng trên menu
    const cartCount = document.getElementById('cart-count');

    if (cartCount) {
        cartCount.textContent =
            cart.reduce((sum, item) => sum + item.quantity, 0);
    }

    const cartSection = document.getElementById('cart');

    if (!cartSection) {
        return;
    }

    if (cart.length === 0) {
        cartSection.innerHTML = `
            <h2>Giỏ hàng</h2>
            <p>Giỏ hàng của bạn đang trống.</p>
        `;
        return;
    }

    let total = 0;

    let html = `<h2>Giỏ hàng</h2>`;

    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;

        total += itemTotal;

        html += `
            <div class="cart-item">
                <div>
                    <h3>${item.name}</h3>
                    <p>Giá: ${formatPrice(item.price)}</p>
                </div>

                <div class="qty">
                    <button onclick="decreaseQuantity(${item.id})">-</button>
                    <span>${item.quantity}</span>
                    <button onclick="increaseQuantity(${item.id})">+</button>
                </div>

                <p class="total">${formatPrice(itemTotal)}</p>

                <button class="btn-remove" onclick="removeFromCart(${item.id})">
                    Xóa
                </button>
            </div>
        `;
    });

    html += `
        <div class="cart-summary">
            <h3>Tổng tiền: <span>${formatPrice(total)}</span></h3>

            <button class="btn" onclick="showOrderForm()">
                Đặt hàng
            </button>
        </div>
    `;

    cartSection.innerHTML = html;
}


// =========================
// HIỂN THỊ FORM ĐẶT HÀNG
// =========================

function showOrderForm() {
    const cartSection = document.getElementById('cart');

    // Không tạo form lần thứ hai nếu đã có
    if (!cartSection || document.getElementById('order-form')) {
        return;
    }

    cartSection.innerHTML += `
        <div id="order-form">
            <h3>Thông tin đặt hàng</h3>

            <input type="text" id="order-phone" placeholder="Số điện thoại">

            <input type="text" id="order-address" placeholder="Địa chỉ nhận hàng">

            <button class="btn" onclick="placeOrder()">
                Xác nhận đặt hàng
            </button>
        </div>
    `;

    document.getElementById('order-form').scrollIntoView({
        behavior: 'smooth'
    });
}


// =========================
// ĐĂNG KÝ TÀI KHOẢN
// =========================

const registerForm = document.getElementById('register-form');

if (registerForm) {

    registerForm.addEventListener('submit', function (event) {
        event.preventDefault();

        const fullName = document.getElementById('full-name').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const phone = document.getElementById('phone').value;
        const address = document.getElementById('address').value;

        fetch('/api/register', {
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
        })
            .then(response => response.json())
            .then(data => {

                const message = document.getElementById('register-message');

                if (message) {
                    message.textContent = data.message;
                }

                if (data.success) {

                    registerForm.reset();

                    alert('Đăng ký tài khoản thành công!');

                    window.location.href = 'login.html';
                }
            })
            .catch(error => {
                console.error('Lỗi đăng ký:', error);
            });
    });
}


// =========================
// ĐĂNG NHẬP
// =========================

const loginForm = document.getElementById('login-form');

if (loginForm) {

    loginForm.addEventListener('submit', function (event) {
        event.preventDefault();

        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        })
            .then(response => response.json())
            .then(data => {

                const message = document.getElementById('login-message');

                if (message) {
                    message.textContent = data.message;
                }

                if (data.success) {

                    localStorage.setItem('user', JSON.stringify(data.user));

                    alert('Đăng nhập thành công!');

                    window.location.href = 'index.html';
                }
            })
            .catch(error => {
                console.error('Lỗi đăng nhập:', error);
            });
    });
}


// =========================
// ĐẶT HÀNG
// =========================

function placeOrder() {

    const phoneInput = document.getElementById('order-phone');
    const addressInput = document.getElementById('order-address');

    if (!phoneInput || !addressInput) {
        return;
    }

    const phone = phoneInput.value;
    const address = addressInput.value;

    if (!phone || !address) {
        alert('Vui lòng nhập số điện thoại và địa chỉ nhận hàng.');
        return;
    }

    const user = JSON.parse(localStorage.getItem('user'));

    if (!user) {
        alert('Vui lòng đăng nhập trước khi đặt hàng.');
        return;
    }

    fetch('/api/orders', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            user_id: user.id,
            phone: phone,
            shipping_address: address,
            cart: cart
        })
    })
        .then(response => response.json())
        .then(data => {

            if (data.success) {

                alert(data.message + ' Mã đơn hàng: ' + data.order_id);

                cart = [];

                displayCart();

            } else {

                alert(data.message);
            }
        })
        .catch(error => {

            console.error('Lỗi đặt hàng:', error);

            alert('Không thể kết nối đến máy chủ.');
        });
}


// =========================
// HIỂN THỊ TRẠNG THÁI TÀI KHOẢN
// =========================

function updateAccountMenu() {

    const accountMenu = document.getElementById('account-menu');

    if (!accountMenu) {
        return;
    }

    const user = JSON.parse(localStorage.getItem('user'));

    if (user) {

        accountMenu.innerHTML = `
            <a href="#" onclick="logout(); return false;">
                👤 ${user.full_name} (Đăng xuất)
            </a>
        `;

    } else {

        accountMenu.innerHTML = `
            <a href="login.html">Đăng nhập</a>
        `;
    }
}


// =========================
// ĐĂNG XUẤT
// =========================

function logout() {

    localStorage.removeItem('user');

    alert('Đã đăng xuất tài khoản.');

    updateAccountMenu();
}


// =========================
// KIỂM TRA TÀI KHOẢN KHI MỞ TRANG
// =========================

updateAccountMenu();
displayCart();