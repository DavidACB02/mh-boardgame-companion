# MHW Companion — Estructura de carpetas de música

Coloca tus archivos de audio aquí. El programa los leerá automáticamente.
Los archivos deben ser MP3 u OGG.

## Menú principal (siempre Monster Hunter Tri, independiente del switch)

```
music/
  menu-tri.mp3          ← Tema del menú de Monster Hunter Tri
```

## Música "Nuevos" (Wilds y World)

```
music/new/
  explore-forest.mp3    ← Exploración Bosque Ancestral
  explore-waste.mp3     ← Exploración Páramo Agreste
  explore-ice.mp3       ← Exploración Iceborne / Tundra
  basecamp.mp3          ← HQ / Astera basecamp

  combat-great-jagras.mp3
  combat-tobi-kadachi.mp3
  combat-anjanath.mp3
  combat-rathalos.mp3
  combat-barroth.mp3
  combat-jyuratodus.mp3
  combat-pukei-pukei.mp3
  combat-diablos.mp3
  combat-nergigante.mp3
  combat-teostra.mp3
  combat-kushala.mp3
  combat-kulu-ya-ku.mp3
```

## Música "Clásicos" (MH1, MH2, MHF, MH3, MH4, MHGen, etc.)
(Excluye Stories y Rise según lo pedido)

```
music/old/
  explore-forest.mp3
  explore-waste.mp3
  explore-ice.mp3
  basecamp.mp3

  combat-great-jagras.mp3
  combat-tobi-kadachi.mp3
  combat-anjanath.mp3
  combat-rathalos.mp3
  combat-barroth.mp3
  combat-jyuratodus.mp3
  combat-pukei-pukei.mp3
  combat-diablos.mp3
  combat-nergigante.mp3
  combat-teostra.mp3
  combat-kushala.mp3
  combat-kulu-ya-ku.mp3
```

## Notas

- Si un archivo no existe, el programa continuará sin error (silencio para esa pista).
- Para Rathalos y Azure Rathalos se usa el mismo archivo de combate.
- Para Diablos y Black Diablos se usa el mismo archivo de combate.
- El switch de música (Nuevos / Clásicos / Silencio) está en el menú principal.
- La música de menú es siempre `menu-tri.mp3` independientemente del switch.
- Durante la fase de rastreo (Gathering) suena la música de exploración del bioma.
- Durante el combate suena la música específica del monstruo.
- Durante HQ / Basecamp suena `basecamp.mp3`.
