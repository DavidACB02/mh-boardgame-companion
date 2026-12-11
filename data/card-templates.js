/* ============================================================
   DATA — CARD TEMPLATES (esquema estructural por TIPO de carta)

   Propósito: en vez de "memorizar" cada una de las ~3.000 cartas
   físicas de forma individual, el sistema reconoce primero a qué
   TIPO de carta pertenece lo que ve la cámara (hay solo un puñado
   de tipos), y luego usa la PLANTILLA de ese tipo para saber dónde
   leer cada dato relevante (número de daño, dirección de movimiento,
   nombre, etc.), sin importar cuál de las cartas de ese mazo sea.

   Las coordenadas son relativas (0.0 a 1.0 de ancho/alto de la
   carta ya recortada y alineada), no píxeles absolutos, para que
   funcionen sin importar la resolución de la cámara.

   FUENTE: anatomía oficial confirmada en el Core Rulebook
   (Behaviour Cards, pág. 14/22-23) + verificación visual cruzada
   contra fotos reales de cartas de Ancient Forest, Hunters Arsenal
   y Teostra.
   ============================================================ */

const MHW_CARD_TEMPLATES = {

  // ──────────────────────────────────────────────────────────
  // BEHAVIOUR CARD (monstruo) — la pieza más crítica: de aquí
  // se deriva la flecha de movimiento sobre la cámara del tablero.
  // ──────────────────────────────────────────────────────────
  behaviourCard: {
    label: 'Carta de Comportamiento (Monstruo)',
    side: 'front', // anverso = movimiento/ataque; el reverso tiene la parte del cuerpo
    // Anclas visuales para que el clasificador reconozca este TIPO
    // antes de intentar leer nada (evita confundirla con attack cards
    // de cazador, que usan paleta de color distinta y otro layout):
    identityHints: {
      // Las behaviour cards comparten una paleta cálida/tierra
      // (verde-oliva, marrón) y SIEMPRE tienen la cruz de movimiento
      // en el centro-superior y la estrella de daño justo debajo.
      hasMovementCross: true,
      hasDamageStar: true,
      shape: 'portrait',
    },
    fields: {
      // 1. Nombre — texto rotado 90°, lateral derecho de la carta física
      //    (aparece horizontal una vez la imagen se rota a orientación de lectura)
      name: {
        type: 'ocr_text',
        region: { x: 0.55, y: 0.05, w: 0.40, h: 0.90 }, // lateral derecho, banda vertical completa
        rotation: 90,
      },
      // 2. Track Symbol — esquina superior-izquierda. Indica si esta
      //    carta se añade/quita del mazo según el Scoutfly level.
      trackSymbol: {
        type: 'icon_classify',
        region: { x: 0.02, y: 0.02, w: 0.14, h: 0.10 },
        classes: ['none', 'track_low', 'track_high'], // ✋ con distinto color de fondo
      },
      // 3. Target Symbol — debajo del Track, mismo margen izquierdo.
      //    El "ojo": closest (👁 cerca) o farthest (👁 lejos).
      targetSymbol: {
        type: 'icon_classify',
        region: { x: 0.02, y: 0.13, w: 0.14, h: 0.10 },
        classes: ['closest', 'farthest'],
      },
      // 4. Movement Symbol — LA PIEZA CLAVE. Cruz gris de 4 brazos
      //    (arriba/abajo/izquierda/derecha) con un número en UNO de
      //    los 4 brazos. Posición del número = dirección relativa al
      //    objetivo (arriba=hacia el objetivo, abajo=alejándose,
      //    izq/der=lateral). El resto de brazos quedan vacíos/grises.
      movementSymbol: {
        type: 'movement_cross',
        region: { x: 0.18, y: 0.08, w: 0.30, h: 0.30 },
        // Sub-regiones de cada brazo de la cruz, para detectar en
        // cuál de los 4 aparece el número impreso:
        arms: {
          towardsTarget: { x: 0.28, y: 0.08, w: 0.10, h: 0.10 },  // brazo superior
          awayTarget:    { x: 0.28, y: 0.28, w: 0.10, h: 0.10 },  // brazo inferior
          left:          { x: 0.18, y: 0.18, w: 0.10, h: 0.10 },  // brazo izquierdo
          right:         { x: 0.38, y: 0.18, w: 0.10, h: 0.10 },  // brazo derecho
        },
        valueType: 'number', // 0-9, leído por OCR/clasificador de dígitos
      },
      // 5. Attack Symbol — estrella naranja, número de daño grande
      //    en el centro, con iconos de elemento/ailment a los lados
      //    (ej. gotitas rojas = fuego) y un icono de "tipo de ataque"
      //    pegado a la izquierda de la estrella (aspa roja = AoE, etc.)
      attackSymbol: {
        type: 'damage_star',
        region: { x: 0.50, y: 0.08, w: 0.30, h: 0.30 },
        damageNumberRegion: { x: 0.58, y: 0.16, w: 0.14, h: 0.14 }, // número dentro de la estrella
        elementIconRegion:  { x: 0.50, y: 0.10, w: 0.10, h: 0.20 }, // iconos pegados a la izq de la estrella
        attackTypeIconRegion: { x: 0.48, y: 0.30, w: 0.10, h: 0.08 }, // aspa/tipo, justo debajo-izq
      },
      // 7 y 8. Hunter Turn Symbol (círculo azul) y Hunter Attack
      //    Symbol (cuadrado gris) — controlan cuántos turnos/ataques
      //    adicionales del cazador se resuelven antes del turno del
      //    monstruo. Aparecen apilados verticalmente a la derecha.
      hunterTurnSymbol: {
        type: 'icon_with_number',
        region: { x: 0.82, y: 0.10, w: 0.14, h: 0.12 },
        shape: 'circle_blue',
      },
      hunterAttackSymbol: {
        type: 'icon_with_number',
        region: { x: 0.82, y: 0.24, w: 0.14, h: 0.12 },
        shape: 'square_grey',
      },
      // Código de referencia impreso (ej. MHW:TEO 69/85) — fast-path
      // OCR para identidad exacta cuando el encuadre lo permite.
      referenceCode: {
        type: 'ocr_code',
        region: { x: 0.02, y: 0.93, w: 0.45, h: 0.06 },
        pattern: /MHW:?\s*([A-Z]+)\s*(\d+)\/(\d+)/i,
      },
    },
  },

  // ──────────────────────────────────────────────────────────
  // BEHAVIOUR CARD — reverso (Monster Body Part + Target Symbol)
  // Se enseña/lee por separado, ya que es la otra cara física.
  // ──────────────────────────────────────────────────────────
  behaviourCardBack: {
    label: 'Carta de Comportamiento (reverso — parte del cuerpo)',
    side: 'back',
    fields: {
      bodyPartIcon: {
        type: 'icon_classify',
        region: { x: 0.05, y: 0.40, w: 0.18, h: 0.18 },
        // Las clases concretas (cabeza/torso/cola/patas...) se
        // resuelven por monstruo, ya enumeradas en data/monsters.js
      },
      targetSymbol: {
        type: 'icon_classify',
        region: { x: 0.75, y: 0.40, w: 0.18, h: 0.18 },
        classes: ['closest', 'farthest'],
      },
    },
  },

  // ──────────────────────────────────────────────────────────
  // ATTACK CARD (cazador) — munición de Bowgun, ataques normales
  // de arma cuerpo a cuerpo, etc. Layout compartido por TODO el
  // mazo de un arma; solo cambian nombre/número/iconos.
  // ──────────────────────────────────────────────────────────
  attackCard: {
    label: 'Carta de Ataque (Cazador)',
    side: 'front',
    identityHints: {
      // Paleta fría/oscura (gris-azulado, negro), icono de arma
      // siempre en la esquina superior-izquierda dentro de un marco
      // cuadrado — esto la distingue de la behaviourCard (paleta
      // cálida) y de armourCard (sin estrella de daño central).
      hasWeaponIcon: true,
      hasDamageStarCenter: true,
      shape: 'portrait',
    },
    fields: {
      weaponClassIcon: {
        type: 'icon_classify',
        region: { x: 0.03, y: 0.03, w: 0.18, h: 0.12 },
        // Las 14 clases de arma ya están en data/hunter-classes.js
      },
      name: {
        type: 'ocr_text',
        region: { x: 0.22, y: 0.03, w: 0.55, h: 0.14 },
      },
      // Número de munición/nivel, en rombo amarillo, esquina sup-der
      ammoOrLevelNumber: {
        type: 'ocr_number',
        region: { x: 0.78, y: 0.03, w: 0.18, h: 0.12 },
      },
      // El dato más importante: número de daño dentro de la estrella
      // naranja central — misma posición en TODAS las cartas de un
      // mismo mazo de arma.
      damageNumber: {
        type: 'ocr_number',
        region: { x: 0.42, y: 0.38, w: 0.16, h: 0.16 },
      },
      // Movimiento (cruz gris) cuando la carta lo incluye — análogo
      // al de behaviourCard pero más simple (no depende de objetivo,
      // es desplazamiento propio del cazador)
      movementCross: {
        type: 'movement_cross',
        region: { x: 0.15, y: 0.35, w: 0.25, h: 0.25 },
        optional: true, // no todas las attack cards mueven al cazador
      },
      // Icono elemental pegado a la estrella (gota azul = agua, etc.)
      elementIcon: {
        type: 'icon_classify',
        region: { x: 0.58, y: 0.40, w: 0.12, h: 0.12 },
        optional: true,
      },
      // Coste en círculo amarillo, esquina inferior-izquierda
      costNumber: {
        type: 'ocr_number',
        region: { x: 0.04, y: 0.84, w: 0.14, h: 0.12 },
        optional: true,
      },
      // Texto de efecto especial (ej. "Playing this card doesn't
      // count towards the maximum...") — se guarda como texto plano,
      // no se intenta interpretar automáticamente, solo mostrar.
      effectText: {
        type: 'ocr_text',
        region: { x: 0.08, y: 0.62, w: 0.84, h: 0.18 },
        optional: true,
      },
      referenceCode: {
        type: 'ocr_code',
        region: { x: 0.03, y: 0.94, w: 0.45, h: 0.05 },
        pattern: /MHW:?\s*([A-Z]+)\s*(\d+)\/(\d+)/i,
      },
    },
  },

  // ──────────────────────────────────────────────────────────
  // DEVIATION CARD (Bowgun) — sin número de daño propio; modifica
  // el arco de ataque o indica fallo (MISS) / elección libre.
  // ──────────────────────────────────────────────────────────
  deviationCard: {
    label: 'Carta de Desviación (Bowgun)',
    side: 'front',
    identityHints: { hasArcDiagram: true },
    fields: {
      name: {
        type: 'ocr_text',
        region: { x: 0.22, y: 0.03, w: 0.55, h: 0.10 },
      },
      // El icono central puede ser: diagrama de arco (rombo de 4
      // pétalos), una X grande (MISS), o un icono especial ("Your Choice")
      centralIcon: {
        type: 'icon_classify',
        region: { x: 0.30, y: 0.30, w: 0.40, h: 0.40 },
        classes: ['arc_front', 'arc_sides', 'arc_rear', 'miss', 'your_choice'],
      },
      effectText: {
        type: 'ocr_text',
        region: { x: 0.08, y: 0.72, w: 0.84, h: 0.15 },
        optional: true, // solo presente en cartas de "Critical Distance"
      },
      referenceCode: {
        type: 'ocr_code',
        region: { x: 0.03, y: 0.94, w: 0.45, h: 0.05 },
        pattern: /MHW:?\s*([A-Z]+)\s*(\d+)\/(\d+)/i,
      },
    },
  },

  // ──────────────────────────────────────────────────────────
  // ARMOUR CARD — pieza de equipamiento (casco/torso/piernas...)
  // ──────────────────────────────────────────────────────────
  armourCard: {
    label: 'Carta de Armadura',
    side: 'front',
    identityHints: {
      // Fondo azul/dorado distintivo con la prenda en el centro
      hasGarmentImage: true,
      hasDefenceShield: true,
    },
    // NOTA: existen al menos 2 variantes de layout confirmadas:
    //  - "name_top": nombre horizontal arriba del todo (ej. Leather Headgear)
    //  - "name_side": nombre rotado en banda vertical lateral derecha (ej. Chainmail Trousers)
    // Por ahora la plantilla cubre la variante name_top, que es la más
    // común vista en las fotos de muestra; revisar tras más ejemplos.
    fields: {
      name: {
        type: 'ocr_text',
        region: { x: 0.32, y: 0.04, w: 0.46, h: 0.10 }, // nombre horizontal, centro-arriba
      },
      // Hexágono arriba-izquierda: tipo de SET/equipamiento al que pertenece
      equipmentSetIcon: {
        type: 'icon_classify',
        region: { x: 0.04, y: 0.03, w: 0.16, h: 0.12 },
        optional: true,
      },
      // Hexágono arriba-derecha: tipo de PIEZA (head/chest/arms/waist/legs)
      pieceTypeIcon: {
        type: 'icon_classify',
        region: { x: 0.80, y: 0.03, w: 0.16, h: 0.12 },
        classes: ['head', 'chest', 'arms', 'waist', 'legs'],
      },
      // Escudo con el número de defensa — centro-izquierda, a media altura
      // de la carta (no en el 40%, sino más centrado verticalmente)
      defenceNumber: {
        type: 'ocr_number',
        region: { x: 0.06, y: 0.45, w: 0.16, h: 0.12 },
      },
      // Icono pequeño abajo-derecha (clase de arma que puede equipar
      // esta pieza, cuando aplica — no todas las armaduras lo tienen)
      weaponRestrictionIcon: {
        type: 'icon_classify',
        region: { x: 0.78, y: 0.78, w: 0.18, h: 0.14 },
        optional: true,
      },
      // Sub-variante: equipo con habilidad especial añade un bloque de
      // texto de habilidad. Coordenadas aproximadas, pendiente de
      // confirmar con una foto real de esta sub-variante en concreto.
      abilityText: {
        type: 'ocr_text',
        region: { x: 0.05, y: 0.55, w: 0.40, h: 0.35 },
        optional: true,
      },
      abilityIcon: {
        type: 'icon_classify',
        region: { x: 0.78, y: 0.55, w: 0.18, h: 0.12 },
        optional: true,
      },
      referenceCode: {
        type: 'ocr_code',
        region: { x: 0.03, y: 0.94, w: 0.45, h: 0.05 },
        pattern: /MHW:?\s*([A-Z]+)\s*(\d+)\/(\d+)/i,
      },
    },
  },

  // ──────────────────────────────────────────────────────────
  // WEAPON UPGRADE CARD (mejora de arma, ej. Carapace Cannon)
  // ──────────────────────────────────────────────────────────
  weaponUpgradeCard: {
    label: 'Carta de Mejora de Arma',
    side: 'front',
    fields: {
      name: {
        type: 'ocr_text',
        region: { x: 0.55, y: 0.55, w: 0.40, h: 0.20 },
      },
      weaponClassIcon: {
        type: 'icon_classify',
        region: { x: 0.78, y: 0.04, w: 0.18, h: 0.14 },
      },
      tierNumber: {
        type: 'ocr_number',
        region: { x: 0.05, y: 0.40, w: 0.16, h: 0.14 }, // escudo con número de tier
      },
      // Tabla "Remove/Add" con tiradas de dado (1x3, 2x3, 3x4...)
      rollTable: {
        type: 'roll_table',
        region: { x: 0.04, y: 0.55, w: 0.30, h: 0.35 },
      },
      referenceCode: {
        type: 'ocr_code',
        region: { x: 0.03, y: 0.94, w: 0.45, h: 0.05 },
        pattern: /MHW:?\s*([A-Z]+)\s*(\d+)\/(\d+)/i,
      },
    },
  },

  // ──────────────────────────────────────────────────────────
  // WEAPON SPECIAL RULES CARD — solo texto, no requiere lectura
  // automática de datos numéricos (se muestra como referencia).
  // ──────────────────────────────────────────────────────────
  specialRulesCard: {
    label: 'Carta de Reglas Especiales de Arma',
    side: 'front',
    fields: {
      weaponClassIcon: {
        type: 'icon_classify',
        region: { x: 0.04, y: 0.04, w: 0.16, h: 0.12 },
      },
      title: {
        type: 'ocr_text',
        region: { x: 0.22, y: 0.04, w: 0.65, h: 0.10 },
      },
      bodyText: {
        type: 'ocr_text',
        region: { x: 0.05, y: 0.18, w: 0.90, h: 0.70 },
      },
      referenceCode: {
        type: 'ocr_code',
        region: { x: 0.03, y: 0.94, w: 0.45, h: 0.05 },
        pattern: /MHW:?\s*([A-Z]+)\s*(\d+)\/(\d+)/i,
      },
    },
  },
};

