#!/bin/bash
# Run only from a reviewed, pinned copy on delegate-box.
set -eu
umask 077
export PATH="$HOME/.local/bin:/usr/bin:/bin"
cd "$(dirname "$0")"
state="$HOME/.local/state/pulse-patrol/harness"
mkdir -p "$state"
run=$(date -u +%Y%m%dT%H%M%SZ)
result=0
for model in gpt-5.6-luna gpt-6-luna; do
  dir="$state/$run-$model"
  if ! python3 replay.py "$dir" --model "$model"; then
    result=1
    if [ ! -f "$dir/report.json" ]; then
      mkdir -p "$dir"
      printf '%s\n' 'unverified' > "$dir/incomplete"
    fi
  fi
done
python3 feedback.py
exit "$result"
