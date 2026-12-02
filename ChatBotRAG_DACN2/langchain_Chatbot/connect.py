import os
from typing import Any

import psycopg2
from dotenv import load_dotenv
from psycopg2.extras import RealDictCursor

load_dotenv()


def _open_database_connection():
    database_url = os.getenv("DATABASE_URL")
    if database_url:
        connection = psycopg2.connect(database_url)
    else:
        database = os.getenv("POSTGRES_DB")
        if not database:
            raise RuntimeError("POSTGRES_DB or DATABASE_URL must be configured.")
        connection = psycopg2.connect(
            dbname=database,
            user=os.getenv("POSTGRES_USER"),
            password=os.getenv("POSTGRES_PASSWORD"),
            host=os.getenv("POSTGRES_HOST", "localhost"),
            port=os.getenv("POSTGRES_PORT", "5433"),
        )

    try:
        connection.set_client_encoding("UTF8")
    except Exception:
        connection.close()
        raise
    return connection


def get_store_products() -> list[dict[str, Any]]:
    """Return active products with their store metadata and every variant."""
    connection = _open_database_connection()
    try:
        with connection.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute(
                """
                WITH product_variants AS (
                    SELECT
                        v.masp,
                        MIN(v.price_sale) AS min_price_sale,
                        MAX(v.price_sale) AS max_price_sale,
                        COALESCE(SUM(v.soluongton), 0) AS total_stock,
                        jsonb_agg(
                            jsonb_build_object(
                                'variant_id', v.maphienbansp,
                                'color', COALESCE(c.tenmausac, 'không rõ'),
                                'ram_gb', ram.kichthuocram,
                                'rom_gb', rom.kichthuocrom,
                                'purchase_price',
                                    NULLIF(to_jsonb(v)->>'gianhap', '')::integer,
                                'price_out',
                                    NULLIF(to_jsonb(v)->>'giaxuat', '')::integer,
                                'price_sale', v.price_sale,
                                'sale', to_jsonb(v)->'sale',
                                'stock', COALESCE(v.soluongton, 0)
                            )
                            ORDER BY v.maphienbansp
                        ) AS variants
                    FROM phienbansanpham AS v
                    LEFT JOIN mausac AS c
                        ON c.mamausac = NULLIF(to_jsonb(v)->>'mausac', '')::integer
                    LEFT JOIN dungluongram AS ram
                        ON ram.madungluongram = NULLIF(to_jsonb(v)->>'ram', '')::integer
                    LEFT JOIN dungluongrom AS rom
                        ON rom.madungluongrom = NULLIF(to_jsonb(v)->>'rom', '')::integer
                    GROUP BY v.masp
                )
                SELECT
                    s.masp,
                    s.alias,
                    s.tensp,
                    COALESCE(to_jsonb(s)->>'hinhanh', '') AS hinhanh,
                    COALESCE(brand.tenthuonghieu, 'không rõ') AS thuonghieu,
                    COALESCE(origin.tenxuatxu, 'không rõ') AS xuatxu,
                    COALESCE(warehouse.tenkhuvuc, 'không rõ') AS khuvuckho,
                    COALESCE(NULLIF(to_jsonb(s)->>'soluongnhap', '')::integer, 0)
                        AS soluongnhap,
                    COALESCE(NULLIF(to_jsonb(s)->>'soluongban', '')::integer, 0)
                        AS soluongban,
                    COALESCE(NULLIF(to_jsonb(s)->>'tongsao', '')::double precision, 0)
                        AS tongsao,
                    COALESCE(NULLIF(to_jsonb(s)->>'soluongdanhgia', '')::integer, 0)
                        AS soluongdanhgia,
                    COALESCE(to_jsonb(s)->>'promo', '') AS promo,
                    COALESCE(
                        NULLIF(to_jsonb(s)->'collections', 'null'::jsonb),
                        '[]'::jsonb
                    ) AS collections,
                    COALESCE(to_jsonb(s)->>'sort_desc', '') AS sort_desc,
                    COALESCE(to_jsonb(s)->>'detail', '') AS detail,
                    COALESCE(
                        NULLIF(to_jsonb(s)->'specs', 'null'::jsonb),
                        '{}'::jsonb
                    ) AS specs,
                    COALESCE(variants.min_price_sale::text, 'không rõ') AS price_sale,
                    COALESCE(variants.max_price_sale::text, 'không rõ') AS max_price_sale,
                    COALESCE(variants.total_stock, 0) AS soluongton,
                    COALESCE(variants.variants, '[]'::jsonb) AS variants
                FROM sanpham AS s
                LEFT JOIN product_variants AS variants ON variants.masp = s.masp
                LEFT JOIN thuonghieu AS brand
                    ON brand.mathuonghieu =
                        NULLIF(to_jsonb(s)->>'thuonghieu', '')::integer
                LEFT JOIN xuatxu AS origin
                    ON origin.maxuatxu = NULLIF(to_jsonb(s)->>'xuatxu', '')::integer
                LEFT JOIN khuvuckho AS warehouse
                    ON warehouse.makhuvuc =
                        NULLIF(to_jsonb(s)->>'khuvuckho', '')::integer
                WHERE COALESCE(to_jsonb(s)->>'trash', 'active') = 'active'
                  AND COALESCE(to_jsonb(s)->>'status', '1') = '1'
                """
            )
            return [dict(product) for product in cursor.fetchall()]
    finally:
        connection.close()


def getProduct():
    """Keep the legacy function name while returning the complete product data."""
    return get_store_products()
