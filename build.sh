#!/bin/sh
# Builds the browser half (WebAssembly) and the server half (native).
set -e
cd "$(dirname "$0")"
blood build aol_blood.client --target wasm32-unknown-unknown --emit cdylib --opt s -o web/aol.wasm
blood build