/* ============================================================
   MOVEMENT SYMBOL — lógica de interpretación
   (Confirmado oficialmente: Core Rulebook, "Moving Monsters")

   - El número aparece en SOLO UNO de los 4 brazos de la cruz.
   - Brazo SUPERIOR  -> el monstruo se mueve N nodos HACIA su objetivo
   - Brazo INFERIOR  -> el monstruo se mueve N nodos ALEJÁNDOSE de su objetivo
   - Brazo IZQUIERDO -> el monstruo se mueve N nodos hacia el nodo a su izquierda
   - Brazo DERECHO   -> el monstruo se mueve N nodos hacia el nodo a su derecha
   - Antes y después de CADA nodo de movimiento, el monstruo rota
     para encarar a su objetivo (o el nodo adyacente más cercano a él).
   - El objetivo (closest/farthest) se determina por el Target Symbol
     de la propia carta, contando nodos entre monstruo y cazadores.

   Esto es lo que el motor de overlay (Fase 3) deberá combinar con
   el _nodeMap calibrado y las posiciones detectadas de monstruo +
   cazadores para dibujar la flecha de movimiento real.
   ============================================================ */

const MHW_MOVEMENT_SYMBOL_RULES = {
  towardsTarget: 'decrease_distance_to_target',
  awayTarget:    'increase_distance_to_target',
  left:          'move_to_left_node',
  right:         'move_to_right_node',
};
