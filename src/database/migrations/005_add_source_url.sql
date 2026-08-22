-- 保存 RSS 原始链接，兼容没有数字帖子 ID 的论坛。
ALTER TABLE posts ADD COLUMN source_url TEXT NOT NULL DEFAULT 'https://sb.sb/';
