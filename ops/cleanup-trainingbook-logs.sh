#!/bin/bash
set -eu

log_directory=${TRAININGBOOK_LOG_HOST_DIR:-/data/trainingbook}
keep_date=$(date -u -d yesterday +%F)

if [ ! -d "$log_directory" ]; then
    echo "TrainingBook log directory not found: $log_directory" >&2
    exit 1
fi

# Keep yesterday's archive for the manual download window. Remove older
# date-rotated logs; leave the active trainingbook.log untouched.
for rotated_log in "$log_directory"/trainingbook.log.????-??-??; do
    [[ -f "$rotated_log" ]] || continue
    log_date=${rotated_log##*.}
    if [[ "$log_date" < "$keep_date" ]]; then
        rm -- "$rotated_log"
    fi
done
