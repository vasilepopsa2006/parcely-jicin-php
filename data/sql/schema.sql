DROP TABLE IF EXISTS parcely;
DROP TABLE IF EXISTS druhy_pozemku;

-- Číselník druhů pozemků (kódy podle ČÚZK)
CREATE TABLE druhy_pozemku (
  kod TINYINT UNSIGNED NOT NULL,
  nazev VARCHAR(128) NOT NULL,
  zemedelska_kultura BOOLEAN NOT NULL,
  PRIMARY KEY (kod)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_czech_ci;

INSERT INTO druhy_pozemku (kod, nazev, zemedelska_kultura) VALUES
(2,  'Orná půda', 1),
(3,  'Chmelnice', 1),
(4,  'Vinice', 1),
(5,  'Zahrada', 1),
(6,  'Ovocný sad', 1),
(7,  'Trvalý travní porost (dříve louka)', 1),
(8,  'Trvalý travní porost (dříve pastvina - v datech se již nepoužívá)', 1),
(10, 'Lesní pozemek', 0),
(11, 'Vodní plocha', 0),
(13, 'Zastavěná plocha a nádvoří', 0),
(14, 'Ostatní plocha', 0);

-- Parcely
CREATE TABLE parcely (
  id BIGINT UNSIGNED NOT NULL,
  ku_kod INT NOT NULL,
  kmenove_cislo INT NOT NULL,
  pododdeleni INT DEFAULT NULL,
  druh_cislovani INT NOT NULL,
  vymera INT UNSIGNED NOT NULL,
  druh_pozemku TINYINT UNSIGNED NOT NULL,  
  zpusob_vyuziti INT DEFAULT NULL,
  geom GEOMETRY NOT NULL SRID 4326,
  PRIMARY KEY (id),
  SPATIAL KEY geom_idx (geom),
  KEY ku_kod_idx (ku_kod),
  KEY druh_pozemku_idx (druh_pozemku),
  CONSTRAINT fkey_parcely_druh_pozemku
    FOREIGN KEY (druh_pozemku) REFERENCES druhy_pozemku (kod)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_czech_ci;