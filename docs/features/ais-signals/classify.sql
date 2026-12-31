-- AIS 訊號判斷依據（2026-12-31 v2）。回傳依據代碼；類別由代碼決定：
--   gear    漁網標：battery / voltage / word / serial
--   ship    船    ：typed / odd_id / named
--   unknown 未明  ：distress / buoy / test / garbled / no_name / weak
-- 順序有意義：先命中先算。規則說明與驗證數字見同目錄 README.md。
CREATE OR REPLACE FUNCTION live.ais_signal_reason(p_mmsi text, p_name text, p_type text)
RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE
SET search_path TO 'pg_catalog', 'pg_temp'
AS $$
  SELECT CASE
    WHEN n ~ 'CWA|WEATHER|^BUOY ?[0-9]$' AND left(p_mmsi, 2) = '99' THEN 'buoy'
    WHEN n ~ '[0-9][0-9A-F]? *%[])]*$' AND junk <= 1 THEN 'battery'
    WHEN junk = 0 AND n ~ '([ _]|^)[0-9]{1,2}([.][0-9]{1,2})?V[0-9]?$|_[0-9]{1,2}[.][0-9]?$' THEN 'voltage'
    WHEN junk = 0 AND NOT (mid AND COALESCE(p_type, '') IN ('貨船','油輪','客輪','高速船','拖船','疏浚船','執法船','引水船'))
     AND n ~ 'NET ?FISH|FISH(ING)? ?NET|NET ?MARK|(^|[^A-Z])NET([^A-Z]|$)|^NET[A-Z]{2,4}[0-9]|BUOY|YU ?BIAO|WANG ?BIAO|LONGBIAO|GU ?DING ?WANG|WANG ?WEI ?YI|YANG ?ZHI *-? *[0-9]' THEN 'word'
    WHEN p_mmsi ~ '^97[024][0-9]{6}$' THEN 'distress'
    WHEN n ~ 'TEST' THEN 'test'
    WHEN NOT known AND junk = 0
     AND n ~ '[0-9]{3,}( ?[-+*] ?([A-Z]-?)?|-+ *| +)[0-9]{1,3}[-=]*$|[0-9]{3,}[ -]*[A-Z]-?[0-9]{1,3}[-=]*$|^[0-9]{1,2}CT[0-9]-?[0-9]{4}|[0-9]{2}[- ]+[0-9]{2}C$' THEN 'serial'
    WHEN junk >= 2 AND NOT (mid AND known) THEN 'garbled'
    WHEN mid AND known THEN 'typed'
    WHEN known AND n <> '' THEN 'odd_id'
    WHEN mid AND n ~ '[A-Z]{2}' THEN 'named'
    WHEN n = '' THEN 'no_name'
    ELSE 'weak'
  END
  FROM (
    SELECT n,
      length(n) - length(regexp_replace(n, '["$!?;<>@^`{}|\\&#,]|[^ -~]', '', 'g')) AS junk,
      p_mmsi ~ '^[0-9]{9}$' AND left(p_mmsi, 3) BETWEEN '201' AND '775' AS mid,
      COALESCE(p_type, '') IN ('漁船','貨船','油輪','客輪','高速船','拖船','疏浚船','遊艇','帆船','引水船','執法船','港口小艇') AS known
    FROM (SELECT upper(btrim(COALESCE(p_name, ''))) AS n) a
  ) b
$$;

CREATE OR REPLACE FUNCTION live.ais_signal_kind(p_reason text)
RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE
SET search_path TO 'pg_catalog', 'pg_temp'
AS $$
  SELECT CASE WHEN p_reason IN ('battery','voltage','word','serial') THEN 'gear'
              WHEN p_reason IN ('typed','odd_id','named') THEN 'ship' ELSE 'unknown' END
$$;
