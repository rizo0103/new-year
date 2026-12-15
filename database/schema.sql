CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    username VARCHAR(24) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    avatar VARCHAR(255) DEFAULT NULL,
    role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    status ENUM('active', 'blocked') NOT NULL DEFAULT 'active',
    discoverable BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_users_username (username),
    INDEX idx_users_directory (discoverable, status, name)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gifts (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    sender_id INT UNSIGNED NOT NULL,
    recipient_id INT UNSIGNED DEFAULT NULL,
    type ENUM('personal', 'public') NOT NULL DEFAULT 'personal',
    style ENUM(
        'cranberry',
        'evergreen',
        'ivory',
        'midnight',
        'burgundy',
        'kraft'
    ) NOT NULL DEFAULT 'cranberry',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
    moderation_status ENUM(
        'pending',
        'approved',
        'hidden'
    ) NOT NULL DEFAULT 'approved',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version INT UNSIGNED NOT NULL DEFAULT 1,
    edited_at TIMESTAMP NULL DEFAULT NULL,
    edited_by INT UNSIGNED DEFAULT NULL,
    updated_at TIMESTAMP NULL DEFAULT NULL,
    INDEX idx_gifts_sender_created (sender_id, created_at),
    CONSTRAINT fk_gifts_editor FOREIGN KEY (edited_by) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_gifts_sender FOREIGN KEY (sender_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_gifts_recipient FOREIGN KEY (recipient_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_gifts_recipient CHECK (
        (
            type = 'personal'
            AND recipient_id IS NOT NULL
            AND sender_id <> recipient_id
        )
        OR (
            type = 'public'
            AND recipient_id IS NULL
        )
    ),
    INDEX idx_gifts_received (recipient_id, created_at),
    INDEX idx_gifts_sent (sender_id, created_at),
    INDEX idx_gifts_public (
        type,
        moderation_status,
        created_at
    )
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gift_reads (
    gift_id INT UNSIGNED NOT NULL,
    user_id INT UNSIGNED NOT NULL,
    opened_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (gift_id, user_id),
    CONSTRAINT fk_gift_reads_gift FOREIGN KEY (gift_id) REFERENCES gifts (id) ON DELETE CASCADE,
    CONSTRAINT fk_gift_reads_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_gift_reads_user (user_id, opened_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
    session_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
    expires INT UNSIGNED NOT NULL,
    data MEDIUMTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin,
    INDEX idx_sessions_expires (expires)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS user_blocks (
    blocker_id INT UNSIGNED NOT NULL,
    blocked_id INT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (blocker_id, blocked_id),
    CONSTRAINT fk_blocks_blocker FOREIGN KEY (blocker_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_blocks_blocked FOREIGN KEY (blocked_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_blocks_self CHECK (blocker_id <> blocked_id)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS gift_reports (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    gift_id INT UNSIGNED NOT NULL,
    reporter_id INT UNSIGNED NOT NULL,
    reason VARCHAR(500) NOT NULL,
    status ENUM(
        'pending',
        'reviewed',
        'dismissed'
    ) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP NULL DEFAULT NULL,
    CONSTRAINT fk_reports_gift FOREIGN KEY (gift_id) REFERENCES gifts (id) ON DELETE CASCADE,
    CONSTRAINT fk_reports_user FOREIGN KEY (reporter_id) REFERENCES users (id) ON DELETE CASCADE,
    UNIQUE KEY uq_report_user_gift (gift_id, reporter_id),
    INDEX idx_reports_status (status, created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gift_audit_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    gift_id INT UNSIGNED NOT NULL,
    admin_id INT UNSIGNED NOT NULL,
    action ENUM(
        'view',
        'edit',
        'approve',
        'hide',
        'restore'
    ) NOT NULL,
    reason VARCHAR(500) DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_gift (gift_id, created_at),
    INDEX idx_audit_admin (admin_id, created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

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
