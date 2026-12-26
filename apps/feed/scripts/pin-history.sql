-- Run each statement separately (the triggers are single statements).
CREATE TABLE IF NOT EXISTS feed_pin_history (
  event_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  entry_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  action ENUM('pinned','unpinned','deleted') NOT NULL,
  happened_utc DATETIME(6) NOT NULL,
  INDEX pin_entry (entry_id, happened_utc)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Feed stores UTC wall times in pinned_at. Reordering changes only pinned_order.
CREATE TRIGGER feed_pin_change AFTER UPDATE ON feed_items FOR EACH ROW
INSERT INTO feed_pin_history (entry_id,title,action,happened_utc)
SELECT NEW.id,NEW.title,IF(NEW.pinned_at IS NULL,'unpinned','pinned'),UTC_TIMESTAMP(6)
FROM DUAL WHERE (OLD.pinned_at IS NULL) <> (NEW.pinned_at IS NULL);

CREATE TRIGGER feed_pin_delete AFTER DELETE ON feed_items FOR EACH ROW
INSERT INTO feed_pin_history (entry_id,title,action,happened_utc)
SELECT OLD.id,OLD.title,'deleted',UTC_TIMESTAMP(6)
FROM DUAL WHERE EXISTS (SELECT 1 FROM feed_pin_history WHERE entry_id=OLD.id);

INSERT INTO feed_pin_history (entry_id,title,action,happened_utc)
SELECT id,title,'pinned',pinned_at FROM feed_items f
WHERE pinned_at IS NOT NULL AND NOT EXISTS (SELECT 1 FROM feed_pin_history h WHERE h.entry_id=f.id);
