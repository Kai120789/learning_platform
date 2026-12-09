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
	LogLevel          string
	DBDSN             string
	GRPCServerAddress string
}

func GetConfig() *Config {
	_ = godotenv.Load()

	role := os.Getenv("VAULT_KUBERNETES_ROLE")
	if role == "" {
		return &Config{
			GRPCServerAddress: os.Getenv("GRPC_SERVER_ADDRESS"),
			LogLevel:          os.Getenv("LOG_LEVEL"),
			DBDSN:             os.Getenv("DBDSN"),
		}
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	client, err := newVaultClient(ctx, role)
	if err != nil {
		panic(fmt.Errorf("load schedules config: %w", err))
	}

	kv := client.KVv2("secret")
	secret, err := kv.Get(ctx, "learning-platform/local/schedules")
	if err != nil {
		panic(fmt.Errorf("read Vault secret learning-platform/local/schedules: %w", err))
	}

	var cfg Config
	cfg.GRPCServerAddress = getVaultSecretValue(secret, "GRPC_SERVER_ADDRESS")
	cfg.LogLevel = getVaultSecretValue(secret, "LOG_LEVEL")
	cfg.DBDSN = getVaultSecretValue(secret, "DBDSN")

	return &cfg
}

func newVaultClient(ctx context.Context, role string) (*vault.Client, error) {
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

	return client, nil
}

func getVaultSecretValue(secret *vault.KVSecret, secretName string) string {
	if val := secret.Data[secretName].(string); val != "" {
		return val
	}

	return ""
}
