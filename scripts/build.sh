#!/usr/bin/env bash
# Build the extension zip for extensions.gnome.org and GitHub releases.
#
#   ./scripts/build.sh            -> dist/<uuid>.shell-extension.zip
#   ./scripts/build.sh --install  -> also installs it for the current user
#
# Only needs: python3, msgfmt (gettext) and zip. No GNOME Shell required,
# so it runs the same way locally and in CI.
set -euo pipefail
cd "$(dirname "$0")/.."

meta() { python3 -c "import json,sys;print(json.load(open('extension/metadata.json'))[sys.argv[1]])" "$1"; }
UUID=$(meta uuid)
DOMAIN=$(meta gettext-domain)
STAGE="build/${UUID}"
ZIP="dist/${UUID}.shell-extension.zip"

rm -rf build "${ZIP}"
mkdir -p "${STAGE}" dist

cp extension/metadata.json extension/extension.js extension/stylesheet.css "${STAGE}/"
cp -r extension/lib extension/icons "${STAGE}/"

for po in po/*.po; do
    [[ -e "${po}" ]] || continue
    lang=$(basename "${po}" .po)
    mkdir -p "${STAGE}/locale/${lang}/LC_MESSAGES"
    msgfmt --check -o "${STAGE}/locale/${lang}/LC_MESSAGES/${DOMAIN}.mo" "${po}"
done

(cd "${STAGE}" && zip -qr -X "../../${ZIP}" .)
echo "Built ${ZIP} ($(du -h "${ZIP}" | cut -f1))"

if [[ "${1:-}" == "--install" ]]; then
    gnome-extensions install --force "${ZIP}"
    echo "Installed. On Wayland log out and back in, then run:"
    echo "  gnome-extensions enable ${UUID}"
fi
