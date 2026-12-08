package config

import (
	"context"
	"fmt"
	"os"
	"strings"
	"time"

	vault "github.com/hashicorp/vault/api"
	"github.com/joho/godotenv"
)

const vaultServiceAccountTokenPath = "/var/run/secrets/vault/token"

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

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	client, err := newVaultClient(ctx)
	if err != nil {
		panic(fmt.Errorf("load media config: %w", err))
	}

	kv := client.KVv2("secret")
	secret, err := kv.Get(ctx, "learning-platform/local/media")
	if err != nil {
		panic(fmt.Errorf("read Vault secret learning-platform/local/media: %w", err))
	}

	minioSecret, err := kv.Get(ctx, "learning-platform/local/minio")
	if err != nil {
		panic(fmt.Errorf("read Vault secret learning-platform/local/minio: %w", err))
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
