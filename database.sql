-- GatasLumina: Fresh Milk Subscription
DROP DATABASE IF EXISTS gataslumina;
CREATE DATABASE gataslumina CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE gataslumina;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('staff','subscriber') NOT NULL DEFAULT 'subscriber'
);

CREATE TABLE plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  bottles_per_day INT NOT NULL CHECK (bottles_per_day > 0),
  price DECIMAL(8,2) NOT NULL CHECK (price >= 0)
);

CREATE TABLE subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  plan_id INT NOT NULL,
  start_date DATE NOT NULL,
  status ENUM('active','cancelled') NOT NULL DEFAULT 'active',
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (plan_id) REFERENCES plans(id)
);

CREATE TABLE pauses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subscription_id INT NOT NULL,
  pause_date DATE NOT NULL,
  UNIQUE KEY uq_pause (subscription_id, pause_date),
  FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
);

CREATE TABLE deliveries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subscription_id INT NOT NULL,
  delivery_date DATE NOT NULL,
  bottles INT NOT NULL,
  status ENUM('pending','delivered','missed') NOT NULL DEFAULT 'pending',
  UNIQUE KEY uq_delivery (subscription_id, delivery_date),
  FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
);

-- Sample data (every password is: password)
INSERT INTO users (name, email, password_hash, role) VALUES
('Dairy Staff', 'staff@gatas.test', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'staff'),
('Ana Reyes',   'ana@gatas.test',   '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'subscriber'),
('Ben Cruz',    'ben@gatas.test',   '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'subscriber'),
('Carla Diaz',  'carla@gatas.test', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'subscriber');

INSERT INTO plans (name, bottles_per_day, price) VALUES
('Single Bottle', 1, 45.00),
('Family Pack',   2, 42.00),
('Big Family',    4, 40.00);

INSERT INTO subscriptions (user_id, plan_id, start_date, status) VALUES
(2, 1, DATE_SUB(CURDATE(), INTERVAL 20 DAY), 'active'),
(3, 2, DATE_SUB(CURDATE(), INTERVAL 20 DAY), 'active'),
(4, 3, DATE_SUB(CURDATE(), INTERVAL 20 DAY), 'cancelled');

-- PASS: Ana paused 3 days ahead. Ben is paused today (left out of today's list).
-- FAIL: not seeded. In Postman, POST a pause_date of today or earlier and expect 422.
INSERT INTO pauses (subscription_id, pause_date) VALUES
(1, DATE_ADD(CURDATE(), INTERVAL 3 DAY)),
(2, CURDATE());

INSERT INTO deliveries (subscription_id, delivery_date, bottles, status) VALUES
(1, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 1, 'delivered'),
(1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 1, 'delivered'),
(1, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 1, 'missed'),
(2, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 2, 'delivered'),
(2, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 2, 'missed');