-- ============================================================
-- Hear Connect Speech & Hearing Clinic — database schema + seed
-- Import with:  mysql -u root -p < server/schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS hear_connect
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE hear_connect;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS product_images;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS services;
DROP TABLE IF EXISTS site_settings;
DROP TABLE IF EXISTS admins;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------- admins ----------
CREATE TABLE admins (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email         VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admins_email (email)
) ENGINE = InnoDB;

-- ---------- products ----------
CREATE TABLE products (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(190) NOT NULL,
  slug        VARCHAR(190) NOT NULL,
  description TEXT NULL,
  price       DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  mrp         DECIMAL(10, 2) NULL,
  stock       INT NOT NULL DEFAULT 0,
  category    VARCHAR(80) NOT NULL DEFAULT 'General',
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_slug (slug),
  KEY idx_products_active (is_active),
  KEY idx_products_category (category)
) ENGINE = InnoDB;

-- ---------- product_images ----------
CREATE TABLE product_images (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id INT UNSIGNED NOT NULL,
  image_url  VARCHAR(500) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_product_images_product (product_id),
  CONSTRAINT fk_product_images_product
    FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------- services ----------
CREATE TABLE services (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title       VARCHAR(190) NOT NULL,
  description TEXT NULL,
  image       VARCHAR(500) NULL,
  PRIMARY KEY (id)
) ENGINE = InnoDB;

-- ---------- orders ----------
CREATE TABLE orders (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_no       VARCHAR(20) NOT NULL,
  customer_name  VARCHAR(120) NOT NULL,
  phone          VARCHAR(20) NOT NULL,
  email          VARCHAR(190) NOT NULL,
  address        TEXT NOT NULL,
  total          DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  payment_method ENUM ('qr', 'online') NOT NULL DEFAULT 'qr',
  payment_status ENUM ('pending', 'paid', 'rejected') NOT NULL DEFAULT 'pending',
  order_status   ENUM ('new', 'confirmed', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'new',
  txn_id         VARCHAR(120) NULL,
  payment_proof  VARCHAR(500) NULL,
  email_status   ENUM ('pending', 'sent', 'partial', 'failed') NOT NULL DEFAULT 'pending',
  rejection_reason VARCHAR(500) NULL,
  confirmed_at   TIMESTAMP NULL DEFAULT NULL,
  is_seen        TINYINT(1) NOT NULL DEFAULT 0,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_order_no (order_no),
  KEY idx_orders_payment_status (payment_status),
  KEY idx_orders_order_status (order_status),
  KEY idx_orders_created_at (created_at),
  KEY idx_orders_is_seen (is_seen)
) ENGINE = InnoDB;

-- ---------- order_items ----------
CREATE TABLE order_items (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id   INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NULL,
  name       VARCHAR(190) NOT NULL,
  price      DECIMAL(10, 2) NOT NULL,
  qty        INT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_order_items_order (order_id),
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product
    FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE SET NULL
) ENGINE = InnoDB;

-- ---------- site_settings ----------
CREATE TABLE site_settings (
  `key`   VARCHAR(64) NOT NULL,
  `value` TEXT NULL,
  PRIMARY KEY (`key`)
) ENGINE = InnoDB;

-- ============================================================
-- Seed data
-- ============================================================

-- Admin login: admin@hearconnect.in / admin123  (change after first login)
INSERT INTO admins (email, password_hash) VALUES
  ('admin@hearconnect.in', '$2b$10$zNyfxUzxD82i6LFXnn3NiOhmf9yAf96Vb3CwR5Z7bf08MFrAjSzXS');

INSERT INTO products (id, name, slug, description, price, mrp, stock, category, is_active) VALUES
  (1,
   'Behind-the-Ear Digital Hearing Aid',
   'behind-the-ear-digital-hearing-aid',
   'A dependable everyday hearing aid with four listening programs, noise reduction and a comfortable behind-the-ear fit. Suitable for mild to moderate hearing loss. Includes a carrying case, cleaning brush and a pack of size-13 batteries.',
   8900.00, 11500.00, 12, 'Hearing Aids', 1),
  (2,
   'Rechargeable RIC Hearing Aid',
   'rechargeable-ric-hearing-aid',
   'Receiver-in-canal hearing aid with a full-day rechargeable battery, feedback cancellation and discreet thin tubing. Fitted and programmed in clinic by our audiologist after your hearing assessment.',
   18500.00, 22000.00, 6, 'Hearing Aids', 1),
  (3,
   'Speech Therapy Home Practice Kit',
   'speech-therapy-home-practice-kit',
   'A therapist-designed set of flashcards, sound cards, picture boards and a practice planner for daily speech exercises at home. Recommended alongside your child''s therapy sessions.',
   2450.00, 2999.00, 20, 'Speech Therapy', 1),
  (4,
   'Hearing Aid Drying & Storage Box',
   'hearing-aid-drying-storage-box',
   'Moisture-absorbing storage box that protects hearing aids from humidity and extends battery and component life. Comes with a replaceable desiccant pod and a compact travel lid.',
   1200.00, 1500.00, 15, 'Accessories', 1),
  (5,
   'Ear Care Cleaning Kit',
   'ear-care-cleaning-kit',
   'Gentle ear-care kit with a soft wax pick, bulb syringe, wipes and a protective pouch. Ideal for keeping earmoulds and hearing aid domes clean between clinic visits.',
   650.00, 850.00, 30, 'Accessories', 1);

INSERT INTO product_images (product_id, image_url, sort_order) VALUES
  (1, 'https://placehold.co/900x900?text=Hearing+Aid', 0),
  (1, 'https://placehold.co/900x900?text=Carry+Case', 1),
  (2, 'https://placehold.co/900x900?text=RIC+Hearing+Aid', 0),
  (2, 'https://placehold.co/900x900?text=Charger', 1),
  (3, 'https://placehold.co/900x900?text=Speech+Kit', 0),
  (4, 'https://placehold.co/900x900?text=Drying+Box', 0),
  (5, 'https://placehold.co/900x900?text=Cleaning+Kit', 0);

INSERT INTO services (title, description, image) VALUES
  ('Hearing Assessment & Audiometry',
   'A full diagnostic session including otoscopy, pure-tone audiometry, speech audiometry and tympanometry. You leave with a clear audiogram and a written explanation of what it means.',
   'https://placehold.co/1000x700?text=Hearing+Assessment'),
  ('Speech & Language Therapy',
   'One-to-one therapy for children and adults with delayed speech, articulation difficulties, stammering or language delay, with home practice plans after every session.',
   'https://placehold.co/1000x700/E3EBE1/2C4D3B?text=Speech+Therapy'),
  ('Hearing Aid Fitting & Repair',
   'Trial and fitting of digital hearing aids programmed to your audiogram, plus cleaning, servicing and repair of devices you already own — from any brand.',
   'https://placehold.co/1000x700/EFE7D8/2C4D3B?text=Hearing+Aid+Fitting'),
  ('Tinnitus & Ear Care Consultation',
   'Assessment and management for ringing in the ears, ear wax removal, and guidance on protecting your hearing at work, at home and while listening to music.',
   'https://placehold.co/1000x700/F1EDE3/2C4D3B?text=Ear+Care');

INSERT INTO site_settings (`key`, `value`) VALUES
  ('phone', '+91 98765 43210'),
  ('email', 'care@hearconnect.in'),
  ('address', '2nd Floor, Shreeji Arcade, Station Road, Ahmedabad, Gujarat 380009'),
  ('hours', 'Mon – Sat, 9:30 AM – 7:00 PM'),
  ('map_link', 'https://www.google.com/maps?q=Station+Road+Ahmedabad'),
  ('facebook', 'https://facebook.com/hearconnect'),
  ('instagram', 'https://instagram.com/hearconnect'),
  ('whatsapp', '+919876543210'),
  ('upi_id', 'hearconnect@upi'),
  ('payment_qr_image', '');
