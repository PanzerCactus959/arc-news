-- Full-text search cho article_translations.
-- Chạy sau `prisma db push` bằng: npm run db:search
-- An toàn khi chạy lại nhiều lần.

-- 1. Hàm bóc thẻ HTML để index nội dung sạch.
CREATE OR REPLACE FUNCTION arc_strip_html(input text)
RETURNS text AS $$
  SELECT regexp_replace(coalesce(input, ''), '<[^>]*>', ' ', 'g');
$$ LANGUAGE sql IMMUTABLE;

-- 2. Cột tsvector generated.
--    VI dùng config 'simple' (Postgres không có dictionary tiếng Việt,
--    mà tiếng Việt không biến hình từ nên 'simple' cho kết quả tốt).
--    EN dùng config 'english' để có stemming.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'article_translations' AND column_name = 'searchVector'
  ) THEN
    ALTER TABLE "article_translations"
      ADD COLUMN "searchVector" tsvector
      GENERATED ALWAYS AS (
        setweight(to_tsvector(
          CASE WHEN "locale" = 'EN' THEN 'english'::regconfig ELSE 'simple'::regconfig END,
          coalesce("title", '')
        ), 'A') ||
        setweight(to_tsvector(
          CASE WHEN "locale" = 'EN' THEN 'english'::regconfig ELSE 'simple'::regconfig END,
          coalesce("excerpt", '')
        ), 'B') ||
        setweight(to_tsvector(
          CASE WHEN "locale" = 'EN' THEN 'english'::regconfig ELSE 'simple'::regconfig END,
          arc_strip_html("contentHtml")
        ), 'C')
      ) STORED;
  END IF;
END $$;

-- 3. GIN index.
CREATE INDEX IF NOT EXISTS "article_translations_search_idx"
  ON "article_translations" USING GIN ("searchVector");

-- 4. Trigram index cho gợi ý tiêu đề (tìm gần đúng).
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS "article_translations_title_trgm_idx"
  ON "article_translations" USING GIN ("title" gin_trgm_ops);
