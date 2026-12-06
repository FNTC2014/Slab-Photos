# Slab Plates — Archival Plate | Brand implementation package

The approved identity is a square catalogue frame enclosing diagonally staggered coin rims and two certification-label rules. Do not use the earlier symmetrical Plate Pair, redraw the mark, replace it with an emoji, or add shadows, gradients, national emblems or grading-company logos.

## Files

| File | Dimensions | Purpose |
| --- | --- | --- |
| assets/slab-plates-icon-gold.png | 1024 × 1024 | Original gold transparent adaptive-icon master |
| assets/slab-plates-icon-dark.png | 1024 × 1024 | Flattened dark-preview master |
| assets/slab-plates-icon-monochrome.png | 1024 × 1024 | White transparent themed-icon master |
| assets/slab-plates-wordmark.png | 2000 × 500 | Horizontal logo; transparent |
| assets/slab-plates-header.png | 256 × 256 | Compact transparent brand mark |
| assets/slab-plates-mark.svg | Scalable | Editable geometric gold master |
| assets/slab-plates-mark-monochrome.svg | Scalable | Editable white master |
| brand-tokens.json | JSON | Exact colour and typography reference |
| android/res/ | Android resources | Native launcher icons and UI artwork |
| android/manifest-changes.txt | Text | Manifest attributes to merge |
| CLAUDE.md | Markdown | Implementation instructions for coding assistant |

## Android integration

First identify the existing app module, source directories, build system and framework. For native Android, merge the contents of android/res/ into the app module's existing src/main/res directory (not the entire app directory). If the project is React Native, Expo, Capacitor or another generated-native workflow, follow its existing asset/configuration workflow and ensure that regenerated native files preserve these assets; do not assume a framework.

- Legacy PNG launcher and round variants are supplied for mdpi through xxxhdpi.
- API 26+ adaptive icon resources use a charcoal background and gold vector foreground.
- API 33+ resources separately add a white vector monochrome layer for themed launchers. Use compileSdk 33 or newer for this variant; if the existing project uses an older compile SDK, report that constraint instead of blindly changing the SDK.
- Merge the two launcher attributes in android/manifest-changes.txt into the existing application element, preserving everything else.
- Android adaptive layers are 108dp square. The original artwork meets the requested 66%-diameter circle; the supplied native vectors apply a further 0.94 scale to fit the platform's 66dp protected area (corner radial extent about 32.3dp). Do not add another inset.
- The supplied legacy icons are intentionally cropped to the approximate visible adaptive viewport, so the mark is not unnecessarily tiny on older launchers.

Official Android reference: https://developer.android.com/develop/ui/compose/system/icon_design_adaptive

## In-app use

- Use slab-plates-header.png (or native R.drawable.slab_plates_header) for small 24–32dp headers. Give it a square box and fit the entire image.
- Use slab-plates-wordmark.png (or native R.drawable.slab_plates_wordmark) for the About page or an appropriate larger brand area. Preserve its 4:1 ratio and transparency.
- Avoid using the padded launcher asset as the small UI mark. Do not tint gold assets unintentionally or stretch/crop the wordmark.
- Preserve existing Cinzel captions and IBM Plex Sans UI. The wordmark uses engraved-style P052 Roman lettering already rendered into the PNG; no new font dependency is needed.
- Theme palette: #0E1012 background, #16191C surfaces, #E8E6E1 text, #D2B163 dark-theme accent, #8A691C light-background accent, #FFFFFF monochrome launcher.
- Keep branding out of generated auction plates unless the app already includes an explicit user-controlled branding option. Do not modify coin photography or export algorithms.

## Validation checklist

Build with the app's existing build command. Check launcher on API 26+, round and non-round masks, themed icons on API 33+ where supported, and legacy icons if the app supports API <26. Check the header at actual 24dp and wordmark with no distortion. Confirm app name, application ID, permissions, navigation, capture/crop/straighten/export workflows, and existing user data are unchanged. Run existing tests. Report the changed files and any unverified device tests.

These assets have been checked for PNG dimensions, transparency, exact master colors, safe area, and XML well-formedness. Native compilation and on-device checks must be performed in the target app because its source/build environment was not supplied.
