// O script que se cola no Scriptable está em widget.scriptable.txt. É um só para todos os widgets: muda com o tamanho e com o "Parameter".
import modelo from './widget.scriptable.txt?raw'
export const novaChave = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export async function hashChave (chave) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(chave))
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('')
}

export const scriptCom = (chave, app) => modelo.replace('__APP__', app).replace('__CHAVE__', chave)
