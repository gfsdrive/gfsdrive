import { forwardRef, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';
import { GOOGLE_CLIENT_ID } from '../config/site';

export interface GoogleUser {
  token: string;
  email: string;
  nome: string;
  foto: string;
  exp: number;
}

declare global {
  interface Window {
    google?: any;
  }
}

const GIS_SRC = 'https://accounts.google.com/gsi/client';
let gisPromise: Promise<void> | null = null;

function carregarGis(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = GIS_SRC;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        gisPromise = null;
        reject(new Error('gis'));
      };
      document.head.appendChild(s);
    });
  }
  return gisPromise;
}

function decodificar(token: string): GoogleUser | null {
  try {
    const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(b64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const p = JSON.parse(json);
    if (!p.email || !p.email_verified) return null;
    return { token, email: p.email, nome: p.name || '', foto: p.picture || '', exp: Number(p.exp) || 0 };
  } catch {
    return null;
  }
}

export function googleUserValido(u: GoogleUser | null): u is GoogleUser {
  return Boolean(u && u.exp * 1000 > Date.now() + 60000);
}

interface Props {
  user: GoogleUser | null;
  onLogin: (u: GoogleUser | null) => void;
  erro?: boolean;
}

export const GoogleLoginCard = forwardRef<HTMLDivElement, Props>(function GoogleLoginCard(
  { user, onLogin, erro },
  ref
) {
  const { t, i18n } = useTranslation();
  const btnRef = useRef<HTMLDivElement>(null);
  const [falhou, setFalhou] = useState(false);
  const logado = googleUserValido(user);

  useEffect(() => {
    if (logado) return;
    let ativo = true;
    carregarGis()
      .then(() => {
        if (!ativo || !btnRef.current) return;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (resp: { credential: string }) => onLogin(decodificar(resp.credential)),
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        const largura = Math.min(400, Math.max(240, btnRef.current.offsetWidth || 300));
        window.google.accounts.id.renderButton(btnRef.current, {
          type: 'standard',
          theme: 'filled_blue',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: largura,
          locale: i18n.language === 'en' ? 'en' : 'pt-BR',
        });
      })
      .catch(() => ativo && setFalhou(true));
    return () => {
      ativo = false;
    };
  }, [logado, onLogin, i18n.language]);

  return (
    <div
      ref={ref}
      tabIndex={-1}
      className={`p-4 sm:p-5 rounded-[10px] border-2 bg-white space-y-3 focus:outline-none ${
        erro && !logado ? 'border-red-600' : logado ? 'border-emerald-600' : 'border-[var(--champagne)]'
      }`}
    >
      {logado ? (
        <div className="flex items-center gap-3">
          {user.foto ? (
            <img src={user.foto} alt="" referrerPolicy="no-referrer" className="w-12 h-12 rounded-full shrink-0" />
          ) : (
            <ShieldCheck className="w-10 h-10 text-emerald-600 shrink-0" aria-hidden="true" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-emerald-700">{t('simulator.google.ok')}</p>
            <p className="text-base text-[var(--midnight)] truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              window.google?.accounts?.id?.disableAutoSelect?.();
              onLogin(null);
            }}
            className="shrink-0 min-h-[44px] px-3 text-sm font-semibold text-[var(--midnight)] underline"
          >
            {t('simulator.google.switch')}
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-7 h-7 text-[var(--champagne-on-light)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-lg font-semibold text-[var(--midnight)]">{t('simulator.google.title')}</p>
              <p className="text-base text-[var(--midnight)]/80">{t('simulator.google.text')}</p>
            </div>
          </div>
          <div ref={btnRef} className="w-full min-h-[44px] flex justify-center" />
          {falhou && <p className="text-base text-red-700">{t('simulator.google.loadError')}</p>}
          {erro && <p role="alert" className="text-base font-medium text-red-700">{t('simulator.google.required')}</p>}
        </>
      )}
    </div>
  );
});
