import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Play } from 'lucide-react';
import { MEDIA_ASSETS } from '../config/media';

// Vídeo oficial do canal BYD Auto Brasil (youtube.com/@bydautobrasil)
const BYD_VIDEO_ID = 'WoQ7knyGFos';

type Item = { titulo: string; texto: string };

export function CarShowcase() {
  const { t } = useTranslation();
  const [playing, setPlaying] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const items = t('car.items', { returnObjects: true }) as Item[];
  const atual = items[ativo] ?? items[0];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center">
      <figure className="space-y-2">
        {playing ? (
          <div className="mx-auto w-full max-w-[380px] aspect-[9/16] rounded-[14px] overflow-hidden bg-black">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${BYD_VIDEO_ID}?autoplay=1&rel=0&playsinline=1`}
              title={t('car.videoTitle')}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group relative block w-full rounded-[14px] overflow-hidden focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--champagne)]"
            aria-label={t('car.videoCta')}
          >
            <img
              src={MEDIA_ASSETS.carroDestaque.src}
              srcSet={`${MEDIA_ASSETS.carroDestaque.srcSmall} 900w, ${MEDIA_ASSETS.carroDestaque.src} 1800w`}
              sizes="(min-width: 1024px) 50vw, 100vw"
              alt={t(MEDIA_ASSETS.carroDestaque.altKey)}
              loading="lazy"
              decoding="async"
              width={1800}
              height={1017}
              className="w-full aspect-[16/10] object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <span className="absolute inset-0 bg-black/35 flex flex-col items-center justify-center gap-3">
              <span className="w-20 h-20 rounded-full bg-[var(--champagne)] text-[var(--midnight)] flex items-center justify-center shadow-2xl gfs-cta-pulse">
                <Play className="w-9 h-9 ml-1" fill="currentColor" aria-hidden="true" />
              </span>
              <span className="px-4 py-2 rounded-full bg-black/60 text-white text-base sm:text-lg font-semibold">
                {t('car.videoCta')}
              </span>
            </span>
          </button>
        )}
        <figcaption className="text-sm text-[#E6E6E6]/70 text-center">{t('car.videoCaption')}</figcaption>
      </figure>

      <div className="space-y-6">
        <div className="space-y-3">
          <span className="eyebrow text-[var(--champagne)] block">{t('car.eyebrow')}</span>
          <h2 id="carro-titulo" className="font-brand font-semibold text-3xl sm:text-4xl text-white leading-tight">
            {t('car.title')}
          </h2>
          <p className="text-lg text-[#E6E6E6] leading-relaxed">{t('car.text')}</p>
        </div>
        <p className="text-base font-semibold text-white">{t('car.tapHint')}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5" role="group" aria-label={t('car.title')}>
          {items.map((it, i) => (
            <button
              key={it.titulo}
              type="button"
              onClick={() => setAtivo(i)}
              aria-pressed={ativo === i}
              className={`min-h-[56px] px-3 rounded-[10px] border text-base font-semibold transition-colors ${
                ativo === i
                  ? 'bg-[var(--champagne)] text-[var(--midnight)] border-[var(--champagne)]'
                  : 'bg-white/[0.06] text-white border-white/20 hover:border-[var(--champagne)]'
              }`}
            >
              {it.titulo}
            </button>
          ))}
        </div>
        {atual && (
          <div aria-live="polite" className="p-5 rounded-[12px] bg-white/[0.05] border border-[var(--champagne)]/40">
            <p className="text-xl font-semibold text-[var(--champagne)]">{atual.titulo}</p>
            <p className="text-lg text-[#E6E6E6] mt-1.5 leading-relaxed">{atual.texto}</p>
          </div>
        )}
      </div>
    </div>
  );
}
