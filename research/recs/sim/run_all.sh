#!/bin/zsh
set -eu
cd "${0:A:h}"
py=../.work/venv/bin/python
tag=${TAG:-main}
out=../.work/sim/runs/$tag
mkdir -p "$out"
personas=(bollywood_romance punjabi_party telugu_film tamil_film retro_hindi lofi_chill devotional desi_hiphop kannada_film bilingual_hi_pa mood_switcher)
systems=(${=SYSTEMS:-reco_chain current +signals +rerank +retrieval +session +cooldown full_no_learner})
jobs=()
for p in "${personas[@]}"; do for s in "${systems[@]}"; do for r in $(seq 0 $(( ${REPS:-3} - 1 ))); do
  jobs+=("$p $s $r")
done; done; done
printf '%s\n' "${jobs[@]}" | xargs -P "${PAR:-24}" -L 1 zsh -c 'nice -n 10 '"$py"' sim.py --days '"${DAYS:-10}"' --personas "$0" --systems "$1" --rep "$2" '"${EXTRA:-}"' --out "runs/'"$tag"'/$0.$1.$2.json" 2>/dev/null'
"$py" -c "
import json, glob
rows = [r for f in sorted(glob.glob('$out/*.json')) for r in json.load(open(f))]
json.dump(rows, open('../.work/sim/$tag.json', 'w')); print(len(rows), 'rows')
"
