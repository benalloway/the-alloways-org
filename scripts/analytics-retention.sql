-- Optional retention cleanup: remove pseudonymous analytics events older than 180 days.
-- Run against the target D1 database when you want to prune:
--   npx cf d1 query <database-id> --sql "$(sed '/^--/d' scripts/analytics-retention.sql)"
DELETE FROM events WHERE ts < (CAST(strftime('%s', 'now') AS INTEGER) - 180 * 86400) * 1000;
