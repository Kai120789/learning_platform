ui = true
disable_mlock = true

api_addr     = "http://learning-platform-vault:8200"
cluster_addr = "https://learning-platform-vault:8201"

storage "raft" {
  path    = "/vault/data"
  node_id = "vault-local"
}

listener "tcp" {
  address     = "0.0.0.0:8200"
  tls_disable = true
}