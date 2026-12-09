# Rinde para iPhone

La app de [`../rinde/`](../rinde/) como app nativa de iOS para la App Store, hecha con [Capacitor](https://capacitorjs.com) 8. El código de la app está en `rinde/`; esta carpeta solo tiene el contenedor nativo y el material de la tienda.

**Para publicarla, sigue [GUIA-APP-STORE.md](GUIA-APP-STORE.md).**

## Comandos

```bash
npm ci            # dependencias (Node 22 o posterior)
npm run build     # copia la app web a www/ y la sincroniza con el proyecto de iOS
npm run open      # abre el proyecto en Xcode (solo en un Mac)
node tools/capturas.mjs   # rehace las capturas de la App Store (necesita Playwright)
```

`npm run build` ejecuta `node ../rinde/tools/build.mjs --app` y `cap sync ios`. La versión de la tienda no lleva las compras de Dia de la web (`js/data/seed.js` va vacío), ni manifiesto ni service worker.

## Qué hay aquí

```
capacitor.config.json   identificador es.rinde.app, color de fondo y barra de estado
ios/App/                proyecto de Xcode (Swift Package Manager)
  App/Info.plist        español, solo iPhone en vertical, textos de cámara y fotos, sin cifrado propio
  App/PrivacyInfo.xcprivacy  manifiesto de privacidad: no recopila datos ni hace seguimiento
  App/Assets.xcassets   icono de 1024 px (lo genera ../rinde/tools/make-icons.mjs)
  CapApp-SPM/           paquetes nativos (lo gestiona Capacitor: no editar a mano)
store/                  ficha de la App Store y capturas de 6,9"
tools/                  capturas.mjs y los datos de ejemplo de las capturas (demo.mjs);
                        testflight.sh compila, firma y sube la app a TestFlight
www/                    copia generada de la app web (no se sube al repositorio)
```

Plugins nativos: Haptics (vibración), StatusBar (barra de estado), Share (hoja de compartir) y Filesystem (archivo temporal para compartir la copia de seguridad). Se usan desde `../rinde/js/core/platform.js`.

La subida a TestFlight la hace [`tools/testflight.sh`](tools/testflight.sh), que se lanza desde GitHub Actions ([`ios-testflight.yml`](../.github/workflows/ios-testflight.yml)) o desde Codemagic ([`codemagic.yaml`](../codemagic.yaml)) cuando GitHub no tiene Macs libres. Paso a paso: [`GUIA-APP-STORE.md`](GUIA-APP-STORE.md).
