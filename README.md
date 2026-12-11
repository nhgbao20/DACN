# Website Bán Phụ Kiện Máy Tính

Ứng dụng web bán phụ kiện máy tính trực tuyến (chuột, bàn phím, tai nghe, USB) xây dựng theo mô hình Full-stack sử dụng **Node.js**, **Express.js**, **MySQL** và **HTML/CSS/JavaScript thuần**.

## Hướng dẫn cài đặt và chạy dự án (từng bước)

Làm đúng đủ 4 bước bên dưới để website hiển thị đầy đủ danh sách sản phẩm.

### Bước 1: Yêu cầu môi trường & cài đặt thư viện

Cần cài sẵn [Node.js](https://nodejs.org/) (phiên bản 18 trở lên) và [MySQL Server](https://dev.mysql.com/downloads/) (hoặc XAMPP/MySQL Workbench).

Mở Terminal tại thư mục dự án và cài đặt thư viện:

```bash
npm install
```

### Bước 2: Khởi tạo cơ sở dữ liệu MySQL

Mở **MySQL Workbench**, **phpMyAdmin** hoặc **MySQL CLI** và chạy lần lượt 2 tệp SQL theo đúng thứ tự:

1. Chạy `database/schema.sql` — tự động tạo database `phukienmaytinh` và 6 bảng (`users`, `categories`, `products`, `orders`, `order_requests`, `order_items`).
2. Chạy `database/seed.sql` — tự động chèn 4 danh mục sản phẩm (`Chuột`, `Bàn phím`, `Tai nghe`, `USB`) và 8 sản phẩm mẫu kèm đường dẫn ảnh.

Hoặc chạy nhanh bằng dòng lệnh MySQL:

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### Bước 3: Cấu hình biến môi trường (`.env`)

Tạo tệp `.env` ở thư mục gốc bằng cách sao chép từ `.env.example`:

```bash
cp .env.example .env
```

Mở tệp `.env` và điền thông tin MySQL trên máy của bạn (khuyến nghị tạo tài khoản database riêng thay vì dùng `root` khi triển khai):

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=MAT_KHAU_MYSQL_CUA_BAN
DB_NAME=phukienmaytinh
SESSION_SECRET=chuoi_bi_mat_ngau_nhien_dai
```

*(Nếu dùng XAMPP mặc định không có mật khẩu, để `DB_PASSWORD=` trống.)*

### Bước 4: Khởi động server và mở trình duyệt

Chạy lệnh sau tại thư mục gốc:

```bash
npm start
```

Khi Terminal hiển thị đủ 2 dòng sau là đã chạy thành công:

```text
Kết nối MySQL thành công!
Server đang chạy tại http://localhost:3000
```

Mở trình duyệt và truy cập: **`http://localhost:3000`**

> **Lưu ý quan trọng**: Không bấm đúp mở trực tiếp tệp `frontend/index.html` vì trình duyệt sẽ không gọi được API `/api/products` để tải danh sách sản phẩm.

## Kiểm thử nhanh các ca chính

Khi server đang chạy tại `http://localhost:3000`, có thể kiểm tra nhanh các ca quan trọng:

- **Đăng ký trùng email**: Đăng ký 2 lần cùng 1 email sẽ trả về mã `409`.
- **Đặt hàng khi chưa đăng nhập**: Gửi `POST /api/orders` không có cookie session sẽ trả về mã `401`.
- **Đặt vượt tồn kho**: Đặt số lượng lớn hơn cột `stock` trong bảng `products` sẽ trả về mã `400` và không làm thay đổi tồn kho.
- **Đặt hàng hợp lệ**: Backend tự tính `total_amount` từ giá trong MySQL, tạo `orders` + `order_items` và trừ `stock` trong cùng một transaction.

## Khắc phục lỗi không hiện sản phẩm

1. **Kiểm tra địa chỉ trình duyệt**: Phải là `http://localhost:3000`, không phải `file:///.../frontend/index.html`.
2. **Kiểm tra kết nối MySQL**: Nếu Terminal báo `Kết nối MySQL thất bại`, kiểm tra dịch vụ MySQL đã bật chưa và `DB_USER` / `DB_PASSWORD` trong `.env` đã đúng chưa.
3. **Kiểm tra dữ liệu bảng `products`**: Chạy `SELECT * FROM phukienmaytinh.products;`. Nếu bảng trống, chạy lại `database/schema.sql` rồi `database/seed.sql`.
4. **Kiểm tra trực tiếp API**: Mở `http://localhost:3000/api/products` trên trình duyệt — nếu hiện JSON danh sách sản phẩm nghĩa là backend và database đã hoạt động bình thường.

## Tính năng chính

- **Danh sách & chi tiết sản phẩm**: Hiển thị sản phẩm theo lưới responsive kèm hình ảnh, giá, tồn kho và mô tả chi tiết (render an toàn bằng `textContent` chống XSS).
- **Tìm kiếm & lọc danh mục**: Tìm kiếm theo tên sản phẩm (kèm nút **×** xóa nhanh từ khóa) và lọc theo loại sản phẩm (Chuột, Bàn phím, Tai nghe, USB).
- **Giỏ hàng**: Thêm sản phẩm, tăng/giảm số lượng (giảm từ `1` sẽ tự động xóa khỏi giỏ), xóa sản phẩm, giới hạn theo tồn kho và tự động lưu bằng `localStorage` để giữ nguyên khi tải lại trang.
- **Đăng ký & đăng nhập**: Băm mật khẩu bằng **Argon2id**, quản lý phiên đăng nhập phía server với cookie **HttpOnly** (`express-session`), không ghi log mật khẩu.
- **Đặt hàng an toàn**: Lấy tài khoản người mua từ session server, kiểm tra số lượng nguyên dương, đọc giá và khóa tồn kho (`FOR UPDATE`) rồi lưu `orders`, `order_items` và trừ tồn kho trong cùng một MySQL transaction.

## Công nghệ sử dụng

- **Backend**: Node.js, Express (`^5.3.0`), `mysql2` (`^3.24.6`), `argon2` (`^0.41.1`), `express-session` (`^1.19.0`), `dotenv` (`^16.6.1`), `cors` (`^2.8.6`)
- **Cơ sở dữ liệu**: MySQL
- **Frontend**: HTML5, CSS3, Vanilla JavaScript

## Cấu trúc thư mục

```text
DACN/
├── backend/
│   ├── db.js              # Kết nối MySQL Pool đọc từ biến môi trường (.env)
│   └── server.js          # Máy chủ Express, session, Argon2id và REST API
├── database/
│   ├── schema.sql         # Tạo database phukienmaytinh và 6 bảng dữ liệu
│   └── seed.sql           # Dữ liệu mẫu 4 danh mục và 8 sản phẩm kèm ảnh
├── frontend/
│   ├── images/            # Hình ảnh sản phẩm (.png)
│   ├── index.html         # Trang chủ (sản phẩm & giỏ hàng)
│   ├── login.html         # Trang đăng nhập
│   ├── register.html      # Trang đăng ký
│   ├── script.js          # Logic giao diện (chống XSS, kiểm tra response.ok)
│   └── style.css          # Định kiểu giao diện responsive
├── .env.example           # Mẫu cấu hình biến môi trường
└── package.json
```

## Danh sách API

| Phương thức | Đường dẫn | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/api/products` | Lấy danh sách toàn bộ sản phẩm |
| `POST` | `/api/register` | Đăng ký tài khoản mới (băm mật khẩu Argon2id) |
| `POST` | `/api/login` | Đăng nhập và tạo phiên làm việc (cookie `HttpOnly`) |
| `GET` | `/api/me` | Lấy thông tin tài khoản từ phiên đăng nhập hiện tại |
| `POST` | `/api/logout` | Đăng xuất và xóa phiên trên server |
| `POST` | `/api/orders` | Tạo đơn hàng mới (yêu cầu đăng nhập, chạy trong transaction) |
