#!/usr/bin/env bash
# Rinde para iPhone: compila la app, la firma con la clave de App Store Connect y la sube a TestFlight.
# Lo usan el flujo de GitHub Actions (.github/workflows/ios-testflight.yml) y Codemagic (codemagic.yaml).
# Funciona en cualquier Mac con Xcode 26 o posterior y Node 22, sin certificados instalados:
# Apple firma la app en su nube con la clave de la API (que necesita acceso de Administrador).
#
# Datos obligatorios (variables de entorno):
#   APPLE_TEAM_ID   Team ID de la cuenta de desarrollador (10 caracteres)
#   ASC_KEY_ID      ID de la clave de la API de App Store Connect
#   ASC_ISSUER_ID   ID del emisor de esa clave
#   ASC_KEY_P8      contenido completo del archivo AuthKey_XXXX.p8
# Opcionales:
#   APP_VERSION     versión visible en la App Store (1.0.1). Vacía = la de rinde-app/package.json
#   IOS_BUNDLE_ID   identificador de la app (por defecto es.rinde.app)
#   LOG_DIR         carpeta donde guardar los registros de Xcode
#   RINDE_TRACCE_ENDPOINT  dirección https:// del servidor de precios (rinde-proxy) que la app trae puesta.
#                          Vacía = el servidor compartido de Rinde y Táper en Render (https://rinde-taper-precios.onrender.com)
#
# Paso a paso: rinde-app/GUIA-APP-STORE.md
set -euo pipefail

cd "$(dirname "$0")/.."
WORK="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/rinde-testflight"
LOG_DIR="${LOG_DIR:-$WORK/logs}"
BUNDLE_ID="${IOS_BUNDLE_ID:-es.rinde.app}"
ARCHIVE="$WORK/Rinde.xcarchive"
KEY="$WORK/asc/AuthKey.p8"

on_github() { [ -n "${GITHUB_ACTIONS:-}" ]; }
fail() { if on_github; then echo "::error::$*"; else echo "ERROR: $*"; fi; exit 1; }
warn() { if on_github; then echo "::warning::$*"; else echo "AVISO: $*"; fi; }
step() { echo; echo "==> $*"; }

