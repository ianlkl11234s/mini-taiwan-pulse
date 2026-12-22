#!/usr/bin/env bash
# Weekly Audit — 收集器編排（純讀，不改任何專案檔）
#
# 用法：bash scripts/audit/weekly/run_all.sh [--skip-network] [--only <name>]
#
# 九支收集器各自獨立、互不依賴；任何一支失敗都不中斷其他支，
# 失敗事實會記進 _all.json 的 failed[]，由 skill 判讀時據實寫進報告（不靜默補勾）。
#
# ⚠️ 建議執行時段：週日晚上或週一早上。避開台灣 10:00-20:00 餐期尖峰，
#    因為 collect_supabase / probe_upstream 會對正式 DB 下較重的查詢。
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
CACHE_DIR="$REPO_ROOT/.claude/.cache/weekly-audit"
mkdir -p "$CACHE_DIR"
cd "$REPO_ROOT"

# ---- 沒有 .env 的主機（delegate-box 排程）：改讀主機設定檔，把名稱對應成各收集器讀的名稱 ----
# 本機開發有 .env 時完全不走這段。只 export、絕不 echo 值；已經有值的不覆蓋。
# 對應：唯讀 DB 連線、S3 金鑰、R2（rclone 的 r2: remote 用環境變數設定，不寫 rclone.conf）。
HOST_ENV="${PULSE_AUDIT_ENV:-$HOME/.config/pulse-patrol/env}"
if [ ! -f "$REPO_ROOT/.env" ] && [ -f "$HOST_ENV" ]; then
  set -a
  # shellcheck disable=SC1090
  . "$HOST_ENV" >/dev/null 2>&1
  set +a
  export SUPABASE_DB_URL="${SUPABASE_DB_URL:-${SUPABASE_DB_URL_CLOUD_AGENT_RO:-}}"
  export S3_ACCESS_KEY="${S3_ACCESS_KEY:-${AWS_ACCESS_KEY_ID:-}}"
  export S3_SECRET_KEY="${S3_SECRET_KEY:-${AWS_SECRET_ACCESS_KEY:-}}"
  export S3_REGION="${S3_REGION:-${AWS_DEFAULT_REGION:-}}"
  export S3_BUCKET="${S3_BUCKET:-}"
  if [ -n "${R2_ACCESS_KEY_ID:-}" ] && [ -n "${R2_ENDPOINT:-}" ] && [ -z "${RCLONE_CONFIG_R2_TYPE:-}" ]; then
    export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare
    export RCLONE_CONFIG_R2_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID"
    export RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="${R2_SECRET_ACCESS_KEY:-}"
    export RCLONE_CONFIG_R2_ENDPOINT="$R2_ENDPOINT"
    export R2_ENDPOINT_URL="${R2_ENDPOINT_URL:-$R2_ENDPOINT}"  # collect_storage 用它遮蔽輸出
  fi
  echo "env  沒有 .env，改讀主機設定檔（$(basename "$HOST_ENV")）"
fi

SKIP_NETWORK=0
ONLY=""
while [ $# -gt 0 ]; do
  case "$1" in
    --skip-network) SKIP_NETWORK=1; shift ;;
    --only) ONLY="${2:-}"; shift 2 ;;
    *) echo "未知參數：$1" >&2; exit 2 ;;
  esac
done

# name|runner|script|needs_network
COLLECTORS=(
  "supabase|bash|scripts/audit/weekly/collect_supabase.sh|1"
  "upstream|bash|scripts/audit/weekly/probe_upstream.sh|1"
  "layers|vite-node|scripts/audit/weekly/probe_layers.ts|1"
  "production|bash|scripts/audit/weekly/probe_production.sh|1"
  "runtime|tsx|scripts/audit/weekly/probe_runtime.ts|1"
  "storage|bash|scripts/audit/weekly/collect_storage.sh|1"
  "docs|vite-node|scripts/audit/weekly/check_docs.ts|0"
  "hygiene|bash|scripts/audit/weekly/check_hygiene.sh|0"
  "lineage|bash|scripts/audit/weekly/collect_lineage.sh|0"
)

