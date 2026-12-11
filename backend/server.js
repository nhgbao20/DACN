const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const session = require('express-session');
const argon2 = require('argon2');
const db = require('./db');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors({
    origin: true,
    credentials: true
}));

// Cho phép đọc dữ liệu JSON
app.use(express.json());

// Quản lý phiên đăng nhập phía server bằng cookie HttpOnly
app.use(session({
    name: 'phukien.sid',
    secret: process.env.SESSION_SECRET || 'dev_secret_change_in_env',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 24 // 1 ngày
    }
}));

// Hiển thị giao diện frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// API lấy danh sách sản phẩm
app.get('/api/products', async (req, res) => {
    try {
        const [results] = await db.query(
            'SELECT id, category_id, name, description, price, stock, image_url FROM products ORDER BY id ASC'
        );
        res.json(results);
    } catch (err) {
        console.error('Lỗi lấy sản phẩm:', err.message);
        res.status(500).json({
            success: false,
            message: 'Không thể lấy danh sách sản phẩm.'
        });
    }
});

// API đăng ký tài khoản (băm mật khẩu bằng Argon2id, không ghi log dữ liệu nhạy cảm)
app.post('/api/register', async (req, res) => {
    const fullName = String(req.body.full_name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const phone = String(req.body.phone || '').trim() || null;
    const address = String(req.body.address || '').trim() || null;

    if (!fullName || !email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.'
        });
    }

    if (password.length < 6) {
        return res.status(400).json({
            success: false,
            message: 'Mật khẩu phải có ít nhất 6 ký tự.'
        });
    }

    try {
        const passwordHash = await argon2.hash(password, {
            type: argon2.argon2id
        });

        await db.query(
            `INSERT INTO users (full_name, email, password, phone, address)
             VALUES (?, ?, ?, ?, ?)`,
            [fullName, email, passwordHash, phone, address]
        );

        res.status(201).json({
            success: true,
            message: 'Đăng ký tài khoản thành công!'
        });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Email này đã được đăng ký.'
            });
        }

        console.error('Lỗi đăng ký:', err.message);
        res.status(500).json({
            success: false,
            message: 'Đăng ký tài khoản thất bại.'
        });
    }
});

// API đăng nhập (xác thực Argon2id và tạo session)
app.post('/api/login', async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Vui lòng nhập email và mật khẩu.'
        });
    }

    try {
        const [results] = await db.query(
            `SELECT id, full_name, email, password, phone, address
             FROM users
             WHERE email = ?
             LIMIT 1`,
            [email]
        );

        if (results.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Email hoặc mật khẩu không đúng.'
            });
        }

        const userRecord = results[0];
        let isValid = false;
        let needsPasswordUpgrade = false;

        // Tai khoan tao tu phien ban cu luu mat khau dang van ban thuong.
        // Chi chap nhan dung dinh dang cu nay, sau do doi ngay sang Argon2id.
        if (String(userRecord.password).startsWith('$argon2')) {
            try {
                isValid = await argon2.verify(userRecord.password, password);
            } catch {
                isValid = false;
            }
        } else {
            const storedLegacyPassword = Buffer.from(String(userRecord.password));
            const suppliedPassword = Buffer.from(password);
            isValid = storedLegacyPassword.length === suppliedPassword.length &&
                crypto.timingSafeEqual(storedLegacyPassword, suppliedPassword);
            needsPasswordUpgrade = isValid;
        }

        if (!isValid) {
            return res.status(401).json({
                success: false,
                message: 'Email hoặc mật khẩu không đúng.'
            });
        }

        if (needsPasswordUpgrade) {
            const upgradedHash = await argon2.hash(password, {
                type: argon2.argon2id
            });
            await db.query(
                'UPDATE users SET password = ? WHERE id = ?',
                [upgradedHash, userRecord.id]
            );
        }

        const sessionUser = {
            id: userRecord.id,
            full_name: userRecord.full_name,
            email: userRecord.email,
            phone: userRecord.phone,
            address: userRecord.address
        };

        req.session.regenerate((regenErr) => {
            if (regenErr) {
                console.error('Lỗi tạo session:', regenErr.message);
                return res.status(500).json({
                    success: false,
                    message: 'Không thể khởi tạo phiên đăng nhập.'
                });
            }

            req.session.user = sessionUser;
            res.json({
                success: true,
                message: 'Đăng nhập thành công!',
                user: sessionUser
            });
        });
    } catch (err) {
        console.error('Lỗi đăng nhập:', err.message);
        res.status(500).json({
            success: false,
            message: 'Đăng nhập thất bại.'
        });
    }
});

// API lấy thông tin tài khoản hiện tại từ session
app.get('/api/me', (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            success: false,
            message: 'Chưa đăng nhập.'
        });
    }

    res.json({
        success: true,
        user: req.session.user
    });
});

// API đăng xuất (xóa session phía server)
app.post('/api/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Lỗi đăng xuất:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Không thể đăng xuất.'
            });
        }

        res.clearCookie('phukien.sid');
        res.json({
            success: true,
            message: 'Đã đăng xuất tài khoản.'
        });
    });
});

