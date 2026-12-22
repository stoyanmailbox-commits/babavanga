#!/usr/bin/env bash
# Carry the script and style files of recent releases into this one.
#
# For a minute after a publish, and for as long as someone keeps a tab open, an older page
# still asks for the files it was built with. Their names contain a content hash, so old and
# new sit side by side without clashing. Without them such a page breaks.
#
# Usage: keep-previous-assets.sh <build folder> <folder kept between releases> <release number>
set -euo pipefail
out=$1 kept=$2 release=$3
keep=10 # releases, this one included

[ -d "$out/_next/static" ] || { echo "no $out/_next/static: build first" >&2; exit 1; }
mkdir -p "$kept"

# remember this release's own files before older ones are mixed in
rm -rf "${kept:?}/$release"
cp -R "$out/_next/static" "$kept/$release"

ls "$kept" | sort -rn | tail -n +$((keep + 1)) | while read -r old; do rm -rf "${kept:?}/$old"; done

before=$(find "$out/_next/static" -type f | wc -l)
for dir in "$kept"/*/; do
  (cd "$dir" && find . -type f) | while read -r file; do
    [ -e "$out/_next/static/$file" ] && continue
    mkdir -p "$(dirname "$out/_next/static/$file")"
    cp "$dir$file" "$out/_next/static/$file"
  done
done
after=$(find "$out/_next/static" -type f | wc -l)
echo "This build: $((before)) files. Kept from earlier releases: $((after - before))."
