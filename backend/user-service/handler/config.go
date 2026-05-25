package handler

import (
	"encoding/json"
	"io"
	"net/http"

	"voice-input-go/middleware"
	"voice-input-go/model"
)

// defaultConfig is the default user configuration.
var defaultConfig = map[string]interface{}{
	"hotkey":         "Space",
	"customCommands": []interface{}{},
	"engine":         "webSpeech",
}

// GetConfig returns the authenticated user's config.
func GetConfig(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	userID := r.Context().Value(middleware.UserIDKey).(int64)

	configStr, err := model.GetUserConfig(userID)
	if err != nil {
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]string{"error": "获取配置失败"})
		return
	}

	// Return default config if empty
	if configStr == "" || configStr == "{}" {
		json.NewEncoder(w).Encode(defaultConfig)
		return
	}

	// Return stored config as raw JSON
	w.Write([]byte(configStr))
}

// SaveConfig saves the authenticated user's config.
func SaveConfig(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	userID := r.Context().Value(middleware.UserIDKey).(int64)

	body, err := io.ReadAll(r.Body)
	if err != nil {
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]string{"error": "读取请求体失败"})
		return
	}

	// Validate JSON
	if !json.Valid(body) {
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]string{"error": "无效的JSON格式"})
		return
	}

	if err := model.SaveUserConfig(userID, string(body)); err != nil {
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]string{"error": "保存配置失败"})
		return
	}

	json.NewEncoder(w).Encode(map[string]string{"message": "配置保存成功"})
}
