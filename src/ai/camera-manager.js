/* ============================================================
   CAMERA MANAGER
   Gestiona múltiples cámaras: externa (tablero) + frontal (laptop)
   ============================================================ */

const MHWCameraManager = (() => {

  // ── Estado ────────────────────────────────────────────────
  let _devices     = [];   // Lista de dispositivos de vídeo disponibles
  let _streams     = {};   // { deviceId: MediaStream }
  let _active      = {
    board:   null,   // cámara principal → tablero
    overlay: null,   // cámara secundaria → jugadores (opcional)
  };
  let _boardVideo  = null; // <video> element para tablero
  let _overlayVideo= null; // <video> element para overlay

  // ── Detectar cámaras disponibles ─────────────────────────
  async function enumerate() {
    try {
      // Necesitamos pedir permiso antes de poder enumerar con labels
      const tempStream = await navigator.mediaDevices.getUserMedia({ video: true });
      tempStream.getTracks().forEach(t => t.stop());
    } catch (e) {
      console.warn('[Camera] Permiso denegado:', e);
    }

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      _devices = devices
        .filter(d => d.kind === 'videoinput')
        .map((d, i) => ({
          deviceId: d.deviceId,
          label:    d.label || `Cámara ${i + 1}`,
          // Heurística: si el label contiene palabras clave, clasificar
          type: _classifyCamera(d.label, i),
        }));

      console.log('[Camera] Dispositivos encontrados:', _devices.map(d => `${d.label} (${d.type})`));
      return _devices;
    } catch (e) {
      console.error('[Camera] Error al enumerar:', e);
      return [];
    }
  }

  function _classifyCamera(label, idx) {
    const l = label.toLowerCase();
    if (l.includes('usb') || l.includes('external') || l.includes('logitech') ||
        l.includes('c920') || l.includes('c922') || l.includes('webcam') ||
        l.includes('hd cam') || l.includes('full hd')) return 'external';
    if (l.includes('integrated') || l.includes('built-in') || l.includes('front') ||
        l.includes('internal') || l.includes('laptop') || l.includes('ir ') ||
        l.includes('face') || l.includes('integrada') || l.includes('frontal')) return 'builtin';
    // Si no hay label (primer acceso) → la primera es builtin, las demás external
    return idx === 0 ? 'builtin' : 'external';
  }

  // ── Abrir una cámara ──────────────────────────────────────
  async function open(deviceId, role = 'board', videoEl = null) {
    // Cerrar la que había en ese rol si existía
    if (_active[role]) await close(role);

    const constraints = {
      video: {
        deviceId: { exact: deviceId },
        width:    { ideal: role === 'board' ? 1280 : 640 },
        height:   { ideal: role === 'board' ? 720  : 480 },
        frameRate:{ ideal: 30 },
      },
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      _streams[deviceId] = stream;
      _active[role] = deviceId;

      if (videoEl) {
        videoEl.srcObject = stream;
        videoEl.play().catch(() => {});
        if (role === 'board')   _boardVideo   = videoEl;
        if (role === 'overlay') _overlayVideo = videoEl;
      }

      MHW.emit('camera:open', { role, deviceId });
      console.log(`[Camera] ${role} → ${_getLabelById(deviceId)}`);
      return stream;
    } catch (err) {
      console.error(`[Camera] Error abriendo ${role}:`, err);
      throw err;
    }
  }

  async function close(role) {
    const deviceId = _active[role];
    if (!deviceId) return;
    const stream = _streams[deviceId];
    if (stream) stream.getTracks().forEach(t => t.stop());
    delete _streams[deviceId];
    _active[role] = null;
    if (role === 'board')   { if (_boardVideo)   { _boardVideo.srcObject   = null; } }
    if (role === 'overlay') { if (_overlayVideo) { _overlayVideo.srcObject = null; } }
    MHW.emit('camera:close', { role, deviceId });
  }

  async function closeAll() {
    await close('board');
    await close('overlay');
  }

  // ── Capturar frame como ImageData ─────────────────────────
  function captureFrame(role = 'board') {
    const video = role === 'board' ? _boardVideo : _overlayVideo;
    if (!video || !video.videoWidth) return null;

    const canvas = document.createElement('canvas');
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    return { canvas, ctx, imageData: ctx.getImageData(0, 0, canvas.width, canvas.height) };
  }

  // ── Capturar como base64 (para Claude Vision API si se usa) ─
  function captureBase64(role = 'board', quality = 0.85) {
    const video = role === 'board' ? _boardVideo : _overlayVideo;
    if (!video || !video.videoWidth) return null;
    const canvas = document.createElement('canvas');
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    return canvas.toDataURL('image/jpeg', quality).split(',')[1];
  }

  // ── Getters ───────────────────────────────────────────────
  function getDevices()       { return [..._devices]; }
  function getActive()        { return { ..._active }; }
  function getBoardVideo()    { return _boardVideo; }
  function getOverlayVideo()  { return _overlayVideo; }
  function isOpen(role)       { return !!_active[role]; }

  function _getLabelById(id) {
    return _devices.find(d => d.deviceId === id)?.label || id;
  }

  function getExternalCameras() {
    return _devices.filter(d => d.type === 'external');
  }
  function getBuiltinCameras() {
    return _devices.filter(d => d.type === 'builtin');
  }

  // ── Auto-asignar: externa al tablero, frontal al overlay ──
  async function autoAssign(boardVideoEl, overlayVideoEl = null) {
    const externals = getExternalCameras();
    const builtins  = getBuiltinCameras();
    const all = _devices;

    const boardCam   = externals[0] || all[0];
    const overlayCam = builtins[0]  || externals[1] || null;

    if (boardCam && boardVideoEl) {
      await open(boardCam.deviceId, 'board', boardVideoEl);
    }
    if (overlayCam && overlayVideoEl && overlayCam.deviceId !== boardCam?.deviceId) {
      await open(overlayCam.deviceId, 'overlay', overlayVideoEl);
    }

    return { board: boardCam, overlay: overlayCam };
  }

  return {
    enumerate, open, close, closeAll,
    captureFrame, captureBase64,
    getDevices, getActive, isOpen,
    getExternalCameras, getBuiltinCameras,
    getBoardVideo, getOverlayVideo,
    autoAssign,
  };
})();
