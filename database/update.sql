USE phukienmaytinh;

-- Chay file nay mot lan tren database cu truoc khi chay lai seed.sql.
-- Bo sung ma san pham co dinh; cac dong cu duoc gan ma theo ID hien tai.
ALTER TABLE products
    ADD COLUMN product_code VARCHAR(30) NULL;

UPDATE products p
JOIN (
    SELECT name, MIN(id) AS canonical_id
    FROM products
    GROUP BY name
) canonical ON canonical.name = p.name
SET p.product_code = CASE
    WHEN p.id = canonical.canonical_id THEN CASE p.name
        WHEN 'Chuột không dây Logitech M331' THEN 'SP-CHUOT-M331'
        WHEN 'Chuột gaming Razer DeathAdder' THEN 'SP-CHUOT-RAZER'
        WHEN 'Bàn phím cơ Keychron K2' THEN 'SP-BP-KEYCHRON'
        WHEN 'Bàn phím Logitech K380' THEN 'SP-BP-K380'
        WHEN 'Tai nghe Sony WH-CH520' THEN 'SP-SONY-CH520'
        WHEN 'Tai nghe HyperX Cloud II' THEN 'SP-HYPERX-CLOUD2'
        WHEN 'USB Kingston 64GB' THEN 'SP-USB-KINGSTON64'
        WHEN 'USB SanDisk Ultra 128GB' THEN 'SP-USB-SANDISK128'
        ELSE CONCAT('SP-', LPAD(p.id, 5, '0'))
    END
    ELSE CONCAT('SP-LEGACY-', LPAD(p.id, 5, '0'))
END;

ALTER TABLE products
    MODIFY product_code VARCHAR(30) NOT NULL,
    ADD UNIQUE KEY uq_products_product_code (product_code);

-- Khoa duy nhat cho moi yeu cau dat hang cua mot tai khoan.
CREATE TABLE IF NOT EXISTS order_requests (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    request_id VARCHAR(100) NOT NULL,
    order_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_order_request_user_key (user_id, request_id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (order_id) REFERENCES orders(id)
);
