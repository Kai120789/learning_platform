package config

import (
	"context"
	"fmt"
	vault "github.com/hashicorp/vault/api"
	"github.com/joho/godotenv"
	"os"
)

type Config struct {
	GRPCServerAddress string
	LogLevel          string
	MinioUrl          string
	MinioRootUser     string
	MinioRootPassword string
	MinioBucket       string
}

func GetConfig() *Config {
	_ = godotenv.Load()

	secret, err := getVaultSecrets(context.Background(), "learning-platform/local/media")
	if err != nil {
		panic("failed get vault secrets")
	}

	minioSecret, err := getVaultSecrets(context.Background(), "learning-platform/local/minio")
	if err != nil {
		panic("failed get vault minio secrets")
	}

	var cfg Config

	cfg.GRPCServerAddress = getVaultSecretValue(secret, "GRPC_SERVER_ADDRESS")
	cfg.LogLevel = getVaultSecretValue(secret, "LOG_LEVEL")
	cfg.MinioUrl = getVaultSecretValue(minioSecret, "MINIO_URL")
	cfg.MinioBucket = getVaultSecretValue(minioSecret, "MINIO_BUCKET")
	cfg.MinioRootUser = getVaultSecretValue(minioSecret, "MINIO_ROOT_USER")
	cfg.MinioRootPassword = getVaultSecretValue(minioSecret, "MINIO_ROOT_PASSWORD")

	return &cfg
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
