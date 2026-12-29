package config

import (
	"context"
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"

	vault "github.com/hashicorp/vault/api"
	"github.com/joho/godotenv"
)

const vaultServiceAccountTokenPath = "/var/run/secrets/vault/token"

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
	PracticeServiceUrl   string
	RedisUrl             string
	SignedKey            string
	AccessTokenLiveTime  int64
	RefreshTokenLiveTime int64
}

func GetConfig() *Config {
	_ = godotenv.Load()

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	client, err := newVaultClient(ctx)
	if err != nil {
		panic(fmt.Errorf("load api-gateway config: %w", err))
	}

	kv := client.KVv2("secret")
	secret, err := kv.Get(ctx, "learning-platform/local/api-gateway")
	if err != nil {
		panic(fmt.Errorf("read Vault secret learning-platform/local/api-gateway: %w", err))
	}

	securitySecret, err := kv.Get(ctx, "learning-platform/local/security")
	if err != nil {
		panic(fmt.Errorf("read Vault secret learning-platform/local/security: %w", err))
	}

	redisSecret, err := kv.Get(ctx, "learning-platform/local/redis")
	if err != nil {
		panic(fmt.Errorf("read Vault secret learning-platform/local/redis: %w", err))
	}

	serviceSecret, err := kv.Get(ctx, "learning-platform/local/service")
	if err != nil {
		panic(fmt.Errorf("read Vault secret learning-platform/local/service: %w", err))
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
	cfg.PracticeServiceUrl = getVaultSecretValue(serviceSecret, "PRACTICE_SERVICE_URL")
	cfg.SignedKey = getVaultSecretValue(securitySecret, "SIGNED_KEY")
	cfg.RedisUrl = getVaultSecretValue(redisSecret, "REDIS_URL")

	cfg.AccessTokenLiveTime = getVaultSecretValueInt(securitySecret, "ACCESS_TOKEN_LIVE_TIME", 5)
	cfg.RefreshTokenLiveTime = getVaultSecretValueInt(securitySecret, "REFRESH_TOKEN_LIVE_TIME", 7)

	return cfg
}

func newVaultClient(ctx context.Context) (*vault.Client, error) {
	vaultAddr := os.Getenv("VAULT_ADDR")
	if vaultAddr == "" {
		return nil, fmt.Errorf("VAULT_ADDR must be set")
	}

	cfg := vault.DefaultConfig()
	cfg.Address = vaultAddr

	client, err := vault.NewClient(cfg)
	if err != nil {
		return nil, fmt.Errorf("vault client creation: %w", err)
	}

	if role := os.Getenv("VAULT_KUBERNETES_ROLE"); role != "" {
		jwt, err := os.ReadFile(vaultServiceAccountTokenPath)
		if err != nil {
			return nil, fmt.Errorf("read Vault service account token: %w", err)
		}
		client.ClearToken()
		login, err := client.Logical().WriteWithContext(ctx, "auth/kubernetes/login", map[string]interface{}{
			"role": role,
			"jwt":  strings.TrimSpace(string(jwt)),
		})
		if err != nil {
			return nil, fmt.Errorf("Vault Kubernetes login for role %q: %w", role, err)
		}
		if login == nil || login.Auth == nil || login.Auth.ClientToken == "" {
			return nil, fmt.Errorf("Vault Kubernetes login returned no token for role %q", role)
		}
		client.SetToken(login.Auth.ClientToken)
	} else {
		token := os.Getenv("VAULT_TOKEN")
		if token == "" {
			return nil, fmt.Errorf("set VAULT_TOKEN or VAULT_KUBERNETES_ROLE")
		}
		client.SetToken(token)
	}

	return client, nil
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
