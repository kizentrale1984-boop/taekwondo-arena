# Nach jedem Bau der Figuren oder des Publikums: bash tools/figur/packen.sh – legt die gepackten Fassungen neben die großen Dateien
cd "$(dirname "$0")/../../data" && for f in *.bin; do gzip -9nkf "$f"; done; ls -l *.gz | awk '{print $5,$9}'
