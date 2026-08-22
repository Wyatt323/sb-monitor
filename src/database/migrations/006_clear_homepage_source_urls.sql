-- 旧版本曾把无效文章链接写成站点首页，清空后由 RSS 真实链接回写。
UPDATE posts
SET source_url = ''
WHERE lower(trim(source_url)) IN ('https://sb.sb', 'https://sb.sb/');