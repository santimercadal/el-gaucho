/** Un campo de texto invisible encima del renglón dibujado, para escribir con el teclado. */
type Alerta = { cambia: (texto: string) => void; entra: () => void; sale: () => void };
type Rect = { x: number; y: number; an: number; al: number };

export class CampoTexto {
  private campo = document.createElement('input');
  private lienzo: HTMLCanvasElement;

  constructor(lienzo: HTMLCanvasElement, rotulo: string, largo: number, valor: string, limpiar: (s: string) => string, al: Alerta) {
    this.lienzo = lienzo;
    const campo = this.campo;
    campo.type = 'text';
    campo.className = 'campo-nombre';
    campo.maxLength = largo;
    campo.autocomplete = 'off';
    campo.spellcheck = false;
    campo.setAttribute('autocapitalize', 'words');
    campo.setAttribute('enterkeyhint', 'done');
    campo.setAttribute('aria-label', rotulo);
    campo.value = valor;
    campo.addEventListener('input', (e) => {
      if ((e as InputEvent).isComposing) return;
      // Se limpia mientras se escribe, pero sin comerse el espacio entre dos palabras.
      const espacio = /\s$/.test(campo.value) ? ' ' : '';
      const limpio = limpiar(campo.value);
      const vivo = (limpio ? limpio + espacio : '').slice(0, largo);
      if (campo.value !== vivo) campo.value = vivo;
      al.cambia(vivo);
    });
    campo.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Enter') al.entra();
      else al.sale();
    });
    lienzo.parentElement!.append(campo);
    campo.focus();
  }

  /** css: cuántos píxeles CSS mide un píxel del juego. */
  ubicar(r: Rect, css: number): void {
    const s = this.campo.style;
    s.left = `${this.lienzo.offsetLeft + r.x * css}px`;
    s.top = `${this.lienzo.offsetTop + r.y * css}px`;
    s.width = `${r.an * css}px`;
    s.height = `${r.al * css}px`;
  }

  cerrar(): void {
    this.campo.remove();
  }
}
