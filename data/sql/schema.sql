DROP TABLE IF EXISTS parcely;

CREATE TABLE parcely (
id BIGINT UNSIGNED NOT NULL,
ku_kod INT NOT NULL,
kmenove_cislo INT NOT NULL,
pododdeleni INT DEFAULT NULL,
druh_cislovani INT NOT NULL,
vymera INT UNSIGNED NOT NULL,
druh_pozemku INT NOT NULL,
zpusob_vyuziti INT DEFAULT NULL,
geom GEOMETRY NOT NULL SRID 4326,
PRIMARY KEY (id),
SPATIAL KEY geom_idx (geom),
KEY ku_kod_idx (ku_kod)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_czech_ci;