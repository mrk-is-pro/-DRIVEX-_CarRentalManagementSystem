CREATE DATABASE IF NOT EXISTS car_rental;
USE car_rental;

DROP TABLE IF EXISTS Bookings;
DROP TABLE IF EXISTS Cars;
DROP TABLE IF EXISTS Customers;
DROP TABLE IF EXISTS Admins;

-- Customers table for authentication and profile
CREATE TABLE IF NOT EXISTS Customers (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(15),
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL
);

-- Admins table for admin dashboard access
CREATE TABLE IF NOT EXISTS Admins (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL
);

-- Cars table
CREATE TABLE IF NOT EXISTS Cars (
    car_id INT AUTO_INCREMENT PRIMARY KEY,
    model VARCHAR(100) NOT NULL,
    brand VARCHAR(100) NOT NULL,
    price_per_day INT NOT NULL,
    car_status VARCHAR(20) DEFAULT 'Available',
    image_url VARCHAR(255)
);

-- Bookings table with relationships
CREATE TABLE IF NOT EXISTS Bookings (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    car_id INT,
    customer_id INT,
    booking_date DATE,
    return_date DATE,
    total_cost INT,
    status VARCHAR(20) DEFAULT 'Confirmed',
    FOREIGN KEY (car_id) REFERENCES Cars(car_id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES Customers(customer_id) ON DELETE CASCADE
);

-- Insert dummy Admin (Password: admin123)
-- The password is symmetrically hashed using bcrypt
INSERT IGNORE INTO Admins (name, email, password) VALUES 
('Super Admin', 'admin@carrental.com', '$2b$10$wE4I/oY8Q9e8h6MpwRzLJeKq9l2J6Q8K2A.u7z0o5/e9w3q2I3D2O');

-- Insert dummy Cars
INSERT INTO Cars (model, brand, price_per_day, car_status, image_url) VALUES
('Swift', 'Maruti', 1000, 'Available', 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600'),
('i20', 'Hyundai', 1200, 'Available', 'https://images.unsplash.com/photo-1621007947382-bb3c39d4db87?auto=format&fit=crop&q=80&w=600'),
('City', 'Honda', 2000, 'Available', 'https://images.unsplash.com/photo-1590362891991-f776e747a58f?auto=format&fit=crop&q=80&w=600'),
('Nexon', 'Tata', 1500, 'Available', 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=600');
