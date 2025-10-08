#!/usr/bin/env bash
set -euo pipefail
apt-get update -y && apt-get install -y pkg-config libssl-dev curl build-essential jq git ca-certificates
curl -sSfL https://release.solana.com/stable/install | sh -s -
export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
curl https://sh.rustup.rs -sSf | sh -s -- -y
. "$HOME/.cargo/env"
cargo install --git https://github.com/coral-xyz/anchor avm --locked
export PATH="$HOME/.cargo/bin:$PATH"
avm install latest
avm use latest
anchor --version
solana --version
RUST_LOG=info anchor build
