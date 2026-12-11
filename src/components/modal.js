/* ============================================================
   MODAL — Componente reutilizable
   ============================================================ */

const MHWModal = (() => {
  const overlay = document.getElementById('modal-overlay');
  const box     = document.getElementById('modal-box');

  let _onClose = null;

  // Cerrar con Escape o click fuera
  overlay?.addEventListener('click', e => {
    if (e.target === overlay) close();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !overlay.classList.contains('hidden')) close();
  });

  function open({ title, content, buttons = [], onClose = null, width = '480px' }) {
    _onClose = onClose;
    box.style.maxWidth = width;
    box.innerHTML = `
      ${title ? `<div class="modal-header">
        <h2 class="modal-title">${title}</h2>
        <button class="modal-close" aria-label="Cerrar">✕</button>
      </div>` : ''}
      <div class="modal-content">${typeof content === 'string' ? content : ''}</div>
      ${buttons.length ? `<div class="modal-footer">
        ${buttons.map(b => `
          <button class="modal-btn ${b.variant || ''}" data-action="${b.action || ''}">
            ${b.label}
          </button>
        `).join('')}
      </div>` : ''}
    `;

    // Insertar contenido DOM si es un elemento
    if (content instanceof HTMLElement) {
      box.querySelector('.modal-content').appendChild(content);
    }

    // Eventos botones
    box.querySelectorAll('.modal-btn').forEach(btn => {
      const action = btn.dataset.action;
      const btnDef = buttons.find(b => b.action === action);
      if (btnDef?.onClick) btn.addEventListener('click', () => {
        btnDef.onClick();
        if (btnDef.closesModal !== false) close();
      });
    });

    box.querySelector('.modal-close')?.addEventListener('click', close);

    overlay.classList.remove('hidden');
    overlay.classList.add('visible');
    box.style.animation = 'modal-in 200ms ease forwards';
  }

  function close() {
    overlay.classList.remove('visible');
    overlay.classList.add('hidden');
    if (_onClose) _onClose();
    _onClose = null;
  }

  function confirm({ title, message, onConfirm, danger = false }) {
    open({
      title,
      content: `<p style="font-family:var(--font-body);font-size:1rem;color:var(--c-text-muted);line-height:1.6">${message}</p>`,
      buttons: [
        { label: 'Cancelar', action: 'cancel', variant: '', onClick: null },
        { label: 'Confirmar', action: 'confirm', variant: danger ? 'danger' : 'primary', onClick: onConfirm },
      ],
    });
  }

  return { open, close, confirm };
})();

// ── Modal styles ─────────────────────────────────────────────
const _modalStyle = document.createElement('style');
_modalStyle.textContent = `
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(0,0,0,0.75);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  transition: opacity 200ms ease;
}
.modal-overlay.hidden  { opacity: 0; pointer-events: none; }
.modal-overlay.visible { opacity: 1; pointer-events: all; }

.modal-box {
  background: var(--c-bg-surface);
  border: 1px solid var(--c-border-accent);
  border-radius: var(--radius-lg);
  width: 100%;
  overflow: hidden;
  box-shadow: 0 24px 64px rgba(0,0,0,0.6);
}

@keyframes modal-in {
  from { transform: scale(0.94) translateY(8px); opacity: 0; }
  to   { transform: scale(1) translateY(0); opacity: 1; }
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--c-border);
}

.modal-title {
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--c-accent);
}

.modal-close {
  background: none;
  color: var(--c-text-muted);
  font-size: 0.85rem;
  padding: 0.25rem 0.5rem;
  border-radius: var(--radius-sm);
  transition: color var(--t-fast);
}
.modal-close:hover { color: var(--c-text-primary); }

.modal-content {
  padding: 1.25rem;
  max-height: 70vh;
  overflow-y: auto;
}

.modal-footer {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
  padding: 1rem 1.25rem;
  border-top: 1px solid var(--c-border);
}

.modal-btn {
  padding: 0.5rem 1.25rem;
  border-radius: var(--radius-md);
  font-family: var(--font-display);
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  font-weight: 600;
  background: var(--c-bg-card);
  border: 1px solid var(--c-border);
  color: var(--c-text-primary);
  transition: all var(--t-fast);
}
.modal-btn:hover { border-color: var(--c-border-accent); }
.modal-btn.primary {
  background: var(--c-accent-glow);
  border-color: var(--c-accent);
  color: var(--c-accent);
}
.modal-btn.primary:hover { background: var(--c-accent); color: var(--c-bg-deep); }
.modal-btn.danger {
  border-color: var(--c-danger);
  color: var(--c-danger);
}
.modal-btn.danger:hover { background: var(--c-danger); color: #fff; }
`;
document.head.appendChild(_modalStyle);
