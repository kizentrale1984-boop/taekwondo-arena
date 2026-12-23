# bash tests/log.sh "geändert" "Ergebnis" -> Protokollzeile mit echter Uhrzeit, Commit, Upload
cd "$(dirname "$0")/.."; sed -i "s/tkd-v[0-9]*/tkd-v$(date +%s)/" sw.js
echo "| $(date +%H:%M) | $1 | $2 |" >> PROTOKOLL.md; git add -A; git commit -qm "$1"; git push -q 2>&1 | grep -v negotiation; echo "$(date +%H:%M:%S), vergangen: $(( ($(date +%s)-$(cat /tmp/start))/60 )) min"
