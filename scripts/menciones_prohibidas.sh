#!/usr/bin/env bash
# Rechaza que lo versionado nombre herramientas de asistencia con IA. Una sola lógica para scripts/verificar.sh,
# el gancho de pre-commit y el CI.
#   bash scripts/menciones_prohibidas.sh            revisa todo lo versionado (git ls-files)
#   bash scripts/menciones_prohibidas.sh --staged   revisa solo lo preparado para el commit
# Sale con 1 y lista archivo:línea si encuentra algo. Los corchetes de la expresión impiden que este archivo se encuentre a sí mismo.
set -o pipefail
cd "$(git rev-parse --show-toplevel)" || exit 2

PATRON='cl[a]ude|anthr[o]pic|cod[e]x|open[a]i|anatom[y]|diagram-desig[n]'
# Únicos archivos que pueden nombrar al asistente: registran con cuál se instalaron Spec Kit y BMad, y de ellos sale el comando
# de restauración (docs/METODO.md). Se comparan con la ruta exacta.
EXCEPCIONES=(.specify/init-options.json _bmad/_config/manifest.yaml)

# (sin `mapfile`: el bash 3.2 de macOS no lo trae)
archivos=()
if [ "${1:-}" = "--staged" ]; then
  while IFS= read -r -d '' f; do archivos+=("$f"); done < <(git diff --cached --name-only --diff-filter=ACMR -z)
else
  while IFS= read -r -d '' f; do archivos+=("$f"); done < <(git ls-files -z)
fi

hallazgos=0
for f in "${archivos[@]}"; do
  [ -f "$f" ] || continue
  for e in "${EXCEPCIONES[@]}"; do [ "$f" = "$e" ] && continue 2; done
  if [ "${1:-}" = "--staged" ]; then
    salida=$(git show ":$f" | grep -I -n -i -E "$PATRON" | sed "s#^#$f:#")
  else
    salida=$(grep -I -n -i -E "$PATRON" "$f" | sed "s#^#$f:#")
  fi
  if [ -n "$salida" ]; then printf '%s\n' "$salida"; hallazgos=$((hallazgos + 1)); fi
done

if [ "$hallazgos" -gt 0 ]; then
  echo "✗ menciones prohibidas en $hallazgos archivo(s): las herramientas de asistencia no se nombran en lo versionado." >&2
  exit 1
fi
echo "✓ sin menciones prohibidas (${#archivos[@]} archivos revisados)"
