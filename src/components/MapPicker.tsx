import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Map as GoogleMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { Check, LocateFixed, MapPin, X } from 'lucide-react';

export interface MapPickerResult {
  address: string;
  lat: number;
  lng: number;
}

interface MapPickerProps {
  open: boolean;
  title: string;
  initial?: { lat: number; lng: number };
  autoLocate?: boolean;
  onClose: () => void;
  onConfirm: (result: MapPickerResult) => void;
}

const CENTRO_PADRAO = { lat: -20.3297, lng: -40.2925 }; // Vila Velha / Vitória

/** Endereço só é aceito quando o Google devolve um ponto de rua com número ou um local específico. */
function enderecoPreciso(r: google.maps.GeocoderResult): boolean {
  const tipos = r.types || [];
  if (tipos.includes('street_address') || tipos.includes('premise') || tipos.includes('subpremise')) return true;
  if (tipos.includes('establishment') || tipos.includes('point_of_interest')) return true;
  return (r.address_components || []).some((c) => c.types.includes('street_number'));
}

/**
 * Seletor de local no estilo aplicativo de transporte:
 * o pino fica fixo no centro, a pessoa arrasta o mapa e confirma.
 */
export const MapPicker: React.FC<MapPickerProps> = ({ open, title, initial, autoLocate, onClose, onConfirm }) => {
  const { t } = useTranslation();
  const geocodingLib = useMapsLibrary('geocoding');
  const [center, setCenter] = useState<{ lat: number; lng: number }>(initial || CENTRO_PADRAO);
  const [endereco, setEndereco] = useState<string>('');
  const [preciso, setPreciso] = useState<boolean>(false);
  const [carregando, setCarregando] = useState<boolean>(false);
  const [mapKey, setMapKey] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const pedido = useRef(0);

  useEffect(() => {
    if (!open) return;
    setCenter(initial || CENTRO_PADRAO);
    setEndereco('');
    setPreciso(false);
    setMapKey((k) => k + 1);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const buscarEndereco = useCallback(
    (pos: { lat: number; lng: number }) => {
      if (!geocodingLib) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(async () => {
        const meu = ++pedido.current;
        setCarregando(true);
        try {
          const geocoder = new geocodingLib.Geocoder();
          const { results } = await geocoder.geocode({ location: pos, language: 'pt-BR', region: 'BR' });
          if (meu !== pedido.current) return;
          const melhor = results.find(enderecoPreciso) || results[0];
          setEndereco(melhor ? melhor.formatted_address : '');
          setPreciso(Boolean(melhor && enderecoPreciso(melhor)));
        } catch {
          if (meu !== pedido.current) return;
          setEndereco('');
          setPreciso(false);
        } finally {
          if (meu === pedido.current) setCarregando(false);
        }
      }, 350);
    },
    [geocodingLib]
  );

  useEffect(() => {
    if (open && geocodingLib) buscarEndereco(center);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, geocodingLib]);

  const usarMinhaLocalizacao = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const pos = { lat: p.coords.latitude, lng: p.coords.longitude };
        setCenter(pos);
        setMapKey((k) => k + 1);
        buscarEndereco(pos);
      },
      () => undefined,
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  useEffect(() => {
    if (open && autoLocate) usarMinhaLocalizacao();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, autoLocate]);

  if (!open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[200] flex flex-col bg-[var(--midnight)]"
    >
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-white/10">
        <p className="font-brand font-medium text-lg text-white">{title}</p>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[48px] px-4 inline-flex items-center gap-2 border border-white/30 text-white rounded-[4px]"
        >
          <X className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
          <span>{t('simulator.mapPicker.close')}</span>
        </button>
      </div>

      <div className="relative flex-1">
        <GoogleMap
          key={mapKey}
          mapId="DEMO_MAP_ID"
          defaultCenter={center}
          defaultZoom={17}
          gestureHandling="greedy"
          disableDefaultUI
          clickableIcons={false}
          className="absolute inset-0"
          onIdle={(ev) => {
            const c = ev.map.getCenter();
            if (!c) return;
            const pos = { lat: c.lat(), lng: c.lng() };
            setCenter(pos);
            buscarEndereco(pos);
          }}
        />
        {/* Pino fixo no centro */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="-mt-10 flex flex-col items-center">
            <MapPin
              className="w-12 h-12 text-[var(--champagne)] drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]"
              fill="#0D0D0D"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="w-2 h-2 rounded-full bg-[var(--midnight)] -mt-1 opacity-60" />
          </div>
        </div>
        <button
          type="button"
          onClick={usarMinhaLocalizacao}
          className="absolute right-4 top-4 min-h-[48px] px-4 inline-flex items-center gap-2 bg-[var(--midnight)] text-white border border-[var(--champagne)] rounded-[4px] shadow"
        >
          <LocateFixed className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
          <span>{t('simulator.mapPicker.myLocation')}</span>
        </button>
      </div>

      <div className="bg-white px-4 sm:px-6 py-4 space-y-3 text-[var(--midnight)]">
        <p className="text-sm text-[var(--text-muted-on-light)]">{t('simulator.mapPicker.hint')}</p>
        <p className="text-lg font-medium min-h-[28px]" aria-live="polite">
          {carregando ? t('simulator.mapPicker.loading') : endereco || t('simulator.mapPicker.noAddress')}
        </p>
        {!carregando && endereco && !preciso && (
          <p className="text-base text-red-700">{t('simulator.mapPicker.notPrecise')}</p>
        )}
        <button
          type="button"
          disabled={carregando || !endereco || !preciso}
          onClick={() => onConfirm({ address: endereco, lat: center.lat, lng: center.lng })}
          className="w-full min-h-[56px] inline-flex items-center justify-center gap-2 bg-[var(--champagne)] disabled:opacity-50 text-[var(--midnight)] text-lg font-medium rounded-[4px]"
        >
          <Check className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          <span>{t('simulator.mapPicker.confirm')}</span>
        </button>
      </div>
    </div>,
    document.body
  );
};
