const AUTH_PATTERN = /sign[\s_-]*(in|up)|log[\s_-]*in|register|create account|iniciar sess[aã]o|entrar|criar conta|cadastr|registr|connexion|inscription|accedi|registrati|anmelden|registrieren|ログイン|登録|вход|регистра/i;
const SIGN_OUT_PATTERN = /sign[\s_-]*out|log[\s_-]*out|sair|terminar sess[aã]o|d[eé]connexion|abmelden|ログアウト|выход/i;

export function isAuthControlText(value: string): boolean {
  return !SIGN_OUT_PATTERN.test(value) && AUTH_PATTERN.test(value);
}

const BRIDGE = `<script data-farland-auth-bridge>(function(){document.addEventListener('click',function(event){var target=event.target;var control=target&&target.closest?target.closest('a,button,[role="button"],[data-farland-auth]'):null;if(!control)return;var text=(control.textContent||'')+' '+(control.getAttribute('aria-label')||'');var auth=control.hasAttribute('data-farland-auth')||(!/sign[\\s_-]*out|log[\\s_-]*out|sair|terminar sess[aã]o|d[eé]connexion|abmelden|ログアウト|выход/i.test(text)&&/sign[\\s_-]*(in|up)|log[\\s_-]*in|register|create account|iniciar sess[aã]o|entrar|criar conta|cadastr|registr|connexion|inscription|accedi|registrati|anmelden|registrieren|ログイン|登録|вход|регистра/i.test(text));if(auth){event.preventDefault();event.stopImmediatePropagation();parent.postMessage({type:'farland:auth-request'},'*');}},true);})();<\/script>`;

export function injectGameAuthBridge(html: string): string {
  if (html.includes('data-farland-auth-bridge')) return html;
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, `${BRIDGE}</body>`);
  return `${html}${BRIDGE}`;
}
