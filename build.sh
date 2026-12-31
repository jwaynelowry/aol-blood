#!/bin/sh
# Builds the page (WebAssembly), the server (native) and the relay (native).
set -e
cd "$(dirname "$0")"
blood build aol_blood.client --target wasm32-unknown-unknown --emit cdylib --opt s -o web/aol.wasm
blood build
blood build aol_blood.relay.main -o aol_relay
