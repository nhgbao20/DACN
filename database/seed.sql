USE phukienmaytinh;
SET NAMES utf8mb4;

USE phukienmaytinh;
SET NAMES utf8mb4;

-- Thêm 4 danh mục để tránh lỗi khóa ngoại khi chạy file độc lập
INSERT IGNORE INTO categories (id, name, description) VALUES
(1, 'Chuột', 'Chuột văn phòng và chuột gaming'),
(2, 'Bàn phím', 'Bàn phím cơ và bàn phím không dây'),
(3, 'Tai nghe', 'Tai nghe chụp tai có dây và Bluetooth'),
(4, 'USB', 'USB lưu trữ dữ liệu tốc độ cao');

-- Đoạn INSERT/UPDATE products và ảnh của bạn giữ nguyên bên dưới...

-- Sản phẩm mẫu (chưa có ảnh nên image_url để trống)
INSERT INTO products (category_id, name, description, price, stock) VALUES
(1, 'Chuột không dây Logitech M331', 'Chuột im lặng, kết nối 2.4GHz, pin 24 tháng.', 350000, 25),
(1, 'Chuột gaming Razer DeathAdder', 'Cảm biến 20.000 DPI, 8 nút lập trình được.', 1190000, 10),
(2, 'Bàn phím cơ Keychron K2', 'Layout 75%, switch Gateron, hỗ trợ Mac/Windows.', 1890000, 8),
(2, 'Bàn phím Logitech K380', 'Mỏng nhẹ, kết nối 3 thiết bị cùng lúc.', 690000, 20),
(3, 'Tai nghe Sony WH-CH520', 'Bluetooth, pin 50 giờ, micro đàm thoại.', 1290000, 15),
(3, 'Tai nghe HyperX Cloud II', 'Âm thanh 7.1, đệm tai memory foam.', 2290000, 5),
(4, 'USB Kingston 64GB', 'USB 3.2, tốc độ đọc 100MB/s.', 150000, 50),
(4, 'USB SanDisk Ultra 128GB', 'USB 3.0, bảo mật bằng mật khẩu.', 260000, 40);

SELECT id, name, price, stock, category_id FROM products;