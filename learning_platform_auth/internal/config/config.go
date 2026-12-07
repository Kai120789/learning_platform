package config

import (
	"context"
	"fmt"
	vault "github.com/hashicorp/vault/api"
	"github.com/joho/godotenv"
	"os"
	"strconv"
)

type Config struct {
	GRPCServerAddress    string
	LogLevel             string
	DBDSN                string
	RedisUrl             string
	UserServiceUrl       string
	AccessTokenLifeTime  int64
	RefreshTokenLifeTime int64
	Issuer               string
	SignedKey            string
	Salt                 int64
}

func GetConfig() *Config {
	_ = godotenv.Load()

	secret, err := getVaultSecrets(context.Background(), "learning-platform/local/auth")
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
	cfg.GRPCServerAddress = getVaultSecretValue(secret, "GRPC_SERVER_ADDRESS")
	cfg.DBDSN = getVaultSecretValue(secret, "DBDSN")
	cfg.RedisUrl = getVaultSecretValue(redisSecret, "REDIS_URL")
	cfg.UserServiceUrl = getVaultSecretValue(serviceSecret, "USER_SERVICE_URL")
	cfg.Issuer = getVaultSecretValue(secret, "ISSUER")
	cfg.SignedKey = getVaultSecretValue(securitySecret, "SIGNED_KEY")

	cfg.Salt = getVaultSecretValueInt(securitySecret, "SALT", 10)
	cfg.AccessTokenLifeTime = getVaultSecretValueInt(securitySecret, "ACCESS_TOKEN_LIVE_TIME", 5)
	cfg.RefreshTokenLifeTime = getVaultSecretValueInt(securitySecret, "REFRESH_TOKEN_LIVE_TIME", 7)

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
