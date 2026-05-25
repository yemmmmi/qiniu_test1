package model

import (
	"database/sql"
	"time"

	_ "modernc.org/sqlite"
)

// User represents a user in the system.
type User struct {
	ID           int64
	Username     string
	PasswordHash string
	Config       string // JSON string storing user config
	CreatedAt    time.Time
}

var db *sql.DB

// InitDB initializes the SQLite database and creates the users table.
func InitDB() error {
	var err error
	db, err = sql.Open("sqlite", "./voice_input.db")
	if err != nil {
		return err
	}

	createTableSQL := `
	CREATE TABLE IF NOT EXISTS users (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		username TEXT UNIQUE NOT NULL,
		password_hash TEXT NOT NULL,
		config TEXT DEFAULT '{}',
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);`

	_, err = db.Exec(createTableSQL)
	return err
}

// CreateUser inserts a new user into the database.
func CreateUser(username, passwordHash string) error {
	_, err := db.Exec(
		"INSERT INTO users (username, password_hash) VALUES (?, ?)",
		username, passwordHash,
	)
	return err
}

// GetUserByUsername queries a user by username.
func GetUserByUsername(username string) (*User, error) {
	user := &User{}
	err := db.QueryRow(
		"SELECT id, username, password_hash, config, created_at FROM users WHERE username = ?",
		username,
	).Scan(&user.ID, &user.Username, &user.PasswordHash, &user.Config, &user.CreatedAt)
	if err != nil {
		return nil, err
	}
	return user, nil
}

// GetUserConfig returns the config JSON string for the given user ID.
func GetUserConfig(userID int64) (string, error) {
	var config string
	err := db.QueryRow("SELECT config FROM users WHERE id = ?", userID).Scan(&config)
	return config, err
}

// SaveUserConfig updates the config JSON string for the given user ID.
func SaveUserConfig(userID int64, configJSON string) error {
	_, err := db.Exec("UPDATE users SET config = ? WHERE id = ?", configJSON, userID)
	return err
}