if [ -n "$ONLY" ]; then
  case " ${COLLECTORS[*]} " in
    *" $ONLY|"*) ;;
    *) echo "未知收集器 $ONLY" >&2; exit 2 ;;
  esac
fi
signature() {
  python3 -c 'import os,sys; p=sys.argv[1]; print((os.stat(p).st_ino,os.stat(p).st_mtime_ns) if os.path.isfile(p) else None)' "$1"
}
STARTED_AT="$(date -Iseconds)"
OK=(); FAILED=(); SKIPPED=()

for entry in "${COLLECTORS[@]}"; do
  IFS='|' read -r name runner script needs_net <<< "$entry"
  if [ -n "$ONLY" ] && [ "$ONLY" != "$name" ]; then continue; fi

  if [ "$SKIP_NETWORK" = "1" ] && [ "$needs_net" = "1" ]; then
    echo ",skip  $name (--skip-network)"; SKIPPED+=("$name"); continue
  fi
  if [ ! -f "$script" ]; then
    echo "FAIL  $name (腳本不存在: $script)"; FAILED+=("$name"); continue
  fi

  before=$(signature "$CACHE_DIR/$name.json") || exit 1
  echo ">>  $name ..."
  t0=$(date +%s)
  # check_docs／probe_layers 會 import THEMES／國家包 → localeStore 的 import.meta.glob，tsx 不支援，改用 vite-node
  case "$runner" in
    tsx) npx tsx "$script" ;;
    vite-node) NODE_ENV=production npx vite-node "$script" ;;
    *) bash "$script" ;;
  esac
  rc=$?
  t1=$(date +%s)

  if [ $rc -eq 0 ]; then
    after=$(signature "$CACHE_DIR/$name.json") || exit 1
    if [ "$before" = "$after" ]; then
      echo "FAIL $name 缺本輪輸出"; FAILED+=("$name")
    else
      OK+=("$name")
    fi
  else
    echo "FAIL $name exit=$rc ($((t1-t0))s)"; FAILED+=("$name")
  fi
done

python3 - "$CACHE_DIR" "$STARTED_AT" "${OK[*]:-}" "${FAILED[*]:-}" "${SKIPPED[*]:-}" <<'PY'
import json, sys, pathlib, datetime
cache, started = pathlib.Path(sys.argv[1]), sys.argv[2]
ok, failed, skipped = sys.argv[3].split(), sys.argv[4].split(), sys.argv[5].split()
collectors = {}
for name in ok.copy():
    f = cache / f"{name}.json"
    try:
        value = json.loads(f.read_text(encoding="utf-8"))
        if not isinstance(value, dict) or not isinstance(value.get("findings"), list) or not all(isinstance(x, dict) for x in value["findings"]):
            raise ValueError("格式不符")
    except (OSError, ValueError) as e:
        value = {"ok": False, "errors": [f"收集結果不可讀: {type(e).__name__}"], "findings": []}
    collectors[name] = value
    if value.get("ok") is not True:
        ok.remove(name)
        failed.append(name)
    else:
        print(f"ok   {name}")
out = {
    "run_started_at": started,
    "run_finished_at": datetime.datetime.now().astimezone().isoformat(timespec="seconds"),
    "ok": ok, "failed": failed, "skipped": skipped,
    "collectors": collectors,
}
(cache / "_all.json").write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")

findings = [f for c in collectors.values() for f in c.get("findings", [])]
tally = {lv: sum(1 for f in findings if f.get("level") == lv) for lv in ("red", "yellow", "green")}
print("\n-- 收集完成 --")
print(f"成功 {len(ok)} / 失敗 {len(failed)} / 略過 {len(skipped)}")
print(f"findings: RED {tally['red']} / YELLOW {tally['yellow']} / GREEN {tally['green']}")
if failed:
    print(f"!! 失敗的收集器: {', '.join(failed)} -- 報告必須據實記為 blocked，不可當作無異常")
print(f"-> {cache/'_all.json'}")
sys.exit(1 if failed else 0)
PY
exit $?
