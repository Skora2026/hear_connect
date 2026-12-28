-- ============================================================
-- Hear Connect LLP — database schema + seed
-- Import with:  mysql -u root -p < server/schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS hear_connect
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE hear_connect;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS enquiries;
DROP TABLE IF EXISTS consent_logs;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS product_images;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS posts;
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
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name         VARCHAR(190) NOT NULL,
  slug         VARCHAR(190) NOT NULL,
  description  TEXT NULL,
  price        DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  mrp          DECIMAL(10, 2) NULL,
  stock        INT NOT NULL DEFAULT 0,
  category     VARCHAR(80) NOT NULL DEFAULT 'General',
  -- Catalogue attributes taken from the manufacturer model sheets. price = 0 means the device is
  -- quoted at the fitting (the shop never charges a guessed amount).
  brand        VARCHAR(60) NULL,
  style        VARCHAR(80) NULL,
  battery      VARCHAR(160) NULL,
  tech_levels  VARCHAR(160) NULL,
  hearing_loss VARCHAR(160) NULL,
  features     TEXT NULL,
  is_active    TINYINT(1) NOT NULL DEFAULT 1,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_slug (slug),
  KEY idx_products_active (is_active),
  KEY idx_products_category (category),
  KEY idx_products_brand (brand)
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
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title        VARCHAR(190) NOT NULL,
  slug         VARCHAR(190) NOT NULL,
  category     VARCHAR(80) NOT NULL DEFAULT 'Audiology',
  summary      VARCHAR(500) NULL,
  description  TEXT NULL,
  highlights   TEXT NULL,
  price_note   VARCHAR(190) NULL,
  image        VARCHAR(500) NULL,
  image_alt    VARCHAR(190) NULL,
  sort_order   INT NOT NULL DEFAULT 0,
  is_active    TINYINT(1) NOT NULL DEFAULT 1,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_services_slug (slug),
  KEY idx_services_active (is_active),
  KEY idx_services_category (category)
) ENGINE = InnoDB;

