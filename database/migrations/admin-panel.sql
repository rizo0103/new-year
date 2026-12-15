ALTER TABLE gifts
    MODIFY COLUMN title TEXT NOT NULL,
    MODIFY COLUMN message TEXT NOT NULL,
    ADD COLUMN version INT UNSIGNED NOT NULL DEFAULT 1,
    ADD COLUMN edited_at TIMESTAMP NULL DEFAULT NULL,
    ADD COLUMN edited_by INT UNSIGNED DEFAULT NULL,
    ADD COLUMN updated_at TIMESTAMP NULL DEFAULT NULL,
    ADD INDEX idx_gifts_sender_created (sender_id, created_at),
    ADD CONSTRAINT fk_gifts_editor FOREIGN KEY (edited_by) REFERENCES users (id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS gift_revisions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    gift_id INT UNSIGNED NOT NULL,
    version INT UNSIGNED NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    moderation_status ENUM('pending', 'approved', 'hidden') NOT NULL,
    admin_id INT UNSIGNED NOT NULL,
    reason VARCHAR(500) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_gift_revision (gift_id, version),
    INDEX idx_gift_revisions_created (created_at),
    CONSTRAINT fk_revision_gift FOREIGN KEY (gift_id) REFERENCES gifts (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    admin_id INT UNSIGNED NOT NULL,
    action ENUM('view', 'edit', 'approve', 'hide', 'restore', 'block', 'unblock', 'review', 'dismiss') NOT NULL,
    target_type ENUM('gift', 'user', 'report') NOT NULL,
    target_id INT UNSIGNED NOT NULL,
    reason VARCHAR(500) DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_admin_audit_target (target_type, target_id, created_at),
    INDEX idx_admin_audit_admin (admin_id, created_at),
    INDEX idx_admin_audit_created (created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

UPDATE gifts g
JOIN (
    SELECT gift_id, MAX(id) AS last_edit
    FROM gift_audit_logs
    WHERE action = 'edit'
    GROUP BY gift_id
) prior ON prior.gift_id = g.id
JOIN gift_audit_logs log_entry ON log_entry.id = prior.last_edit
LEFT JOIN users editor ON editor.id = log_entry.admin_id
SET g.edited_at = log_entry.created_at, g.edited_by = editor.id, g.updated_at = log_entry.created_at
WHERE g.edited_at IS NULL;
