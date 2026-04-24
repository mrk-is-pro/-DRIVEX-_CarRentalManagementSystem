CREATE DATABASE IF NOT EXISTS car_rental;
USE car_rental;

DROP TABLE IF EXISTS Reviews;
DROP TABLE IF EXISTS Payments;
DROP TABLE IF EXISTS Rentals;
DROP TABLE IF EXISTS Cars;
DROP TABLE IF EXISTS Categories;
DROP TABLE IF EXISTS Customers;
DROP TABLE IF EXISTS Admins;

CREATE TABLE Admins (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL
);

CREATE TABLE Customers (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    phone_no VARCHAR(15) UNIQUE NOT NULL,
    license_no VARCHAR(20) UNIQUE NOT NULL, 
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE Categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(50) NOT NULL,
    description TEXT
);

CREATE TABLE Cars (
    car_id INT AUTO_INCREMENT PRIMARY KEY,
    model VARCHAR(50) NOT NULL,
    brand VARCHAR(50) NOT NULL,
    category_id INT,
    price_per_day INT NOT NULL CHECK (price_per_day > 0),
    car_status VARCHAR(20) DEFAULT 'Available' CHECK (car_status IN ('Available', 'Rented', 'Maintenance')),
    image_url TEXT,
    description TEXT,
    FOREIGN KEY (category_id) REFERENCES Categories(category_id) ON DELETE SET NULL
);

CREATE TABLE Rentals (
    rental_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT,
    car_id INT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_amount INT CHECK (total_amount >= 0),
    status VARCHAR(20) DEFAULT 'Confirmed',
    FOREIGN KEY (customer_id) REFERENCES Customers(customer_id) ON DELETE CASCADE,
    FOREIGN KEY (car_id) REFERENCES Cars(car_id) ON DELETE CASCADE
);

CREATE TABLE Payments (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    rental_id INT,
    amount INT NOT NULL CHECK(amount >= 0),
    payment_date DATE NOT NULL,
    payment_status VARCHAR(20) DEFAULT 'Pending' CHECK (payment_status IN ('Paid', 'Pending', 'Failed')),
    FOREIGN KEY (rental_id) REFERENCES Rentals(rental_id) ON DELETE CASCADE
);

CREATE TABLE Reviews (
    review_id INT AUTO_INCREMENT PRIMARY KEY,
    rental_id INT,
    customer_id INT,
    rating INT CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    review_date DATE NOT NULL,
    FOREIGN KEY (rental_id) REFERENCES Rentals(rental_id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES Customers(customer_id) ON DELETE CASCADE
);

-- 1. Insert Admins (5 records)
INSERT INTO Admins (name, email, password) VALUES 
('Super Admin', 'admin@carrental.com', '$2b$10$wE4I/oY8Q9e8h6MpwRzLJeKq9l2J6Q8K2A.u7z0o5/e9w3q2I3D2O'),
('Finance Manager', 'finance@carrental.com', 'hashed_pass_2'),
('Fleet Supervisor', 'fleet@carrental.com', 'hashed_pass_3'),
('Customer Support', 'support@carrental.com', 'hashed_pass_4'),
('System Analyst', 'analyst@carrental.com', 'hashed_pass_5');

-- 2. Insert Customers (5 records)
INSERT INTO Customers (name, phone_no, license_no, email, password) VALUES 
('Rahul Sharma', '9876543210', 'DL-KA01-2023', 'rahul@example.com', 'pass123'),
('Sneha Reddy', '8765432109', 'DL-TS01-2024', 'sneha@example.com', 'pass456'),
('Amit Verma', '7654321098', 'DL-MH01-2022', 'amit@example.com', 'pass789'),
('Priya Singh', '6543210987', 'DL-DL01-2021', 'priya@example.com', 'pass321'),
('Vikram Goel', '5432109876', 'DL-HR01-2025', 'vikram@example.com', 'pass654');

-- 3. Insert Categories (5 records)
INSERT INTO Categories (category_name, description) VALUES 
('Economy', 'Fuel-efficient compact cars for budget travel.'),
('Sedan', 'Comfortable 5-seater cars for city and highway.'),
('SUV', 'Powerful vehicles for family trips and rough roads.'),
('Luxury', 'Premium cars for high-end comfort and status.'),
('Sports', 'High-performance cars for thrill-seekers.');

-- 4. Insert Cars (8 records)
INSERT INTO Cars (model, brand, category_id, price_per_day, car_status, description) VALUES
('Swift', 'Maruti', 1, 1000, 'Available', 'Perfect city car.'),
('City', 'Honda', 2, 2000, 'Available', 'Comfortable sedan.'),
('Thar', 'Mahindra', 3, 2500, 'Available', 'Off-road specialist.'),
('C-Class', 'Mercedes', 4, 5000, 'Available', 'Ultimate luxury.'),
('Model 3', 'Tesla', 4, 4000, 'Available', 'Electric performance.'),
('Innova', 'Toyota', 3, 3000, 'Available', 'Reliable family MPV.'),
('Mustang', 'Ford', 5, 8000, 'Available', 'Iconic muscle car.'),
('i20', 'Hyundai', 1, 1200, 'Available', 'Premium hatchback.');

-- 5. Insert Rentals (5 records)
INSERT INTO Rentals (customer_id, car_id, start_date, end_date, total_amount, status) VALUES 
(1, 1, '2026-04-01', '2026-04-03', 2000, 'Completed'),
(2, 2, '2026-04-05', '2026-04-06', 2000, 'Completed'),
(3, 3, '2026-04-10', '2026-04-12', 5000, 'Completed'),
(4, 4, '2026-04-15', '2026-04-16', 5000, 'Confirmed'),
(5, 5, '2026-04-20', '2026-04-22', 8000, 'Confirmed');

-- 6. Insert Payments (5 records)
INSERT INTO Payments (rental_id, amount, payment_date, payment_status) VALUES 
(1, 2000, '2026-04-01', 'Paid'),
(2, 2000, '2026-04-05', 'Paid'),
(3, 5000, '2026-04-10', 'Paid'),
(4, 5000, '2026-04-15', 'Pending'),
(5, 8000, '2026-04-20', 'Paid');

-- 7. Insert Reviews (5 records)
INSERT INTO Reviews (rental_id, customer_id, rating, comment, review_date) VALUES 
(1, 1, 5, 'Great car, very fuel efficient.', '2026-04-04'),
(2, 2, 4, 'Smooth ride, but car was slightly dusty.', '2026-04-07'),
(3, 3, 5, 'Thar is a beast! Loved the experience.', '2026-04-13'),
(4, 4, 4, 'Mercedes was excellent, but pickup was slow.', '2026-04-17'),
(5, 5, 5, 'Tesla was futuristic. Autopilot was amazing.', '2026-04-23');