# Logs can be public (GitHub artifacts of a public repository), so the account identifiers are masked in them.
redact() {
  [ -d "$LOG_DIR" ] || return 0
  local f v s
  for f in "$LOG_DIR"/*.log; do
    [ -f "$f" ] || continue
    for v in ASC_KEY_ID ASC_ISSUER_ID APPLE_TEAM_ID; do
      s="${!v:-}"
      [[ "$s" =~ ^[A-Za-z0-9-]+$ ]] || continue
      sed -i.bak "s/$s/[$v]/g" "$f" && rm -f "$f.bak"
    done
  done
}
# Prints the Xcode errors of a log. On GitHub the first ones also become annotations, which show up
# in the run summary (and through the API) without opening the log.
show() { # $1 = log file, $2 = error | warning
  redact
  local errs
  errs=$(grep -E "error:|Error:" "$1" | head -40 || true)
  [ -z "$errs" ] || printf '%s\n' "$errs"
  if on_github && [ -n "$errs" ]; then
    printf '%s\n' "$errs" | head -5 | cut -c1-400 | sed 's/%/%25/g' |
      while IFS= read -r line; do echo "::${2:-error} title=$(basename "$1")::$line"; done
  fi
  echo "--- últimas líneas de $(basename "$1") ---"
  tail -n 40 "$1"
}

rm -rf "$WORK/asc" "$ARCHIVE" "$WORK/export"
mkdir -p "$WORK/asc" "$LOG_DIR"
trap 'redact; rm -rf "$WORK/asc"' EXIT

step "Comprobar los datos de Apple"
missing=""
for v in APPLE_TEAM_ID ASC_KEY_ID ASC_ISSUER_ID ASC_KEY_P8; do [ -n "${!v:-}" ] || missing="$missing $v"; done
[ -z "$missing" ] || fail "Faltan estos datos:$missing. En GitHub van en Settings → Secrets and variables → Actions; en Codemagic, en el grupo de variables «testflight»."
APPLE_TEAM_ID=$(printf '%s' "$APPLE_TEAM_ID" | tr -d '[:space:]')
ASC_KEY_ID=$(printf '%s' "$ASC_KEY_ID" | tr -d '[:space:]')
ASC_ISSUER_ID=$(printf '%s' "$ASC_ISSUER_ID" | tr -d '[:space:]')
export APPLE_TEAM_ID ASC_KEY_ID ASC_ISSUER_ID
[[ "$APPLE_TEAM_ID" =~ ^[A-Z0-9]{10}$ ]] || fail "APPLE_TEAM_ID no parece un Team ID: son 10 letras mayúsculas y números (developer.apple.com → Account → Membership details)."
[[ "$ASC_KEY_ID" =~ ^[A-Z0-9]{8,12}$ ]] || fail "ASC_KEY_ID no parece el ID de una clave: son unas 10 letras mayúsculas y números (App Store Connect → Usuarios y acceso → Integraciones)."
[[ "$ASC_ISSUER_ID" =~ ^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$ ]] || fail "ASC_ISSUER_ID no parece un ID de emisor: tiene la forma 12345678-90ab-cdef-1234-567890abcdef (encima de la tabla de claves)."

# The key may arrive with its line breaks lost, written as "\n" or with extra spaces; rebuild it in PEM form.
body=$(printf '%s' "$ASC_KEY_P8" | tr -d '\r' | sed -e 's/\\n//g' -e 's/-----BEGIN[A-Z ]*-----//g' -e 's/-----END[A-Z ]*-----//g' | tr -d ' \t\n')
{ echo "-----BEGIN PRIVATE KEY-----"; printf '%s\n' "$body" | fold -w 64; echo "-----END PRIVATE KEY-----"; } > "$KEY"
chmod 600 "$KEY"
if [ -z "$body" ] || ! openssl pkey -in "$KEY" -noout >/dev/null 2>&1; then
  fail "ASC_KEY_P8 no es una clave válida. Abre el archivo AuthKey_XXXX.p8 con un editor de texto y pega todo su contenido, incluidas las líneas BEGIN y END."
fi
echo "Datos completos. Identificador de la app: $BUNDLE_ID"

step "Versión"
VERSION=$(printf '%s' "${APP_VERSION:-}" | tr -d '[:space:]')
[ -n "$VERSION" ] || VERSION=$(node -p "require('./package.json').version")
[[ "$VERSION" =~ ^[0-9]+(\.[0-9]+){1,2}$ ]] || fail "Versión no válida: «$VERSION». Usa el formato 1.0 o 1.0.1"
# Build number = UTC date and time (26.1209.1930 = 2026-12-09 19:30). It always grows, whichever
# service uploads the build, so App Store Connect never rejects it as repeated.
read -r yy mo dd hh mi < <(date -u '+%y %m %d %H %M')
BUILD="${RINDE_BUILD_NUMBER:-$((10#$yy)).$((10#$mo * 100 + 10#$dd)).$((10#$hh * 100 + 10#$mi))}"
echo "Rinde $VERSION (compilación $BUILD)"

step "Xcode"
xcodebuild -version
major=$(xcodebuild -version | awk '/^Xcode / { split($2, v, "."); print v[1] + 0; exit }')
[ "${major:-0}" -ge 26 ] || fail "Este Mac usa Xcode $major y Apple exige Xcode 26 o posterior. En GitHub, lanza el flujo con otro Mac; en Codemagic, revisa «xcode» en codemagic.yaml."

step "Web de la app y proyecto nativo"
# The price server shared by Rinde and Táper (Render). Its address is public, not a secret; a GitHub or
# Codemagic variable RINDE_TRACCE_ENDPOINT, when set, takes its place.
export RINDE_TRACCE_ENDPOINT="${RINDE_TRACCE_ENDPOINT:-https://rinde-taper-precios.onrender.com}"
echo "Servidor de precios: $RINDE_TRACCE_ENDPOINT"
npm ci --no-audit --no-fund
npm run build

archive() { # $1 = log file, then extra xcodebuild arguments
  local log="$LOG_DIR/$1"; shift
  rm -rf "$ARCHIVE"
  (cd ios/App && xcodebuild archive \
    -project App.xcodeproj -scheme App -configuration Release \
    -destination 'generic/platform=iOS' -archivePath "$ARCHIVE" \
    DEVELOPMENT_TEAM="$APPLE_TEAM_ID" PRODUCT_BUNDLE_IDENTIFIER="$BUNDLE_ID" \
    MARKETING_VERSION="$VERSION" CURRENT_PROJECT_VERSION="$BUILD" \
    "$@") > "$log" 2>&1
}

upload() { # $1 = log file. Apple signs the archive for the App Store in its cloud and uploads it.
  cat > "$WORK/ExportOptions.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>upload</string>
  <key>signingStyle</key><string>automatic</string>
  <key>teamID</key><string>${APPLE_TEAM_ID}</string>
  <key>uploadSymbols</key><true/>
  <key>manageAppVersionAndBuildNumber</key><false/>
</dict>
</plist>
EOF
  rm -rf "$WORK/export"
  xcodebuild -exportArchive \
    -archivePath "$ARCHIVE" \
    -exportOptionsPlist "$WORK/ExportOptions.plist" \
    -exportPath "$WORK/export" \
    -allowProvisioningUpdates \
    -authenticationKeyPath "$KEY" \
    -authenticationKeyID "$ASC_KEY_ID" \
    -authenticationKeyIssuerID "$ASC_ISSUER_ID" \
    > "$LOG_DIR/$1" 2>&1
}

signing_problem() { grep -E "error:|Error" "$1" | grep -qiE "sign|provision|certificate|profile|entitlement|team"; }
# Errors that another way of building would not fix: account, key, agreements, version or app record.
# Only error lines count: xcodebuild also prints its own command line, which contains "-authentication…".
account_problem() { grep -E "error:|Error" "$1" | grep -qiE "agreement|authenticat|not authorized|NOT_AUTHORIZED|forbidden|401|expired|Cloud signing permission|must contain a higher version|bundle version must be higher|No suitable application records|ITMS-"; }

# Three ways to build the archive, from the one that needs least from Apple to the one that needs most.
# The App Store signature is always added afterwards, when uploading, with Apple's cloud certificate.
STRATEGIES=(local unsigned automatic)
describe() {
  case "$1" in
    local) echo "firmada para ejecutar en local" ;;
    unsigned) echo "sin firmar" ;;
    automatic) echo "con la firma automática de Apple" ;;
  esac
}
args_for() {
  case "$1" in
    local) echo "CODE_SIGN_STYLE=Automatic CODE_SIGN_IDENTITY=- AD_HOC_CODE_SIGNING_ALLOWED=YES" ;;
    unsigned) echo "CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY=" ;;
    automatic) echo "CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates -authenticationKeyPath $KEY -authenticationKeyID $ASC_KEY_ID -authenticationKeyIssuerID $ASC_ISSUER_ID" ;;
  esac
}

for s in "${STRATEGIES[@]}"; do
  step "Compilar ($(describe "$s"))"
  # shellcheck disable=SC2046
  if ! archive "archive-$s.log" $(args_for "$s"); then
    if signing_problem "$LOG_DIR/archive-$s.log" && [ "$s" != automatic ]; then
      warn "Xcode no aceptó compilar la app $(describe "$s"); pruebo de otra forma."
      show "$LOG_DIR/archive-$s.log" warning
      continue
    fi
    show "$LOG_DIR/archive-$s.log" error
    fail "No se pudo compilar la app. El detalle está arriba y en los registros de Xcode."
  fi
  tail -n 3 "$LOG_DIR/archive-$s.log"

  step "Firmar y subir a App Store Connect"
  if upload "upload-$s.log"; then
    tail -n 5 "$LOG_DIR/upload-$s.log"
    echo
    echo "Rinde $VERSION ($BUILD) subida a App Store Connect."
    echo "Aparecerá en TestFlight cuando Apple termine de procesarla (normalmente entre 5 y 30 minutos)."
    if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
      {
        echo "### Rinde $VERSION ($BUILD) subida a App Store Connect"
        echo "Aparecerá en TestFlight cuando Apple termine de procesarla (normalmente entre 5 y 30 minutos)."
      } >> "$GITHUB_STEP_SUMMARY"
    fi
    exit 0
  fi
  if account_problem "$LOG_DIR/upload-$s.log" || [ "$s" = automatic ]; then
    show "$LOG_DIR/upload-$s.log" error
    fail "Apple no aceptó la subida. El detalle está arriba; busca el mensaje en «Problemas frecuentes» de la guía."
  fi
  warn "Apple no pudo firmar la app compilada $(describe "$s"); pruebo de otra forma."
  show "$LOG_DIR/upload-$s.log" warning
done
fail "No se pudo firmar la app de ninguna forma. Pasa los registros de Xcode para revisarlo."