-- ---------- posts (blog articles and standalone pages) ----------
CREATE TABLE posts (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title            VARCHAR(190) NOT NULL,
  slug             VARCHAR(190) NOT NULL,
  content_type     ENUM ('blog', 'page') NOT NULL DEFAULT 'blog',
  excerpt          VARCHAR(500) NULL,
  content          MEDIUMTEXT NULL,
  image            VARCHAR(500) NULL,
  image_alt        VARCHAR(190) NULL,
  meta_title       VARCHAR(190) NULL,
  meta_description VARCHAR(320) NULL,
  meta_keywords    VARCHAR(500) NULL,
  canonical_url    VARCHAR(500) NULL,
  is_published     TINYINT(1) NOT NULL DEFAULT 1,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_posts_slug (slug),
  KEY idx_posts_type (content_type),
  KEY idx_posts_published (is_published)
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
  consent_at     TIMESTAMP NULL DEFAULT NULL,
  consent_version VARCHAR(32) NULL,
  guardian_confirmed TINYINT(1) NOT NULL DEFAULT 0,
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

-- ---------- enquiries (messages from the contact form and consultation bookings) ----------
CREATE TABLE enquiries (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  source             ENUM ('contact', 'consultation') NOT NULL DEFAULT 'contact',
  name               VARCHAR(120) NOT NULL,
  phone              VARCHAR(30) NOT NULL,
  email              VARCHAR(190) NULL,
  message            TEXT NOT NULL,
  is_minor           TINYINT(1) NOT NULL DEFAULT 0,
  guardian_confirmed TINYINT(1) NOT NULL DEFAULT 0,
  status             ENUM ('new', 'contacted', 'closed') NOT NULL DEFAULT 'new',
  email_status       ENUM ('pending', 'sent', 'failed') NOT NULL DEFAULT 'pending',
  created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_enquiries_status (status),
  KEY idx_enquiries_source (source),
  KEY idx_enquiries_created_at (created_at)
) ENGINE = InnoDB;

-- ---------- consent_logs (DPDP Act consent timestamps without storing extra PII) ----------
CREATE TABLE consent_logs (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  source             ENUM ('contact', 'consultation', 'order') NOT NULL,
  contact_hash       VARCHAR(64) NULL,
  consent_version    VARCHAR(32) NOT NULL DEFAULT '2026-12',
  guardian_confirmed TINYINT(1) NOT NULL DEFAULT 0,
  consent_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_consent_logs_source (source),
  KEY idx_consent_logs_at (consent_at)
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
-- Product data and images come from the client's Unitron/Phonak pack
-- (public/media/... is generated by `npm run media:import`).
-- ============================================================

-- Admin login is created from server/.env with: cd server && npm run create-admin

INSERT INTO products
  (id, name, slug, description, price, mrp, stock, category, brand, style, battery, tech_levels, hearing_loss, features, is_active)
VALUES
  (1,
   'Unitron Moxi V-R',
   'unitron-moxi-v-r',
   'Unitron''s smallest rechargeable receiver-in-canal hearing aid on the Vivante platform with direct connectivity, AutoFocus 360, HyperFocus, Tap Control and Flex:upgrade.\nJune 2026 MRP — Moxi V-R (unit incl. Charger / 2-aid kit): V1-R ₹62,000 / ₹1,04,000 · V3-R ₹73,000 / ₹1,26,000 · V5-R ₹1,16,000 / ₹2,12,000 · V7-R ₹2,05,000 / ₹3,90,000 · V9-R ₹3,02,000 / ₹5,84,000. Standalone Moxi V Charger: ₹10,000.',
   62000.00, NULL, 8, 'Hearing Aids', 'Unitron', 'Receiver-in-canal (RIC), rechargeable',
   'Rechargeable lithium-ion (Moxi V Charger included; standalone ₹10,000)',
   'Moxi V9-R (20 ch), V7-R (20 ch), V5-R (16 ch), V3-R (12 ch), V1-R (12 ch)',
   'Mild to profound (S-47, M-51, P-59, UP-71 receivers)',
   'AutoFocus 360; HyperFocus; 360 Conversation in Car; Tap Control; direct Bluetooth with universal connectivity; IP68; FLEX:TRIAL & Flex:upgrade; 6 colours', 1),

  (2,
   'Unitron Moxi V-312',
   'unitron-moxi-v-312',
   'The disposable-battery version of Moxi V-R for anyone who prefers changing a size 312 cell (PowerOne 312 MF 6-pack ₹240) over a charging case, built on the Vivante platform with direct Bluetooth streaming, HyperFocus and Remote Plus app support.\nNot listed in the June 2026 MRP sheet — current clinic pricing is confirmed at your fitting (for current June 2026 battery-operated pricing, ask about Unitron Ativo RIC/BTE from ₹37,000 per unit).',
   0.00, NULL, 0, 'Hearing Aids', 'Unitron', 'Receiver-in-canal (RIC), size 312 battery',
   'Size 312 zinc-air (disposable; PowerOne 312 MF 6-pack ₹240)',
   'V9, V7, V5, V3',
   'Mild to profound (S, M, P and UP receivers)',
   'Universal Bluetooth streaming; HyperFocus; Remote Plus app support; FLEX:TRIAL & Flex:upgrade', 1),

  (3,
   'Unitron Moxi S-R',
   'unitron-moxi-s-r',
   'Built on the Unitron Smile platform with Integra OS and a newly designed water-resistant rechargeable housing, combining AntiShock, Pinna Effect 2, Tinnitus Masker and 14-day FLEX:TRIAL & Flex:upgrade (S1 to S9 tier upgrades without changing hardware).\nJune 2026 MRP — Moxi S-R (unit incl. ChargerGo / 2-aid kit): S1-R ₹81,000 / ₹1,26,000 · S3-R ₹91,000 / ₹1,46,000 · S5-R ₹1,34,000 / ₹2,32,000 · S7-R ₹2,23,000 / ₹4,10,000 · S9-R ₹3,23,000 / ₹6,10,000. Standalone ChargerGo RIC S: ₹18,000.',
   81000.00, NULL, 8, 'Hearing Aids', 'Unitron', 'Receiver-in-canal (RIC), rechargeable',
   'Rechargeable lithium-ion (ChargerGo RIC S included; standalone ₹18,000)',
   'Moxi S9-R (20 ch), S7-R (20 ch), S5-R (16 ch), S3-R (12 ch), S1-R (12 ch)',
   'Mild to profound (S-47, M-51, P-59, UP-71 receivers)',
   'Integra OS; AntiShock & Wind Control; AutoFocus 360 & HyperFocus (S9); Tap Control (S3–S9); Pinna Effect 2; Tinnitus Masker; RogerDirect & Remote Plus app; FLEX:TRIAL', 1),

  (4,
   'Unitron Stride V-PR',
   'unitron-stride-v-pr',
   'Unitron''s rechargeable power behind-the-ear hearing aid on the Vivante platform with direct connectivity, built for users who need more gain and acoustic coupling than a receiver-in-canal device.\nJune 2026 MRP — Stride V-PR (unit incl. Charger / 2-aid kit): V1-PR ₹60,000 / ₹1,04,000 · V3-PR ₹71,000 / ₹1,26,000 · V5-PR ₹1,14,000 / ₹2,12,000 · V7-PR ₹2,03,000 / ₹3,90,000 · V9-PR ₹3,00,000 / ₹5,84,000. Charger Combi BTE 2: ₹8,000; battery-operated Stride V-UP from ₹46,000/unit.',
   60000.00, NULL, 8, 'Hearing Aids', 'Unitron', 'Behind-the-ear (BTE), rechargeable power',
   'Rechargeable lithium-ion (Unitron Charger Combi BTE 2 included; standalone ₹8,000)',
   'Stride V9-PR (20 ch), V7-PR (20 ch), V5-PR (16 ch), V3-PR (12 ch), V1-PR (12 ch)',
   'Mild to severe-profound (P-68 receiver / Slim Tube; UP-84 on Stride V-UP)',
   'AutoFocus 360; HyperFocus; direct universal Bluetooth; Tap Control; IP68; FLEX:TRIAL & Flex:upgrade; 6 colours', 1),

  (5,
   'Phonak Audéo Infinio',
   'phonak-audeo-infinio',
   'Phonak''s rechargeable receiver-in-canal (RIC) Infinio range powered by AutoSense OS 7.0 and SmartSpeech Technology, supplied with its charging case and accessories for direct Bluetooth calls, TV and music streaming.\nJune 2026 MRP — Audéo R Infinio (unit incl. Charger / kit): I 30-R ₹89,000 / ₹1,54,000 · I 50-R ₹1,40,000 / ₹2,56,000 · I 70-R ₹2,34,000 / ₹4,44,000 · I 90-R ₹3,47,000 / ₹6,70,000 (ChargerGo add-on available). Audéo Sphere Infinio (incl. ChargerGo): 70-Sphere ₹3,13,000 / ₹5,90,000 · 90-Sphere ₹4,55,500 / ₹8,75,000.',
   89000.00, NULL, 8, 'Hearing Aids', 'Phonak', 'Receiver-in-canal (RIC), rechargeable',
   'Rechargeable lithium-ion (Charger RIC or ChargerGo Infinio)',
   'I 90-R / 90-Sphere (20 ch, 3–4 yrs), I 70-R / 70-Sphere (20 ch, 3–4 yrs), I 50-R (16 ch, 2 yrs), I 30-R (12 ch, 2 yrs)',
   'Mild to profound (S-47, M-51, P-59, UP-71 receivers)',
   'AutoSense OS 7.0; SmartSpeech Technology; WindBlock, SoundRecover2, WhistleBlock & Tinnitus Balance; Roger Technology; SpeechSensor, StereoZoom 2.0 & Tap Control on 70/90; Spheric Speech Clarity 2.0 on Sphere; 2–4 yrs warranty', 1),

  (6,
   'Phonak Naída L-PR',
   'phonak-naida-l-pr',
   'A rechargeable power behind-the-ear aid from Phonak''s Lumity range powered by AutoSense OS 5.0 and SmartSpeech Technology, built for high gain with universal Bluetooth connectivity and myPhonak app support.\nJune 2026 MRP — Naída L-PR (unit incl. Charger Combi BTE 2 / 2-aid kit): L30-PR ₹77,000 / ₹1,38,000 · L50-PR ₹1,28,000 / ₹2,40,000 · L70-PR ₹2,18,000 / ₹4,20,000 · L90-PR ₹3,23,000 / ₹6,30,000. Standalone Charger Combi BTE 2: ₹8,000 (1 yr warranty); compatible CROS L-R: ₹55,000.',
   77000.00, NULL, 8, 'Hearing Aids', 'Phonak', 'Behind-the-ear (BTE), rechargeable power',
   'Rechargeable lithium-ion (Charger Combi BTE 2 included)',
   'Naída L90-PR (20 ch, 3 yrs), L70-PR (20 ch, 3 yrs), L50-PR (16 ch, 2 yrs), L30-PR (12 ch, 2 yrs)',
   'Mild to profound (P-69, SP-81, UP-84 receivers; SlimTube 4.0 / HE11 680)',
   'AutoSense OS 5.0; SmartSpeech Technology; universal Bluetooth streaming; Roger & myPhonak app compatible; WindBlock, SoundRecover2, WhistleBlock & Tinnitus Balance; 2–3 yrs device warranty', 1),

  (7,
   'Phonak Naída L-UP',
   'phonak-naida-l-up',
   'The ultra-power Naída Lumity behind-the-ear aid for severe to profound hearing loss where maximum gain and acoustic coupling matter most, running on a size 675 zinc-air battery with telecoil and multi-function button.\nJune 2026 MRP — Naída L-UP (per unit): L30-UP ₹63,000 · L50-UP ₹1,13,000 · L70-UP ₹1,95,000 · L90-UP ₹3,00,000 (super-power Naída L-SP shares identical unit pricing). Fitted in clinic with custom earmoulds or HE11 680 coupling.',
   63000.00, NULL, 8, 'Hearing Aids', 'Phonak', 'Behind-the-ear (BTE), ultra power',
   'Size 675 zinc-air (disposable; PowerOne 675 MF 6-pack ₹240)',
   'Naída L90-UP (20 ch, 3 yrs), L70-UP (20 ch, 3 yrs), L50-UP (16 ch, 2 yrs), L30-UP (12 ch, 2 yrs)',
   'Severe to profound (UP-84 receiver; SlimTube 4.0 / HE11 680)',
   'AutoSense OS 5.0; SmartSpeech Technology; UP-84 ultra-power output; universal Bluetooth streaming; telecoil & multi-function button; Roger compatible; 2–3 yrs warranty', 1),

  (8,
   'Phonak Virto P',
   'phonak-virto-p',
   'Custom in-the-ear hearing aids built from an impression of your ear canal across Virto P-312 (ITC) and discreet non-wireless P-312 NW O and P-10 NW O (CIC) shells, powered by AutoSense OS 4.0.\nJune 2026 MRP — Virto P (per unit across P-312 ITC, P-312 NW O & P-10 NW O): P30 ₹55,000 · P50 ₹1,05,000 · P70 ₹1,80,000 · P90 ₹2,80,000. Also available in clinic: rechargeable Virto I-R from ₹84,000/unit incl. charger and Virto I-10 NW O from ₹60,000/unit.',
   55000.00, NULL, 8, 'Hearing Aids', 'Phonak', 'Custom in-the-ear: ITC (P-312) and CIC (P-312 NW O, P-10 NW O)',
   'Size 312 or 10 zinc-air (by shell; PowerOne 6-pack ₹240)',
   'Virto P90 (20 ch, 3 yrs), P70 (20 ch, 3 yrs), P50 (16 ch, 2 yrs), P30 (12 ch, 2 yrs)',
   'Mild to profound (M-40, P-50, SP-60; UP-70 available in ITC)',
   'AutoSense OS 4.0; custom shell from ear impression; Bluetooth streaming on Virto P-312 ITC; WindBlock, SoundRecover2, WhistleBlock, NoiseBlock, RogerDirect & Tinnitus Balance; 2–3 yrs warranty', 1),

  (9,
   'Phonak Roger On 3',
   'phonak-roger-on',
   'A versatile Roger wireless microphone dedicated for conversations where background noise is present — ideal for meetings, classrooms or noisy restaurants, worn clipped to a speaker or placed on the table.\nJune 2026 MRP — ₹1,25,000 per unit (unlimited receivers included). Pairs directly with RogerDirect-enabled aids, or via Roger NeckLoop 03 (₹36,000) for T-coil devices or Roger X 03 universal receiver (₹19,000).',
   125000.00, NULL, 8, 'Accessories', 'Phonak', 'Roger wireless microphone (unlimited receivers)',
   'Rechargeable, charges in its docking station', 'Not applicable (Unlimited receivers)', 'Works alongside Roger-compatible hearing aids',
   'Unlimited Roger receivers; directional pointing and table microphone modes; clip, lanyard and charging dock included', 1),

  (10,
   'Phonak Roger Select 3',
   'phonak-roger-select',
   'An adaptive disc-shaped Roger microphone suitable for all listening situations — place it in the centre of a table and it automatically focuses on whoever is speaking during family meals, car journeys or small meetings.\nJune 2026 MRP — ₹1,05,000 per unit (unlimited receivers included). Works with RogerDirect-enabled hearing aids or via Roger NeckLoop 03 (₹36,000) / Roger X 03 (₹19,000).',
   105000.00, NULL, 8, 'Accessories', 'Phonak', 'Roger adaptive table microphone (unlimited receivers)',
   'Rechargeable, charges in its docking station', 'Not applicable (Unlimited receivers)', 'Works alongside Roger-compatible hearing aids',
   'Unlimited Roger receivers; multi-beam adaptive table microphone; docking station and lanyard included', 1),

  (11,
   'Phonak TV Connector',
   'phonak-tv-connector',
   'Enhance the TV listening experience with a compact streamer that plugs into your television and sends sound directly to compatible hearing aids at your own independent volume.\nJune 2026 MRP — ₹17,500 per unit. Connects over optical, 3.5 mm or HDMI audio; other Phonak wireless accessories include PartnerMic (₹22,000) and Remote Control (₹12,000).',
   17500.00, NULL, 10, 'Accessories', 'Phonak', 'TV audio streamer',
   'Mains powered', 'Not applicable', 'Works alongside compatible Phonak wireless hearing aids',
   'Optical, 3.5 mm and HDMI audio inputs; direct wireless pairing to hearing aids; independent TV volume', 1),

  (12,
   'Unitron Moxi V-RT',
   'unitron-moxi-v-rt',
   'The telecoil-equipped rechargeable RIC on Unitron''s Vivante platform with Integra OS, AutoFocus 360, HyperFocus, Tap Control and direct universal Bluetooth connectivity.\nIndicative India MRP — Pair Kit: ₹1,30,000 - ₹6,00,000 (est.); clinic confirms exact V3-RT to V9-RT tier pricing at fitting.',
   0.00, NULL, 0, 'Hearing Aids', 'Unitron', 'Receiver-in-canal (RIC) with Telecoil, rechargeable',
   'Rechargeable lithium-ion (~24 hrs; Moxi V Charger compatible)',
   'Moxi V9-RT, V7-RT, V5-RT, V3-RT',
   'Mild to profound (S, M, P, UP receivers)',
   'Built-in Telecoil for hearing loops; AutoFocus 360; HyperFocus; Tap Control; universal Bluetooth; IP68 rated; FLEX:TRIAL & Flex:upgrade', 1),

  (13,
   'Unitron Moxi V-RS',
   'unitron-moxi-v-rs',
   'Unitron''s slim rechargeable receiver-in-canal hearing aid on the Vivante platform, featuring a contoured slimline shell and compact Moxi V-RS charging case alongside Integra OS sound processing and universal Bluetooth.\nPricing confirmed in clinic across Vivante V3-RS to V9-RS technology tiers.',
   0.00, NULL, 0, 'Hearing Aids', 'Unitron', 'Slim Receiver-in-canal (Slim-RIC), rechargeable',
   'Rechargeable lithium-ion (Slim Moxi V-RS Charger case)',
   'Vivante V9-RS, V7-RS, V5-RS, V3-RS',
   'Mild to profound (S, M, P, UP receivers)',
   'Slim-RIC ergonomic shell; Integra OS; AutoFocus 360; HyperFocus; Tap Control; universal Bluetooth; FLEX:TRIAL & Flex:upgrade', 1),

  (14,
   'Unitron Moxi S-RT',
   'unitron-moxi-s-rt',
   'Built on Unitron''s Smile platform with Integra OS and a built-in Telecoil for loop systems, pairing extended Bluetooth range with AntiShock, Wind Control and Tap Control.\nIndicative India MRP — Pair Kit: ₹1,55,000 - ₹6,25,000 (est.); clinic confirms exact S3-RT to S9-RT tier pricing at fitting.',
   0.00, NULL, 0, 'Hearing Aids', 'Unitron', 'Receiver-in-canal (RIC) with Telecoil, rechargeable',
   'Rechargeable lithium-ion (ChargerGo compatible)',
   'Moxi S9-RT, S7-RT, S5-RT, S3-RT',
   'Mild to profound (S, M, P, UP receivers)',
   'Built-in Telecoil for hearing loops; Smile Integra OS; extended Bluetooth range; AntiShock & Wind Control; Tap Control; Find My Device; FLEX:TRIAL', 1),

  (15,
   'Unitron Stride V-M',
   'unitron-stride-v-m',
   'Unitron''s compact Mini behind-the-ear hearing aid on the Vivante platform, combining universal Bluetooth connectivity and HyperFocus noise reduction with disposable size 312 batteries.\nIndicative India MRP — Per Unit: ₹50,000 - ₹2,90,000 (est.); clinic confirms exact V1 to V9 tier pricing at fitting.',
   0.00, NULL, 0, 'Hearing Aids', 'Unitron', 'Mini Behind-the-ear (BTE), size 312 battery',
   'Size 312 zinc-air (disposable; PowerOne 312 MF 6-pack ₹240)',
   'Stride V9-M, V7-M, V5-M, V3-M, V1-M',
   'Mild to severe-profound',
   'Ergonomic Mini BTE fit; Vivante Integra OS; universal Bluetooth connectivity; HyperFocus noise reduction; Telecoil option; IP68 rated', 1),

  (16,
   'Unitron Stride V-SP',
   'unitron-stride-v-sp',
   'Unitron''s standard power behind-the-ear hearing aid on the Vivante platform using a long-lasting size 13 battery, built with universal Bluetooth streaming, HyperFocus and optional telecoil.\nIndicative India MRP — Per Unit: ₹50,000 - ₹2,90,000 (est.); clinic confirms exact V1 to V9 tier pricing at fitting.',
   0.00, NULL, 0, 'Hearing Aids', 'Unitron', 'Standard Power Behind-the-ear (BTE), size 13 battery',
   'Size 13 zinc-air (disposable; PowerOne 13 MF 6-pack ₹240)',
   'Stride V9-SP, V7-SP, V5-SP, V3-SP, V1-SP',
   'Moderate to severe-profound',
   'Ergonomic Standard Power BTE fit; Vivante Integra OS; universal Bluetooth connectivity; HyperFocus noise reduction; Telecoil option; IP68 rated', 1),

  (17,
   'Unitron Stride V-UP',
   'unitron-stride-v-up',
   'Unitron''s ultra-power Vivante behind-the-ear hearing aid engineered for severe to profound hearing loss, running on a size 675 battery with telecoil and multi-function control.\nIndicative India MRP — Per Unit: ₹46,000 - ₹2,95,000 · Pair (2 x 1 ear): ₹92,000 - ₹5,90,000 across V1-UP to V9-UP.',
   46000.00, NULL, 8, 'Hearing Aids', 'Unitron', 'Ultra-Power Behind-the-ear (BTE), size 675 battery',
   'Size 675 zinc-air (disposable; PowerOne 675 MF 6-pack ₹240)',
   'Stride V9-UP, V7-UP, V5-UP, V3-UP, V1-UP',
   'Severe to profound (UP-84)',
   'Maximum amplification & output; Vivante Integra OS; built-in Telecoil; multi-function button; IP68 water/dust resistant', 1),

  (18,
   'Phonak Audéo Lumity',
   'phonak-audeo-lumity',
   'Phonak''s rechargeable receiver-in-canal Lumity series powered by AutoSense OS 5.0 and SmartSpeech Technology for clearer speech understanding in noise, paired with Charger Case Ease and universal Bluetooth connectivity.\nClinic fitting confirms exact L30-R to L90-R technology tier pricing.',
   0.00, NULL, 0, 'Hearing Aids', 'Phonak', 'Receiver-in-canal (RIC), rechargeable',
   'Rechargeable lithium-ion (Phonak Charger Case Ease)',
   'Audéo L90-R (20 ch), L70-R (20 ch), L50-R (16 ch), L30-R (12 ch)',
   'Mild to profound (S, M, P, UP receivers)',
   'AutoSense OS 5.0; SmartSpeech Technology; universal Bluetooth hands-free calls & streaming; StereoZoom 2.0 & SpeechSensor; myPhonak app & RogerDirect', 1),

  (19,
   'Phonak Virto P-Titanium',
   'phonak-virto-p-titanium',
   'Phonak''s custom invisible-in-canal (IIC) hearing aid 3D-printed from medical-grade titanium for ultra-thin, high-strength discreetness, powered by AutoSense OS 4.0 and a size 10 zinc-air battery.\nCustom shell pricing is confirmed in clinic after ear-canal impression.',
   0.00, NULL, 0, 'Hearing Aids', 'Phonak', 'Custom in-the-ear (IIC Titanium, invisible-in-canal)',
   'Size 10 zinc-air (disposable; PowerOne 10 MF 6-pack ₹240)',
   'Virto P90-Titanium (20 ch), P70-Titanium (20 ch)',
   'Mild to severe',
   '3D-printed medical-grade titanium IIC shell; AutoSense OS 4.0; WindBlock; SoundRecover2; WhistleBlock; NoiseBlock; custom ear impression', 1);

INSERT INTO product_images (product_id, image_url, sort_order) VALUES
  (1, '/media/products/unitron-moxi-v-r/01-front.webp', 0),
  (1, '/media/products/unitron-moxi-v-r/02-pewter.webp', 1),
  (1, '/media/products/unitron-moxi-v-r/03-charger.webp', 2),
  (1, '/media/products/unitron-moxi-v-r/04-family.webp', 3),

  (2, '/media/products/unitron-moxi-v-312/01-front.webp', 0),
  (2, '/media/products/unitron-moxi-v-312/02-espresso.webp', 1),
  (2, '/media/products/unitron-moxi-v-312/03-sand.webp', 2),

  (3, '/media/products/unitron-moxi-s-r/01-front.webp', 0),
  (3, '/media/products/unitron-moxi-s-r/02-chargergo.webp', 1),
  (3, '/media/products/unitron-moxi-s-r/03-charger.webp', 2),

  (4, '/media/products/unitron-stride-v-pr/01-front.webp', 0),
  (4, '/media/products/unitron-stride-v-pr/02-graphite.webp', 1),
  (4, '/media/products/unitron-stride-v-pr/03-sand.webp', 2),

  (5, '/media/products/phonak-audeo-infinio/01-front.webp', 0),
  (5, '/media/products/phonak-audeo-infinio/02-lifestyle.webp', 1),
  (5, '/media/products/phonak-audeo-infinio/03-box-contents.webp', 2),

  (6, '/media/products/phonak-naida-l-pr/01-front.webp', 0),
  (6, '/media/products/phonak-naida-l-pr/02-graphite.webp', 1),
  (6, '/media/products/phonak-naida-l-pr/03-black.webp', 2),

  (7, '/media/products/phonak-naida-l-up/01-front.webp', 0),
  (7, '/media/products/phonak-naida-l-up/02-beige.webp', 1),
  (7, '/media/products/phonak-naida-l-up/03-graphite.webp', 2),

  (8, '/media/products/phonak-virto-p/01-front.webp', 0),
  (8, '/media/products/phonak-virto-p/02-cic.webp', 1),
  (8, '/media/products/phonak-virto-p/03-mc.webp', 2),

  (9, '/media/products/phonak-roger-on/01-front.webp', 0),
  (9, '/media/products/phonak-roger-on/02-top.webp', 1),
  (9, '/media/products/phonak-roger-on/03-dock.webp', 2),

  (10, '/media/products/phonak-roger-select/01-front.webp', 0),
  (10, '/media/products/phonak-roger-select/02-angle.webp', 1),
  (10, '/media/products/phonak-roger-select/03-dock.webp', 2),

  (11, '/media/products/phonak-tv-connector/01-front.webp', 0),
  (11, '/media/products/phonak-tv-connector/02-angle.webp', 1),

  (12, '/media/products/unitron-moxi-v-rt/01-front.webp', 0),
  (12, '/media/products/unitron-moxi-v-rt/02-sand.webp', 1),
  (12, '/media/products/unitron-moxi-v-rt/03-charger.webp', 2),

  (13, '/media/products/unitron-moxi-v-rs/01-front.webp', 0),
  (13, '/media/products/unitron-moxi-v-rs/02-platinum.webp', 1),
  (13, '/media/products/unitron-moxi-v-rs/03-charger-open.webp', 2),
  (13, '/media/products/unitron-moxi-v-rs/04-charger-closed.webp', 3),

  (14, '/media/products/unitron-moxi-s-rt/01-front.webp', 0),
  (14, '/media/products/unitron-moxi-s-rt/02-chargergo.webp', 1),
  (14, '/media/products/unitron-moxi-s-rt/03-charger.webp', 2),

  (15, '/media/products/unitron-stride-v-m/01-front.webp', 0),
  (15, '/media/products/unitron-stride-v-m/02-lineup.webp', 1),

  (16, '/media/products/unitron-stride-v-sp/01-front.webp', 0),
  (16, '/media/products/unitron-stride-v-sp/02-bte-family.webp', 1),

  (17, '/media/products/unitron-stride-v-up/01-front.webp', 0),
  (17, '/media/products/unitron-stride-v-up/02-family.webp', 1),

  (18, '/media/products/phonak-audeo-lumity/01-front.webp', 0),
  (18, '/media/products/phonak-audeo-lumity/02-pair.webp', 1),
  (18, '/media/products/phonak-audeo-lumity/03-charger.webp', 2),

  (19, '/media/products/phonak-virto-p-titanium/01-front.webp', 0),
  (19, '/media/products/phonak-virto-p-titanium/02-right.webp', 1);

INSERT INTO services
  (title, slug, category, summary, description, highlights, price_note, image, image_alt, sort_order, is_active)
VALUES
  ('Speech & Language Assessment', 'speech-language-assessment', 'Speech Therapy',
   'A structured first appointment that identifies speech, language, voice or fluency needs and sets clear therapy goals.',
   'A speech-language pathologist reviews your concerns, case history and communication milestones, then completes standardised and play-based assessments. You leave with a profile of strengths and needs, agreed therapy goals and a written summary you can share with school or a doctor.',
   'Case history and communication review\nStandardised and play-based assessment\nWritten summary with therapy goals\nHome practice recommendations',
   'Duration and fee confirmed at booking.', '/media/services/speech-language-assessment.webp', 'Speech therapist using picture cards during an assessment', 10, 1),

  ('Speech Delay Assessment', 'speech-delay-assessment', 'Speech Therapy',
   'For children whose first words, vocabulary or sentences are later than expected for their age.',
   'We assess receptive and expressive language, oral-motor skills and social communication to understand why speech is delayed. Parents receive practical next steps, a home stimulation plan and a clear recommendation on whether therapy or a review is appropriate.',
   'Developmental and language milestone review\nPlay-based assessment for young children\nParent coaching and home plan\nSchool or paediatrician report on request',
   'Duration and fee confirmed at booking.', '/media/services/speech-delay-assessment.webp', 'Young child playing with alphabet blocks during a speech delay assessment', 20, 1),

  ('Articulation & Pronunciation Therapy', 'articulation-pronunciation-therapy', 'Speech Therapy',
   'Therapy for unclear speech, sound substitutions, lisps and pronunciation difficulties.',
   'Sessions target the specific sounds that make speech hard to understand, moving from isolated sounds to words, sentences and everyday conversation. Therapy is paced for the child or adult and includes home practice that fits the family routine.',
   'Targeted sound assessment\nStep-by-step sound practice\nCarry-over into conversation\nHome practice programme',
   'Session length and fee confirmed at booking.', '/media/services/articulation-pronunciation-therapy.webp', 'Speech therapist practising sounds with picture cards', 30, 1),

  ('Stammering / Stuttering Therapy', 'stammering-stuttering-therapy', 'Speech Therapy',
   'Evidence-informed support for children, teenagers and adults who stutter.',
   'We assess fluency, speaking situations and the emotional impact of stammering, then build a plan around your goals. Therapy may include fluency shaping, stuttering modification, confidence work and strategies for school, work and phone calls.',
   'Fluency and speaking-situation assessment\nIndividualised fluency strategies\nConfidence and communication work\nReviews and maintenance plan',
   'Session length and fee confirmed at booking.', '/media/services/stammering-stuttering-therapy.webp', 'Man covering his mouth while practising fluent speech', 40, 1),

  ('Language Development Therapy', 'language-development-therapy', 'Speech Therapy',
   'Building vocabulary, sentence structure, comprehension and social language skills.',
   'Therapy supports children and adults who need help understanding language or expressing ideas clearly. Activities are selected to match age and interests, with measurable goals and regular progress reviews shared with the family.',
   'Receptive and expressive language goals\nVocabulary and sentence-building work\nComprehension and social language practice\nProgress reviews with the family',
   'Session length and fee confirmed at booking.', '/media/services/language-development-therapy.webp', 'Parent reading a picture book with a child to build language', 50, 1),

  ('Child Speech Therapy', 'child-speech-therapy', 'Speech Therapy',
   'One-to-one speech and language therapy designed around a child''s age, interests and daily routine.',
   'Children learn best through play, so sessions combine structured practice with games, stories and movement. Parents are involved throughout and receive simple activities to continue at home between appointments.',
   'Child-led, play-based sessions\nParent coaching in every visit\nHome activities that fit daily routines\nSchool liaison when needed',
   'Session length and fee confirmed at booking.', '/media/services/child-speech-therapy.webp', 'Speech therapist working with a young girl in a clinic', 60, 1),

  ('Adult Speech & Language Therapy', 'adult-speech-language-therapy', 'Speech Therapy',
   'Support for adults with voice, fluency, language or communication difficulties after illness or injury.',
   'Assessment and therapy are adapted to the demands of adult life, including work, family conversations and community participation. Where appropriate, we coordinate goals with neurologists, ENT specialists or rehabilitation teams.',
   'Adult communication assessment\nFunctional goals for work and daily life\nVoice, fluency and language strategies\nCoordination with your medical team',
   'Session length and fee confirmed at booking.', '/media/services/adult-speech-language-therapy.webp', 'Adult patient in conversation during speech and language therapy', 70, 1),

  ('Voice Therapy', 'voice-therapy', 'Speech Therapy',
   'Assessment and therapy for hoarseness, vocal strain, pitch problems and voice fatigue.',
   'A voice assessment examines how the voice is produced and how vocal habits affect it. Therapy combines vocal hygiene, warm-ups, resonance and breath support, with onward referral to ENT when a medical review is needed.',
   'Voice use and vocal-habit assessment\nVocal hygiene and warm-up programme\nBreath, resonance and pitch work\nReferral to ENT when indicated',
   'Session length and fee confirmed at booking.', '/media/services/voice-therapy.webp', 'Voice therapy session using microphone practice', 80, 1),

  ('Communication Skills Training', 'communication-skills-training', 'Speech Therapy',
   'Practical coaching for clearer speaking, listening and everyday social communication.',
   'For adults and older students who want more confidence in conversations, presentations, interviews or group settings. Sessions focus on practical strategies, rehearsal and feedback rather than theory alone.',
   'Personal communication goals\nConversation and listening strategies\nPresentation and interview practice\nConfidence-building feedback',
   'Session length and fee confirmed at booking.', '/media/services/communication-skills-training.webp', 'Adults practising communication skills in a group session', 90, 1),

  ('Comprehensive Hearing Assessment', 'comprehensive-hearing-assessment', 'Audiology',
   'A complete diagnostic hearing evaluation with an audiogram explained in plain language.',
   'The appointment includes otoscopy, pure-tone audiometry, speech audiometry and tympanometry, with additional tests when clinically indicated. You see the results on screen and leave with a printed audiogram and a written summary.',
   'Otoscopy and case history\nPure-tone and speech audiometry\nTympanometry where indicated\nPrinted audiogram and plain-language summary',
   'Usually 30–60 minutes in clinic.', '/media/services/comprehensive-hearing-assessment.webp', 'Audiologist explaining hearing test results to a patient', 10, 1),

  ('Pure Tone Audiometry (PTA)', 'pure-tone-audiometry', 'Audiology',
   'Air- and bone-conduction testing to measure hearing thresholds across the frequency range.',
   'Pure-tone audiometry identifies the quietest sounds you can hear at each pitch and helps distinguish conductive from sensorineural hearing loss. Testing is carried out in a quiet, sound-controlled room and results are charted on an audiogram.',
   'Air-conduction and bone-conduction testing\nThresholds charted on an audiogram\nIdentification of conductive and sensorineural patterns\nResults explained during the visit',
   'Usually 20–40 minutes.', '/media/services/pure-tone-audiometry.webp', 'Audiometric headphones and tubing on a clinic cart', 20, 1),

  ('Speech Audiometry', 'speech-audiometry', 'Audiology',
   'Measures how clearly you understand speech at different listening levels.',
   'Speech audiometry checks speech recognition alongside pure-tone thresholds, which helps explain real-world listening difficulties and supports hearing aid programming. Results are discussed in the context of your daily communication needs.',
   'Speech recognition thresholds\nWord recognition at comfortable levels\nComparison with pure-tone results\nPractical listening recommendations',
   'Usually 15–30 minutes.', '/media/services/speech-audiometry.webp', 'Patient listening through headphones during speech audiometry', 30, 1),

  ('Impedance Audiometry / Tympanometry', 'impedance-audiometry-tympanometry', 'Audiology',
   'Checks middle-ear function, eardrum movement and pressure behind the eardrum.',
   'Tympanometry and acoustic reflex testing help identify middle-ear fluid, eustachian tube problems or eardrum issues that may affect hearing. The test is quick, non-invasive and often used alongside audiometry.',
   'Tympanometry and middle-ear pressure\nAcoustic reflex screening\nSupport for paediatric assessment\nResults integrated with your audiogram',
   'Usually 10–20 minutes.', '/media/services/impedance-audiometry-tympanometry.webp', 'Tympanometry and ENT diagnostic equipment in the clinic', 40, 1),

  ('OAE – Newborn Hearing Screening', 'oae-newborn-hearing-screening', 'Audiology',
   'A gentle otoacoustic emissions test used to screen hearing in newborns and young children.',
   'Otoacoustic emissions measure the inner ear''s response to sound using a small earpiece. The test is painless, quick and useful when a baby is asleep or cannot cooperate with behavioural testing.',
   'Non-invasive inner-ear screening\nSuitable for newborns and infants\nQuick results during the visit\nClear referral pathway if a repeat test is needed',
   'Usually 10–20 minutes.', '/media/services/oae-newborn-hearing-screening.webp', 'Close-up of a newborn baby''s ear during hearing screening', 50, 1),

  ('Newborn Hearing Screening', 'newborn-hearing-screening', 'Audiology',
   'Early hearing screening for babies, with follow-up diagnostic testing when required.',
   'Early identification supports language and communication development. We screen newborn hearing and explain the next step clearly if a repeat screen or full diagnostic assessment is recommended.',
   'Newborn hearing screen\nParent-friendly explanation of results\nRepeat screening when needed\nReferral for diagnostic assessment if indicated',
   'Usually 10–20 minutes.', '/media/services/newborn-hearing-screening.webp', 'Clinician examining a newborn baby during hearing screening', 60, 1),

  ('Pediatric Hearing Assessment', 'pediatric-hearing-assessment', 'Audiology',
   'Age-appropriate hearing testing for infants, toddlers and school-age children.',
   'Children are assessed using play-based and behavioural methods suited to their developmental stage, alongside objective tests where needed. Parents receive practical guidance for school, speech development and follow-up.',
   'Play-based and behavioural testing\nObjective testing where indicated\nParent-friendly results\nSchool and speech-therapy recommendations',
   'Duration depends on the child''s age and cooperation.', '/media/services/pediatric-hearing-assessment.webp', 'Paediatric ear examination with an otoscope', 70, 1),

  ('Tinnitus Assessment', 'tinnitus-assessment', 'Audiology',
   'Assessment and management planning for ringing, buzzing or humming in the ears.',
   'We review your hearing, medical history and the situations that affect tinnitus, then explain what is known about your case. Management may include hearing aids, sound enrichment, sleep and stress strategies, with onward referral where needed.',
   'Hearing and tinnitus history\nPitch and loudness discussion\nManagement and sound-enrichment options\nReferral when medical review is indicated',
   'Consultation duration confirmed at booking.', '/media/services/tinnitus-assessment.webp', 'Woman covering her ears during a tinnitus assessment', 80, 1),

  ('Hearing Aid Consultation', 'hearing-aid-consultation', 'Audiology',
   'An unhurried conversation about styles, technology, budgets and realistic expectations.',
   'We compare hearing aid styles, features and price bands against your audiogram, lifestyle and dexterity needs. There is no pressure to buy at the consultation; the aim is a shortlist that makes sense for you.',
   'Audiogram-based recommendations\nStyle and feature comparison\nBudget and aftercare discussion\nWritten shortlist to take away',
   'Consultation duration confirmed at booking.', '/media/services/hearing-aid-consultation.webp', 'Audiologist discussing hearing aid options with a patient', 90, 1),

  ('Hearing Aid Fitting & Programming', 'hearing-aid-fitting-programming', 'Audiology',
   'Precise fitting and programming of Unitron and Phonak hearing aids to your audiogram.',
   'Devices are selected and programmed to your hearing profile, then verified with real-ear or speech-based measures where appropriate. We fine-tune comfort, speech clarity and streaming before you take the aids home.',
   'Audiogram-based programming\nReal-ear or speech-based verification\nComfort and clarity fine-tuning\nCare, charging and app guidance',
   'Fitting appointment length confirmed after your consultation.', '/media/services/hearing-aid-fitting-programming.webp', 'Close-up profile of a man wearing a hearing aid', 100, 1),

  ('Hearing Aid Trial', 'hearing-aid-trial', 'Audiology',
   'Try recommended hearing aids in real listening situations before you decide.',
   'A trial lets you test speech clarity, comfort and connectivity in your own environments. We review your experience, adjust the settings and help you compare options before committing.',
   'Device trial in daily life\nReview of listening experiences\nProgramming adjustments\nClear comparison before purchase',
   'Trial terms confirmed in writing at fitting.', '/media/services/hearing-aid-trial.webp', 'Senior man wearing a hearing aid during a trial', 110, 1),

  ('Hearing Aid Repair & Maintenance', 'hearing-aid-repair-maintenance', 'Audiology',
   'Cleaning, servicing, troubleshooting and repair support for hearing aids you already own.',
   'We inspect the device, check tubing, filters and charging contacts, and diagnose common faults before recommending repair or replacement. Where a manufacturer repair is needed, we explain the process and timeline.',
   'Device inspection and cleaning\nFault diagnosis and troubleshooting\nTubing, filter and receiver checks\nManufacturer repair coordination',
   'Service charges confirmed after inspection.', '/media/services/hearing-aid-repair-maintenance.webp', 'Technician repairing the electronics inside a hearing aid', 120, 1),

  ('Hearing Aid Follow-up & Fine Tuning', 'hearing-aid-follow-up-fine-tuning', 'Audiology',
   'Review appointments to keep your hearing aids comfortable, clear and up to date.',
   'Follow-up visits review real-world benefit, comfort and device health, with programming adjustments where needed. Regular reviews help catch wax, fit or maintenance issues early.',
   'Real-world benefit review\nProgramming fine-tuning\nDevice health and maintenance check\nUpdated listening goals',
   'Review interval agreed at fitting.', '/media/services/hearing-aid-follow-up-fine-tuning.webp', 'Older couple talking easily after a hearing aid follow-up', 130, 1),

  ('Custom Ear Mould / Ear Impression', 'custom-ear-mould-ear-impression', 'Audiology',
   'Safe ear impressions and custom moulds for hearing aids, monitors and hearing protection.',
   'A clinician checks the ear canal, takes a comfortable impression and arranges the custom mould or shell. Impressions are also used for custom in-the-ear hearing aids and specialist ear plugs.',
   'Ear canal examination\nComfortable impression taking\nCustom mould or shell ordering\nFit check when the mould arrives',
   'Fee confirmed after the ear examination.', '/media/services/custom-ear-mould-ear-impression.webp', 'Clinician holding a custom ear impression mould', 140, 1);

INSERT INTO posts
  (title, slug, content_type, excerpt, content, image, image_alt, meta_title, meta_description, meta_keywords, canonical_url, is_published)
VALUES
  ('When should you book a hearing test?', 'when-should-you-book-a-hearing-test', 'blog',
   'Hearing changes slowly, so the signs are easy to miss. Here are the everyday situations that mean it is time for a proper assessment.',
   '<h2>Hearing loss rarely announces itself</h2><p>Most acquired hearing loss develops gradually. You may notice that the television keeps getting louder, that family conversations need repeating, or that background noise in restaurants makes listening exhausting.</p><p>A hearing test is worthwhile when listening starts costing you energy, confidence or connection — not only when a hearing aid seems likely.</p><h2>Everyday signs worth checking</h2><ul><li>You ask people to repeat themselves more often than before.</li><li>Phone calls, group conversations or meetings feel harder to follow.</li><li>Family members mention the television volume.</li><li>You avoid noisy places because listening feels like work.</li><li>You hear ringing or buzzing in quiet rooms.</li></ul><h2>What the appointment involves</h2><p>A comprehensive assessment includes otoscopy, pure-tone audiometry, speech audiometry and middle-ear testing where needed. You see the audiogram on screen and leave with a printed copy and a plain-language summary.</p><p>If hearing aids are appropriate, the next step is a consultation, not a sale. Bring any previous reports and a list of medicines so the team can see the full picture.</p>',
   '/media/blog/when-should-you-book-a-hearing-test.webp', 'Doctor examining a patient''s ear in a clinic',
   'When should you book a hearing test?', 'The everyday signs that suggest a hearing assessment, and what happens during the appointment at Hear Connect.', 'hearing test, hearing loss, audiometry, Greater Noida West', '', 1),

  ('Speech milestones: what to expect in the early years', 'speech-milestones-early-years', 'blog',
   'First words, two-word phrases and clear speech arrive at different ages. These milestones help parents know when to ask for a speech assessment.',
   '<h2>Every child develops at their own pace</h2><p>Language milestones are a guide, not a scorecard. A child who is a little later than a sibling may still be developing typically. What matters is the pattern: is communication growing, and are new sounds and words appearing over time?</p><h2>Rough milestones to watch</h2><ul><li>By 12 months: babbling, responding to their name, turning toward sounds.</li><li>By 18 months: using several single words and following simple instructions.</li><li>By 2 years: putting two words together and using a growing vocabulary.</li><li>By 3 years: short sentences that familiar adults can mostly understand.</li><li>By 4 years: telling simple stories and being understood by strangers most of the time.</li></ul><h2>When to seek an assessment</h2><p>Ask for advice if your child is not babbling by 12 months, has no words by 18 months, is not joining words by 2 years, or if speech is much harder to understand than expected for their age. Hearing should be checked alongside speech and language, because the two are closely linked.</p><p>A speech and language assessment is play-based for young children. Parents leave with practical activities that fit into everyday routines.</p>',
   '/media/blog/speech-milestones-early-years.webp', 'Toddler playing with an educational toy',
   'Speech milestones in the early years', 'A practical guide to early speech and language milestones, and when a child may benefit from a speech assessment.', 'speech milestones, speech delay, child speech therapy, language development', '', 1),

  ('Your first hearing aid fitting: what happens in clinic', 'first-hearing-aid-fitting', 'blog',
   'A fitting is more than handing over a device. Here is how programming, verification and follow-up work together.',
   '<h2>From audiogram to real life</h2><p>The fitting starts with your audiogram and your listening goals. The clinician selects the receiver, coupling and acoustic settings that suit your hearing loss, then programmes the aids to match your prescription.</p><h2>Verification matters</h2><p>Where appropriate, real-ear or speech-based verification checks that the sound reaching your eardrum matches the target. That step is what separates a careful fitting from a guess based on a screen.</p><h2>Comfort, clarity and connectivity</h2><p>You will try the aids in conversation and, if they are Bluetooth-enabled, with a phone call or television. Fine-tuning focuses on comfort, speech clarity and the situations you actually encounter.</p><h2>Follow-up is part of the process</h2><p>Hearing aids are adjustable. A review appointment checks real-world benefit, device health and any comfort issues. Bring your questions and a note of the situations that felt difficult — those details guide the next adjustment.</p>',
   '/media/blog/first-hearing-aid-fitting.webp', 'Man adjusting his hearing aid in a park',
   'Your first hearing aid fitting', 'What to expect during a hearing aid fitting, from programming and verification to follow-up fine-tuning.', 'hearing aid fitting, hearing aid programming, hearing aid trial, audiology', '', 1),

  ('Our clinical team', 'our-clinical-team', 'page',
   'Hear Connect is led by an audiologist and speech-language pathologist working from one set of clinical notes.',
   '<h2>One clinic, two connected disciplines</h2><p>Hear Connect Speech &amp; Hearing Clinic brings audiology and speech-language pathology together. That matters because hearing, speech and language are rarely separate concerns: a child with delayed speech needs their hearing checked, and an adult with hearing loss may also need help with communication confidence.</p><h2>Led by Abhishek Kumar Mishra</h2><p>Abhishek Kumar Mishra is an audiologist and speech-language pathologist (BASLP, DSMNRU; RCI Reg. No. A87754; UPISHA Reg. No. UP018). The clinic combines diagnostic audiology, hearing aid fitting and speech therapy so that assessment, treatment and follow-up stay in the same hands.</p><h2>What stays the same for every patient</h2><ul><li>Assessment findings are explained in plain language.</li><li>Reports and home plans are shared in writing.</li><li>Hearing aids are trialled and reviewed before decisions are finalised.</li><li>Repairs, servicing and follow-up happen in clinic.</li></ul>',
   '/media/brand/hear-connect-logo-800.webp', 'Hear Connect Speech & Hearing Clinic emblem',
   'Our clinical team', 'Meet the clinical team behind Hear Connect Speech & Hearing Clinic in Greater Noida West.', 'Hear Connect clinical team, audiologist, speech language pathologist', '', 1);
-- The certificate PDFs are deliberately NOT published: they carry PAN, TAN and signatures.
INSERT INTO site_settings (`key`, `value`) VALUES
  ('legal_name', 'HEAR CONNECT LLP'),
  ('llpin', 'ACO-3389'),
  ('incorporated_on', '13 May 2025'),
  ('dpiit_no', 'DIPP217026'),
  ('dpiit_registered_on', '18 Aug 2025'),
  ('gst_registered_on', '13 Nov 2025'),
  ('registered_address', '202, Tower Lotus 1, Aimnabad, Greater Noida West, Bisrakh, Gautam Buddha Nagar, Uttar Pradesh 201306'),
  ('gstin', '09AASFH2536A1ZG'),
  ('udyam_no', 'UDYAM-UP-28-0161041'),
  ('contact_name', 'Abhishek Kumar Mishra'),
  ('contact_title', 'Audiologist & Speech Language Pathologist'),
  ('rci_reg_no', 'A87754'),
  ('upisha_reg_no', 'UP018'),
  ('address', 'Shop No. 26, MB Plaza, Bisrakh, Near ACE Divino, Greater Noida West, Sector-1, Gautam Buddh Nagar (U.P.)'),
  ('phone', '+91 92890 40953'),
  ('email', 'hearconnectllp@gmail.com'),
  ('hours', ''),
  ('map_link', 'https://www.google.com/maps?q=Hear+Connect+Speech+%26+Hearing+Clinic,+Shop+No.+26,+MB+Plaza,+Bisrakh,+Greater+Noida+West,+Sector-1,+Gautam+Buddh+Nagar,+Uttar+Pradesh'),
  ('facebook', ''),
  ('instagram', ''),
  ('whatsapp', ''),
  ('upi_id', ''),
  ('payment_qr_image', '');
