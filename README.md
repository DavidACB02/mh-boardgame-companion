# Monster Hunter World Board Game · App companion

![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E) ![Node.js](https://img.shields.io/badge/Node.js-WebSocket-339933) ![Vibecoding](https://img.shields.io/badge/desarrollo-vibecoding%20con%20IA-orange) ![Estado](https://img.shields.io/badge/estado-en%20desarrollo-yellow)

App para acompañar las partidas del juego de mesa de Monster Hunter World: lleva el estado de la partida, los cazadores, el monstruo y la fase de campamento, para no tener que apuntarlo todo a mano. Está pensada para verse bien en un portátil, un monitor o una tele.

> Proyecto de **vibecoding**: lo estoy desarrollando programando con ayuda de IA. Sigue en desarrollo.

## Lo que incluye

- **Pantallas de partida**: cuartel general, misión, recolección, caza, arena y tiempo de descanso.
- **Motor de juego** con guardado de partidas y reglas del Palico para 1-2 jugadores.
- **Temas visuales** según la zona (Bosque Primigenio, Yermo de Agujas) y música ambiente.
- **Modo multijugador** en red local: un servidor Node.js con WebSocket sincroniza la partida entre dispositivos.
- **Lectura de cartas con la cámara** (experimental): detección y aprendizaje de cartas físicas.

## Cómo ejecutarlo

```bash
npm install
npm start     # servidor en http://localhost:7777
```

*Monster Hunter es una marca de Capcom. Proyecto de fans sin ánimo de lucro.*

## Autor

**David Alberto Cruz Barranco** · Técnico Superior en ASIR y DAM · Córdoba
