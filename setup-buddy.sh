#!/bin/sh
# Downloads the pinned local buddy runtime and weights. Safe to re-run.
set -eu
cd "$(dirname "$0")"

DATA_DIR="${AOL_DATA_DIR:-data}"
ROOT="$DATA_DIR/buddy"
STATUS="$ROOT/status.json"
LLAMA_TAG="b13837"
MODEL_FILE="qwen2.5-1.5b-instruct-q4_k_m.gguf"
MODEL_URL="https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/${MODEL_FILE}"
MODEL_SHA="6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e"
MODEL_BYTES=1117320736

mkdir -p "$ROOT/models" "$ROOT/llama" "$ROOT/tmp"

write_status() {
  state="$1"
  message="$2"
  got="${3:-0}"
  total="${4:-0}"
  printf '{"state":"%s","message":"%s","got":%s,"total":%s}\n' "$state" "$message" "$got" "$total" > "$STATUS.tmp"
  mv "$STATUS.tmp" "$STATUS"
}

fail() {
  write_status "error" "$1" 0 0
  echo "$1" >&2
  exit 1
}

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || fail "This setup needs $1."
}

sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$1" | awk '{print $1}'
  else
    fail "This setup needs sha256sum or shasum."
  fi
}

file_size() {
  if [ -f "$1" ]; then
    wc -c < "$1" | tr -d ' '
  else
    echo 0
  fi
}

download() {
  url="$1"
  dest="$2"
  expect_sha="$3"
  expect_bytes="$4"
  label="$5"

  if [ -f "$dest" ]; then
    got_sha=$(sha256_of "$dest")
    if [ "$got_sha" = "$expect_sha" ]; then
      write_status "downloading" "$label already here." "$expect_bytes" "$expect_bytes"
      return
    fi
    rm -f "$dest"
  fi

  part="$dest.part"
  rm -f "$part"
  write_status "downloading" "$label" 0 "$expect_bytes"
  curl -fL --retry 3 --retry-delay 2 "$url" -o "$part" &
  pid=$!
  while kill -0 "$pid" 2>/dev/null; do
    got=$(file_size "$part")
    write_status "downloading" "$label" "$got" "$expect_bytes"
    sleep 0.4
  done
  if ! wait "$pid"; then
    rm -f "$part"
    fail "Could not download $label. Check the network and try again."
  fi
  got_sha=$(sha256_of "$part")
  if [ "$got_sha" != "$expect_sha" ]; then
    rm -f "$part"
    fail "The download of $label did not match the expected checksum."
  fi
  mv "$part" "$dest"
}

need_cmd curl
need_cmd tar
need_cmd awk

os=$(uname -s)
arch=$(uname -m)
case "$os-$arch" in
  Linux-x86_64)
    llama_file="llama-${LLAMA_TAG}-bin-ubuntu-x64.tar.gz"
    llama_sha="48f38fdb05d9a7e254c964e8512859e51a319608142fdfeba648a1df0e116be7"
    llama_bytes=24883454
    ;;
  Linux-aarch64|Linux-arm64)
    llama_file="llama-${LLAMA_TAG}-bin-ubuntu-arm64.tar.gz"
    llama_sha="fbd67a5588dbbac1fbd336560a4ab436422e685c055609c15cfbec64a8fdb0bb"
    llama_bytes=20312646
    ;;
  Darwin-arm64)
    llama_file="llama-${LLAMA_TAG}-bin-macos-arm64.tar.gz"
    llama_sha="b43bb212f0c573e2912521107c1ab6cabb42ea26773da54722c3e62f9c7b2814"
    llama_bytes=17971751
    ;;
  *)
    fail "The local buddy setup currently supports Linux x86-64, Linux arm64, and Apple Silicon Macs."
    ;;
esac

llama_url="https://github.com/ggml-org/llama.cpp/releases/download/${LLAMA_TAG}/${llama_file}"
write_status "downloading" "Starting local buddy setup..." 0 0

download "$llama_url" "$ROOT/tmp/$llama_file" "$llama_sha" "$llama_bytes" "Downloading the chat runtime..."
write_status "unpacking" "Unpacking the chat runtime..." 0 0
rm -rf "$ROOT/llama"
mkdir -p "$ROOT/llama"
tar -xzf "$ROOT/tmp/$llama_file" -C "$ROOT/llama" --strip-components=1
# Blood walks the project folder and refuses symbolic links, so keep real files.
find "$ROOT/llama" -type l | while IFS= read -r link; do
  target=$(python3 -c 'import os,sys; print(os.path.realpath(sys.argv[1]))' "$link")
  rm -f "$link"
  cp "$target" "$link"
done
if [ ! -x "$ROOT/llama/llama-server" ]; then
  fail "The chat runtime unpacked, but llama-server is missing."
fi

download "$MODEL_URL" "$ROOT/models/$MODEL_FILE" "$MODEL_SHA" "$MODEL_BYTES" "Downloading CyberPal98 (about 1.1 GB)..."
write_status "ready" "CyberPal98 is ready. Double-click that name in the Buddy List." "$MODEL_BYTES" "$MODEL_BYTES"
echo "CyberPal98 is ready."
