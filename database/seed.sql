USE phukienmaytinh;
SET NAMES utf8mb4;

-- Danh mục sản phẩm (chạy trước products để đảm bảo khóa ngoại)
INSERT IGNORE INTO categories (id, name, description) VALUES
(1, 'Chuột', 'Chuột không dây và chuột gaming'),
(2, 'Bàn phím', 'Bàn phím cơ và bàn phím văn phòng'),
(3, 'Tai nghe', 'Tai nghe Bluetooth và tai nghe gaming'),
(4, 'USB', 'USB lưu trữ dữ liệu tốc độ cao');

-- Sản phẩm mẫu kèm đường dẫn ảnh trong frontend/images/
INSERT INTO products (product_code, category_id, name, description, price, stock, image_url) VALUES
('SP-CHUOT-M331', 1, 'Chuột không dây Logitech M331', 'Chuột im lặng, kết nối 2.4GHz, pin 24 tháng.', 350000, 25, 'images/Chuột không dây Logitech M331.png'),
('SP-CHUOT-RAZER', 1, 'Chuột gaming Razer DeathAdder', 'Cảm biến 20.000 DPI, 8 nút lập trình được.', 1190000, 10, 'images/Chuột gaming Razer DeathAdder.png'),
('SP-BP-KEYCHRON', 2, 'Bàn phím cơ Keychron K2', 'Layout 75%, switch Gateron, hỗ trợ Mac/Windows.', 1890000, 8, 'images/Bàn phím cơ Keychron K2.png'),
('SP-BP-K380', 2, 'Bàn phím Logitech K380', 'Mỏng nhẹ, kết nối 3 thiết bị cùng lúc.', 690000, 20, 'images/Bàn phím Logitech K380.png'),
('SP-SONY-CH520', 3, 'Tai nghe Sony WH-CH520', 'Bluetooth, pin 50 giờ, micro đàm thoại.', 1290000, 15, 'images/Tai nghe Sony WH-CH520.png'),
('SP-HYPERX-CLOUD2', 3, 'Tai nghe HyperX Cloud II', 'Âm thanh 7.1, đệm tai memory foam.', 2290000, 5, 'images/Tai nghe HyperX Cloud II.png'),
('SP-USB-KINGSTON64', 4, 'USB Kingston 64GB', 'USB 3.2, tốc độ đọc 100MB/s.', 150000, 50, 'images/USB Kingston 64GB.png'),
('SP-USB-SANDISK128', 4, 'USB SanDisk Ultra 128GB', 'USB 3.0, bảo mật bằng mật khẩu.', 260000, 40, 'images/USB SanDisk Ultra 128GB.png')
ON DUPLICATE KEY UPDATE product_code = VALUES(product_code);

SELECT id, name, price, stock, category_id, image_url FROM products;
