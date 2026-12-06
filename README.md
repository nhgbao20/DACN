# Website Bán Phụ Kiện Máy Tính

Ứng dụng web bán phụ kiện máy tính (chuột, bàn phím, tai nghe, USB) xây dựng theo mô hình Full-stack cơ bản sử dụng **Node.js**, **Express**, **MySQL** và **HTML/CSS/JavaScript thuần**.

## Tính năng chính

- **Danh sách & chi tiết sản phẩm**: Hiển thị sản phẩm theo lưới responsive kèm giá, tồn kho và mô tả chi tiết.
- **Tìm kiếm & lọc danh mục**: Tìm kiếm sản phẩm theo từ khóa (có nút **×** xóa nhanh) và lọc theo 4 danh mục: Chuột, Bàn phím, Tai nghe, USB.
- **Giỏ hàng**: Thêm sản phẩm, tăng/giảm số lượng (giảm từ `1` sẽ tự động xóa khỏi giỏ), xóa sản phẩm và tự động lưu vào `localStorage` để giữ nguyên khi tải lại trang.
- **Tài khoản khách hàng**: Đăng ký, đăng nhập và đăng xuất (lưu trạng thái đăng nhập bằng `localStorage`).
- **Đặt hàng**: Nhập số điện thoại, địa chỉ nhận hàng và lưu đơn hàng cùng chi tiết sản phẩm vào MySQL.

## Công nghệ sử dụng

- **Backend**: Node.js, Express (`^5.3.0`), `mysql2` (`^3.24.6`), `cors` (`^2.8.6`)
- **Cơ sở dữ liệu**: MySQL
- **Frontend**: HTML5, CSS3, Vanilla JavaScript

## Cấu trúc thư mục

```text
DACN/
├── backend/
│   ├── db.js              # Cấu hình kết nối MySQL
│   └── server.js          # Máy chủ Express và các REST API
├── database/
│   ├── schema.sql         # Định nghĩa cấu trúc 5 bảng cơ sở dữ liệu
│   └── seed.sql           # Dữ liệu 8 sản phẩm mẫu
├── frontend/
│   ├── images/            # Hình ảnh sản phẩm (.png)
│   ├── index.html         # Trang chủ (sản phẩm & giỏ hàng)
│   ├── login.html         # Trang đăng nhập
│   ├── register.html      # Trang đăng ký
│   ├── script.js          # Logic xử lý phía giao diện
│   └── style.css          # Định kiểu giao diện responsive
└── package.json
```

## Hướng dẫn cài đặt và chạy dự án

### 1. Yêu cầu môi trường

- [Node.js](https://nodejs.org/) (phiên bản 18 trở lên)
- [MySQL Server](https://dev.mysql.com/downloads/)

### 2. Cài đặt thư viện

```bash
npm install
```

### 3. Khởi tạo cơ sở dữ liệu

1. Tạo database mới trong MySQL:

```sql
CREATE DATABASE IF NOT EXISTS phukienmaytinh CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. Chạy tệp `database/schema.sql` để tạo các bảng (`users`, `categories`, `products`, `orders`, `order_items`).
3. Thêm dữ liệu cho bảng `categories` (ID `1` đến `4` tương ứng: Chuột, Bàn phím, Tai nghe, USB), sau đó chạy `database/seed.sql` để thêm 8 sản phẩm mẫu.
4. Cập nhật thông tin kết nối MySQL (`host`, `user`, `password`, `database`) trong tệp `backend/db.js`.

### 4. Khởi động máy chủ

```bash
node backend/server.js
```

Sau khi chạy thành công, mở trình duyệt và truy cập: `http://localhost:3000`

## Danh sách API

| Phương thức | Đường dẫn | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/api/products` | Lấy danh sách toàn bộ sản phẩm |
| `POST` | `/api/register` | Đăng ký tài khoản người dùng mới |
| `POST` | `/api/login` | Đăng nhập bằng email và mật khẩu |
| `POST` | `/api/orders` | Tạo đơn hàng mới và lưu chi tiết đơn hàng |

## Cấu trúc cơ sở dữ liệu

- `users`: Lưu thông tin tài khoản khách hàng (`id`, `full_name`, `email`, `password`, `phone`, `address`, `created_at`).
- `categories`: Danh mục sản phẩm (`id`, `name`, `description`).
- `products`: Thông tin sản phẩm (`id`, `category_id`, `name`, `description`, `price`, `stock`, `image_url`, `created_at`).
- `orders`: Thông tin đơn hàng (`id`, `user_id`, `total_amount`, `shipping_address`, `phone`, `status`, `created_at`).
- `order_items`: Chi tiết từng sản phẩm trong đơn hàng (`id`, `order_id`, `product_id`, `quantity`, `unit_price`).
