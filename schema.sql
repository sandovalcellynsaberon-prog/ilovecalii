-- Our Sky — database schema
-- Import with: mysql -u YOUR_USER -p YOUR_DATABASE < schema.sql

CREATE DATABASE IF NOT EXISTS our_sky
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE our_sky;

SELECT * FROM albums;

CREATE TABLE IF NOT EXISTS albums (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  cover_image VARCHAR(1024) NULL,
  created_at DATE NOT NULL DEFAULT (CURRENT_DATE)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  album_id INT NOT NULL,
  url VARCHAR(1024) NOT NULL,
  caption VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS memories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  note TEXT NOT NULL,
  memory_date DATE NOT NULL,
  album_id INT NULL,
  image_url VARCHAR(1024) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- A couple of starter rows so the site isn't empty on first load (optional)
INSERT INTO albums (title, description, cover_image, created_at) VALUES
  ('The Beginning', 'Where it all started.', '', CURRENT_DATE);