// API tạo đơn hàng (lấy user_id từ session, tính giá từ DB, khóa và trừ tồn kho trong cùng transaction)
app.post('/api/orders', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            success: false,
            message: 'Vui lòng đăng nhập trước khi đặt hàng.'
        });
    }

    const userId = req.session.user.id;
    const phone = String(req.body.phone || '').trim();
    const shippingAddress = String(req.body.shipping_address || '').trim();
    const requestId = String(req.body.request_id || '').trim();
    const rawItems = Array.isArray(req.body.items) ? req.body.items : req.body.cart;

    if (!phone || !shippingAddress || !requestId || requestId.length > 100 ||
        !Array.isArray(rawItems) || rawItems.length === 0) {
        return res.status(400).json({
            success: false,
            message: 'Thông tin đặt hàng chưa đầy đủ.'
        });
    }

    // Kiểm tra và gộp các sản phẩm trùng ID, đảm bảo số lượng nguyên dương
    const quantityByProductId = new Map();
    for (const item of rawItems) {
        const productId = Number(item.product_id ?? item.id);
        const quantity = Number(item.quantity);

        if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Mã sản phẩm hoặc số lượng không hợp lệ.'
            });
        }

        quantityByProductId.set(productId, (quantityByProductId.get(productId) || 0) + quantity);
    }

    const productIds = Array.from(quantityByProductId.keys()).sort((a, b) => a - b);
    let conn;

    try {
        conn = await db.getConnection();
        await conn.beginTransaction();

        // Mỗi lần đặt hàng có một request_id; UNIQUE ngăn cùng một yêu cầu tạo hai đơn.
        await conn.query(
            'INSERT INTO order_requests (user_id, request_id) VALUES (?, ?)',
            [userId, requestId]
        );

        // Khóa các dòng sản phẩm (FOR UPDATE) để tránh âm kho khi có nhiều đơn mua cùng lúc
        const [dbProducts] = await conn.query(
            'SELECT id, name, price, stock FROM products WHERE id IN (?) FOR UPDATE',
            [productIds]
        );

        const productMap = new Map(dbProducts.map((p) => [p.id, p]));
        let totalAmount = 0;
        const orderItemValues = [];

        for (const productId of productIds) {
            const product = productMap.get(productId);
            const requestedQty = quantityByProductId.get(productId);

            if (!product) {
                await conn.rollback();
                return res.status(404).json({
                    success: false,
                    message: `Không tìm thấy sản phẩm có mã #${productId}.`
                });
            }

            if (product.stock < requestedQty) {
                await conn.rollback();
                return res.status(400).json({
                    success: false,
                    message: `Sản phẩm "${product.name}" chỉ còn ${product.stock} sản phẩm trong kho.`
                });
            }

            const unitPrice = Number(product.price);
            totalAmount += unitPrice * requestedQty;
            orderItemValues.push([productId, requestedQty, unitPrice]);
        }

        const [orderResult] = await conn.query(
            `INSERT INTO orders (user_id, total_amount, shipping_address, phone)
             VALUES (?, ?, ?, ?)`,
            [userId, totalAmount, shippingAddress, phone]
        );

        const orderId = orderResult.insertId;
        await conn.query(
            'UPDATE order_requests SET order_id = ? WHERE user_id = ? AND request_id = ?',
            [orderId, userId, requestId]
        );

        const rowsToInsert = orderItemValues.map(([productId, qty, unitPrice]) => [
            orderId,
            productId,
            qty,
            unitPrice
        ]);

        await conn.query(
            `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
             VALUES ?`,
            [rowsToInsert]
        );

        for (const productId of productIds) {
            const requestedQty = quantityByProductId.get(productId);
            const [updateResult] = await conn.query(
                'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?',
                [requestedQty, productId, requestedQty]
            );

            if (updateResult.affectedRows !== 1) {
                await conn.rollback();
                return res.status(409).json({
                    success: false,
                    message: 'Tồn kho vừa thay đổi, vui lòng thử đặt hàng lại.'
                });
            }
        }

        await conn.commit();

        res.status(201).json({
            success: true,
            message: 'Đặt hàng thành công!',
            order_id: orderId,
            total_amount: totalAmount
        });
    } catch (err) {
        if (conn) {
            try {
                await conn.rollback();
            } catch (rollbackErr) {
                console.error('Lỗi rollback:', rollbackErr.message);
            }
        }
        // Nếu client gửi lại cùng request_id (ví dụ lần trước server đã commit
        // nhưng phản hồi bị mất), trả lại đơn cũ thay vì tạo thêm đơn mới.
        if (err.code === 'ER_DUP_ENTRY' && requestId) {
            try {
                const [existing] = await db.query(
                    `SELECT r.order_id, o.total_amount
                     FROM order_requests r
                     JOIN orders o ON o.id = r.order_id
                     WHERE r.user_id = ? AND r.request_id = ? LIMIT 1`,
                    [userId, requestId]
                );
                if (existing.length) {
                    return res.json({
                        success: true,
                        message: 'Đơn hàng này đã được ghi nhận trước đó.',
                        order_id: existing[0].order_id,
                        total_amount: Number(existing[0].total_amount)
                    });
                }
            } catch (lookupErr) {
                console.error('Lỗi kiểm tra yêu cầu đặt hàng cũ:', lookupErr.message);
            }
        }

        console.error('Lỗi tạo đơn hàng:', err.message);
        res.status(500).json({
            success: false,
            message: 'Không thể tạo đơn hàng.'
        });
    } finally {
        if (conn) {
            conn.release();
        }
    }
});

// Chỉ lắng nghe cổng khi chạy trực tiếp (hỗ trợ kiểm thử tự động)
if (require.main === module) {
    db.query('SELECT 1')
        .then(() => {
            console.log('Kết nối MySQL thành công!');
            app.listen(PORT, () => {
                console.log(`Server đang chạy tại http://localhost:${PORT}`);
            });
        })
        .catch((err) => {
            console.error('Kết nối MySQL thất bại:', err.message);
            process.exit(1);
        });
}

module.exports = app;
