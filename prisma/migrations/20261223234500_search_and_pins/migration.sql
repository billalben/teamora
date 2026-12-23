-- AlterTable
ALTER TABLE "Message" ADD COLUMN     "pinnedAt" TIMESTAMP(3),
ADD COLUMN     "searchWords" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateIndex
CREATE INDEX "Message_channelId_pinnedAt_idx" ON "Message"("channelId", "pinnedAt");

-- Makes existing messages searchable. The app fills this in for new ones.
UPDATE "Message" SET "searchWords" = ARRAY(
  SELECT DISTINCT left(word, 64)
  FROM (
      SELECT jsonb_path_query("content", 'strict $.**.text')
      UNION ALL
      SELECT jsonb_path_query("content", 'strict $.**.label')
    ) AS texts(value),
    regexp_split_to_table(lower(value #>> '{}'), '[^[:alnum:]]+') AS word
  WHERE word <> ''
);

-- Full-text index. The words are already split, so this skips the language parser.
CREATE INDEX "Message_searchWords_idx" ON "Message" USING GIN (array_to_tsvector("searchWords"));
