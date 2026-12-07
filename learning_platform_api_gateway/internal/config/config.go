package config

import (
	"context"
	"fmt"
	vault "github.com/hashicorp/vault/api"
	"os"
	"strconv"

	"github.com/joho/godotenv"
)

type Config struct {
	LogLevel             string
	ServerAddress        string
	AuthServiceUrl       string
	UserServiceUrl       string
	LessonServiceUrl     string
	GroupServiceUrl      string
	SubjectServiceUrl    string
	ScheduleServiceUrl   string
	MediaServiceUrl      string
	MaterialServiceUrl   string
	TutorServiceUrl      string
	BoardServiceUrl      string
	BoardServiceHttpUrl  string
	RedisUrl             string
	SignedKey            string
	AccessTokenLiveTime  int64
	RefreshTokenLiveTime int64
}

func GetConfig() *Config {
	_ = godotenv.Load()

	secret, err := getVaultSecrets(context.Background(), "learning-platform/local/api-gateway")
	if err != nil {
		panic("failed get vault secrets")
	}

	securitySecret, err := getVaultSecrets(context.Background(), "learning-platform/local/security")
	if err != nil {
		panic("failed get vault security secrets")
	}

	redisSecret, err := getVaultSecrets(context.Background(), "learning-platform/local/redis")
	if err != nil {
		panic("failed get vault redis secrets")
	}

	serviceSecret, err := getVaultSecrets(context.Background(), "learning-platform/local/service")
	if err != nil {
		panic("failed get vault service secrets")
	}

	cfg := &Config{}

	cfg.LogLevel = getVaultSecretValue(secret, "LOG_LEVEL")
	cfg.ServerAddress = getVaultSecretValue(secret, "SERVER_ADDRESS")
	cfg.AuthServiceUrl = getVaultSecretValue(serviceSecret, "AUTH_SERVICE_URL")
	cfg.UserServiceUrl = getVaultSecretValue(serviceSecret, "USER_SERVICE_URL")
	cfg.LessonServiceUrl = getVaultSecretValue(serviceSecret, "LESSON_SERVICE_URL")
	cfg.GroupServiceUrl = getVaultSecretValue(serviceSecret, "GROUP_SERVICE_URL")
	cfg.SubjectServiceUrl = getVaultSecretValue(serviceSecret, "SUBJECT_SERVICE_URL")
	cfg.ScheduleServiceUrl = getVaultSecretValue(serviceSecret, "SCHEDULE_SERVICE_URL")
	cfg.MediaServiceUrl = getVaultSecretValue(serviceSecret, "MEDIA_SERVICE_URL")
	cfg.MaterialServiceUrl = getVaultSecretValue(serviceSecret, "MATERIAL_SERVICE_URL")
	cfg.TutorServiceUrl = getVaultSecretValue(serviceSecret, "TUTOR_SERVICE_URL")
	cfg.BoardServiceUrl = getVaultSecretValue(serviceSecret, "BOARD_SERVICE_URL")
	cfg.BoardServiceHttpUrl = getVaultSecretValue(serviceSecret, "BOARD_SERVICE_HTTP_URL")
	cfg.SignedKey = getVaultSecretValue(securitySecret, "SIGNED_KEY")
	cfg.RedisUrl = getVaultSecretValue(redisSecret, "REDIS_URL")

	cfg.AccessTokenLiveTime = getVaultSecretValueInt(securitySecret, "ACCESS_TOKEN_LIVE_TIME", 5)
	cfg.RefreshTokenLiveTime = getVaultSecretValueInt(securitySecret, "REFRESH_TOKEN_LIVE_TIME", 7)

	return cfg
}

func getVaultSecrets(ctx context.Context, secretPath string) (*vault.KVSecret, error) {
	vaultAddr := os.Getenv("VAULT_ADDR")
	vaultToken := os.Getenv("VAULT_TOKEN")
	if vaultAddr == "" || vaultToken == "" {
		return nil, fmt.Errorf("vault address and token must be set")
	}

	cfg := vault.DefaultConfig()
	cfg.Address = vaultAddr

	client, err := vault.NewClient(cfg)
	if err != nil {
		return nil, fmt.Errorf("vault client creation: %w", err)
	}

	secret, err := client.KVv2("secret").Get(ctx, secretPath)
	if err != nil {
		return nil, fmt.Errorf("read secret from vault: %w", err)
	}

	return secret, nil
}

func getVaultSecretValue(secret *vault.KVSecret, secretName string) string {
	if val := secret.Data[secretName].(string); val != "" {
		return val
	}

	return ""
}

func getVaultSecretValueInt(secret *vault.KVSecret, secretName string, fallbackValue int64) int64 {
	cfgValue, err := strconv.Atoi(secret.Data[secretName].(string))
	if err != nil {
		return fallbackValue
	}

	return int64(cfgValue)
}
