#!/usr/bin/env bash
# Start and stop local servers without touching anybody else's.
#   scripts/kit/proc.sh start <name> <port> <command...>    refuses a busy port
#   scripts/kit/proc.sh stop <name> | status
set -euo pipefail
cd "$(dirname "$0")/../.."
DIR=".run"; mkdir -p "$DIR"
started() { ps -o lstart= -p "$1" 2>/dev/null | tr -s ' ' || true; }
# The start time is compared too: the system reuses process numbers.
alive() { [ -s "$DIR/$1.start" ] && [ "$(started "$(cut -d' ' -f1 "$DIR/$1.pid")")" = "$(cat "$DIR/$1.start")" ]; }
forget() { rm -f "${DIR:?}/${1:?}.pid" "${DIR:?}/${1:?}.start"; }
case "${2:-ok}" in *[!A-Za-z0-9_-]*) echo "name: letters, digits, - and _ only" >&2; exit 2 ;; esac
case "${1:-}" in
  start)
    name="$2"; port="$3"; shift 3
    if alive "$name"; then echo "$name is already running" >&2; exit 1; fi
    if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
      echo "port $port is busy. It may be another session's server; choose another port:" >&2
      lsof -nP -iTCP:"$port" -sTCP:LISTEN >&2; exit 1
    fi
    # Its own process group, so stop reaches the children and nothing else.
    perl -e 'setpgrp(0,0); exec @ARGV or die "cannot start: $!"' "$@" >"$DIR/$name.log" 2>&1 </dev/null &
    pid=$!; echo "$pid $port" >"$DIR/$name.pid"; started "$pid" >"$DIR/$name.start"
    for _ in $(seq 1 60); do
      if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then echo "$name is up on port $port (process $pid, log $DIR/$name.log)"; exit 0; fi
      if ! kill -0 "$pid" 2>/dev/null; then echo "$name stopped at once:" >&2; tail -20 "$DIR/$name.log" >&2; forget "$name"; exit 1; fi
      sleep 0.5
    done
    echo "$name did not open port $port in 30 seconds; see $DIR/$name.log" >&2; exit 1 ;;
  stop)
    if ! alive "$2"; then echo "$2 is not running (nothing stopped)"; forget "$2"; exit 0; fi
    pid="$(cut -d' ' -f1 "$DIR/$2.pid")"; kill -TERM -- "-$pid"
    for _ in $(seq 1 20); do kill -0 "$pid" 2>/dev/null || break; sleep 0.25; done
    if kill -0 "$pid" 2>/dev/null; then kill -KILL -- "-$pid"; fi
    forget "$2"; echo "$2 stopped" ;;
  status)
    found=0
    for f in "$DIR"/*.pid; do
      [ -e "$f" ] || continue
      found=1; n="$(basename "$f" .pid)"
      if alive "$n"; then echo "$n: running, port $(cut -d' ' -f2 "$f")"; else echo "$n: not running"; fi
    done
    [ "$found" = 1 ] || echo "nothing started here" ;;
  *) sed -n 2,4p "$0"; exit 2 ;;
esac
