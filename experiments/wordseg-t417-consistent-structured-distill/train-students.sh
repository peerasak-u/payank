#!/bin/bash
set -euo pipefail
node -e 'if(!require("./selection-aggregate.json").pass||!require("./native-target-aggregate.json").pass||!require("./teacher-parity-aggregate.json").pass)process.exit(1)'
for k in 0 1 2; do for s in 6101 7103; do for a in D I J N; do echo "$k $s $a";done;done;done | xargs -n3 -P6 bash -c 'k=$0;s=$1;a=$2; ./native-qat "$a-f$k-s$s" "outer$k-matrix-private.u32" .01432486979788792 .06 0 4 - 0 "$s" "outer$k-$a-private.f32" "outer$k-weight-private.f32" > "$a-f$k-s$s-private.log"'
