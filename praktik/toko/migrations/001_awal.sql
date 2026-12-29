CREATE TABLE produk (
  id    integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  nama  text    NOT NULL,
  harga integer NOT NULL CHECK (harga > 0),
  stok  integer NOT NULL CHECK (stok >= 0)
);

CREATE TABLE pesanan (
  id        integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  produk_id integer NOT NULL REFERENCES produk (id),
  jumlah    integer NOT NULL CHECK (jumlah > 0),
  total     integer NOT NULL,
  dibuat    timestamptz NOT NULL DEFAULT now()
);

INSERT INTO produk (nama, harga, stok) VALUES
  ('Kopi Gayo 250 g', 85000, 100000),
  ('Teh Kerinci 100 g', 40000, 100000),
  ('Gula aren 500 g', 35000, 100000);
