# Website Bán Phụ Kiện Máy Tính

Ứng dụng web bán phụ kiện máy tính (chuột, bàn phím, tai nghe, USB) xây dựng theo mô hình Full-stack cơ bản sử dụng **Node.js**, **Express**, **MySQL** và **HTML/CSS/JavaScript thuần**.

## Hướng dẫn cài đặt và chạy dự án (từng bước)

Làm đúng đủ 4 bước bên dưới để website hiển thị đầy đủ danh sách sản phẩm.

### Bước 1: Yêu cầu môi trường & cài đặt thư viện

Cần cài sẵn [Node.js](https://nodejs.org/) (phiên bản 18 trở lên) và [MySQL Server](https://dev.mysql.com/downloads/) (hoặc XAMPP/MySQL Workbench).

Mở Terminal trong thư mục dự án và cài đặt thư viện:

```bash
npm install
```

### Bước 2: Khởi tạo cơ sở dữ liệu MySQL

Mở **MySQL Workbench**, **phpMyAdmin** hoặc **MySQL CLI**, sau đó chạy lần lượt theo đúng thứ tự:

1. **Tạo database `phukienmaytinh`**:

```sql
CREATE DATABASE IF NOT EXISTS phukienmaytinh
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

2. **Tạo các bảng**: Mở và chạy toàn bộ nội dung tệp `database/schema.sql`.
3. **Thêm 4 danh mục sản phẩm** *(bắt buộc chạy trước `seed.sql` để không bị lỗi khóa ngoại)*:

```sql
USE phukienmaytinh;

INSERT INTO categories (id, name, description) VALUES
(1, 'Chuột', 'Chuột văn phòng và chuột gaming'),
(2, 'Bàn phím', 'Bàn phím cơ và bàn phím không dây'),
(3, 'Tai nghe', 'Tai nghe Bluetooth và tai nghe gaming'),
(4, 'USB', 'USB lưu trữ dữ liệu tốc độ cao');
```

4. **Thêm 8 sản phẩm mẫu**: Mở và chạy toàn bộ nội dung tệp `database/seed.sql`.

### Bước 3: Cấu hình mật khẩu MySQL

Mở tệp `backend/db.js` và sửa `user` / `password` cho khớp với MySQL trên máy của bạn:

```js
const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'MAT_KHAU_MYSQL_CUA_BAN', // Để '' nếu dùng XAMPP mặc định
    database: 'phukienmaytinh'
});
```

### Bước 4: Khởi động server và mở trình duyệt

Chạy lệnh sau tại thư mục gốc của dự án:

```bash
node backend/server.js
```

Nếu Terminal hiện đủ 2 dòng sau là đã chạy thành công:

```text
Server đang chạy tại http://localhost:3000
Kết nối MySQL thành công!
```

Mở trình duyệt và truy cập: **`http://localhost:3000`**

> **Lưu ý quan trọng**: Không bấm đúp mở trực tiếp tệp `frontend/index.html` vì trình duyệt sẽ không gọi được API `/api/products` để tải danh sách sản phẩm.

## Khắc phục lỗi không hiện sản phẩm

Nếu mở trang web nhưng danh sách sản phẩm bị trống, hãy kiểm tra nhanh 4 điểm sau:

1. **Kiểm tra địa chỉ trên trình duyệt**: Phải là `http://localhost:3000`, không phải `file:///.../frontend/index.html`.
2. **Kiểm tra Terminal chạy `node backend/server.js`**: Nếu báo `Kết nối MySQL thất bại`, hãy kiểm tra lại dịch vụ MySQL đã bật chưa và mật khẩu trong `backend/db.js` đã đúng chưa.
3. **Kiểm tra dữ liệu trong bảng `products`**: Chạy `SELECT * FROM phukienmaytinh.products;` trong MySQL. Nếu bảng trống, hãy chạy lại Bước 2 (nhớ chèn bảng `categories` trước rồi mới chạy `database/seed.sql`).
4. **Kiểm tra trực tiếp API**: Mở `http://localhost:3000/api/products` trên trình duyệt — nếu thấy dữ liệu JSON danh sách 8 sản phẩm nghĩa là backend và database đã hoạt động bình thường.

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
