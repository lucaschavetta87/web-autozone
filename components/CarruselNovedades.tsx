"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { FaChevronLeft, FaChevronRight, FaStar } from 'react-icons/fa';

interface Variedad {
  id: string;
  nombre: string;
}

interface ProductoCarrusel {
  id: number;
  nombre: string;
  precio: number;
  img: string;
  categoria: string;
  variedades?: Variedad[];
  sin_stock?: boolean;
  precioOferta?: number | null;
}

interface ItemCarrusel {
  producto: ProductoCarrusel;
  precioOferta?: number | null;
}

interface CarruselNovedadesProps {
  items: ItemCarrusel[];
  onAgregar: (producto: any, cantidad: number) => void;
  onVerProducto: (producto: any) => void;
  colorPrincipal: string;
  titulo?: string;
  subtitulo?: string;
  descripcion?: string;
  badgeTexto?: string;
}

const AUTOPLAY_MS = 4000;

export default function CarruselNovedades({
  items,
  onAgregar,
  onVerProducto,
  colorPrincipal,
  titulo = 'Últimos ingresos',
  subtitulo = 'Recién llegados',
  descripcion = 'Lo último que entró a nuestro catálogo.',
  badgeTexto = 'NUEVO'
}: CarruselNovedadesProps) {
  const [indiceActual, setIndiceActual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [visibles, setVisibles] = useState(4);
  const trackRef = useRef<HTMLDivElement>(null);

  // Cuantas tarjetas entran en pantalla segun el ancho
  useEffect(() => {
    const calcular = () => {
      const ancho = window.innerWidth;
      setVisibles(ancho <= 640 ? 1 : ancho <= 1024 ? 2 : ancho <= 1400 ? 3 : 4);
    };
    calcular();
    window.addEventListener('resize', calcular);
    return () => window.removeEventListener('resize', calcular);
  }, []);

  const maxIndice = Math.max(0, items.length - visibles);

  const irA = useCallback((nuevo: number) => {
    setIndiceActual(Math.min(Math.max(0, nuevo), Math.max(0, items.length - visibles)));
  }, [items.length, visibles]);

  // Autoplay: se frena en hover y cuando la pestana no esta a la vista
  useEffect(() => {
    if (pausado || items.length <= visibles) return;

    const avanzar = () => {
      if (document.hidden) return;
      setIndiceActual((prev) => (prev >= maxIndice ? 0 : prev + 1));
    };

    const timer = setInterval(avanzar, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [pausado, items.length, visibles, maxIndice]);

  // Mantener el indice valido si cambia la cantidad de items
  useEffect(() => {
    if (indiceActual > maxIndice) setIndiceActual(maxIndice);
  }, [maxIndice, indiceActual]);

  if (items.length === 0) return null;

  // Con flex el track es mas ancho que el contenedor, asi que el desplazamiento
  // se mide en px a partir del ancho real de una tarjeta + el gap.
  const [anchoTarjeta, setAnchoTarjeta] = useState(0);

  useEffect(() => {
    const medir = () => {
      const primera = trackRef.current?.firstElementChild as HTMLElement | null;
      if (primera) setAnchoTarjeta(primera.getBoundingClientRect().width + 18);
    };
    medir();
    window.addEventListener('resize', medir);
    // Recalcular cuando cambia la cantidad de visibles o llegan mas items
    const t = setTimeout(medir, 300);
    return () => { window.removeEventListener('resize', medir); clearTimeout(t); };
  }, [visibles, items.length]);

  const desplazamiento = anchoTarjeta * indiceActual;

  return (
    <>
      <style>{`
        .carrusel-flecha {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          z-index: 10;
          width: 44px;
          height: 44px;
          border-radius: 50%;
          border: none;
          background: rgba(255, 255, 255, 0.95);
          color: #111827;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.15);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s ease;
        }
        .carrusel-flecha:hover {
          background: #ffffff;
          transform: translateY(-50%) scale(1.1);
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
        }
        .carrusel-flecha:disabled {
          opacity: 0.35;
          cursor: default;
          transform: translateY(-50%);
        }
        .carrusel-prev { left: -10px; }
        .carrusel-next { right: -10px; }
        @media (max-width: 700px) {
          .carrusel-flecha { display: none; }
        }
      `}</style>

      <section style={{ padding: '0 clamp(16px, 1.6vw, 24px) 85px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '20px', flexWrap: 'wrap', marginBottom: '28px' }}>
          <div>
            <span style={{ color: '#b45309', fontSize: '0.75rem', fontWeight: '900', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              {subtitulo}
            </span>
            <h2 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.4rem)', color: '#111827', fontWeight: '900', margin: '8px 0 6px' }}>
              {titulo}
            </h2>
            <p style={{ color: '#6b7280', fontSize: '0.95rem', margin: 0 }}>
              {descripcion}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onVerProducto(null)}
            style={{ backgroundColor: '#000000', color: '#ffffff', border: 'none', borderRadius: '999px', padding: '13px 20px', fontSize: '0.85rem', fontWeight: '800', cursor: 'pointer' }}
          >
            Ver todo el catálogo →
          </button>
        </div>

        <div
          style={{ position: 'relative', overflow: 'hidden' }}
          onMouseEnter={() => setPausado(true)}
          onMouseLeave={() => setPausado(false)}
        >
          <button
            type="button"
            className="carrusel-flecha carrusel-prev"
            onClick={() => irA(indiceActual - 1)}
            disabled={indiceActual === 0}
            aria-label="Anterior"
          >
            <FaChevronLeft size={20} />
          </button>
          <button
            type="button"
            className="carrusel-flecha carrusel-next"
            onClick={() => irA(indiceActual + 1)}
            disabled={indiceActual >= maxIndice}
            aria-label="Siguiente"
          >
            <FaChevronRight size={20} />
          </button>

          <div
            ref={trackRef}
            style={{
              display: 'flex',
              gap: '18px',
              transform: `translateX(-${desplazamiento}px)`,
              transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)'
            }}
          >
            {items.map((item) => {
              const p = item.producto;
              const agotado = !!p.sin_stock;
              const tieneOferta = item.precioOferta != null && item.precioOferta > 0;
              const precioAMostrar = tieneOferta ? (item.precioOferta as number) : p.precio;

              return (
                <div
                  key={`${p.id}-${item.precioOferta ?? 'base'}`}
                  style={{
                    background: '#ffffff', borderRadius: '18px', overflow: 'hidden',
                    border: '1px solid #f3f4f6', boxShadow: '0 8px 22px -8px rgba(0,0,0,0.12)',
                    display: 'flex', flexDirection: 'column',
                    flex: `0 0 calc((100% - ${(visibles - 1) * 18}px) / ${visibles})`,
                    transition: 'transform 0.3s ease, box-shadow 0.3s ease'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 16px 32px -10px rgba(0,0,0,0.2)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 8px 22px -8px rgba(0,0,0,0.12)'; }}
                >
                  <div
                    onClick={() => !agotado && onVerProducto(p)}
                    style={{ position: 'relative', height: '190px', backgroundColor: '#f9fafb', cursor: agotado ? 'default' : 'pointer' }}
                  >
                    {p.img ? (
                      <img src={p.img} alt={p.nombre} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.2rem' }}>📦</div>
                    )}

                    {(tieneOferta || badgeTexto) && (
                      <span style={{
                        position: 'absolute', top: '10px', left: '10px',
                        backgroundColor: tieneOferta ? '#ef4444' : colorPrincipal, color: '#fff', fontSize: '0.68rem',
                        fontWeight: '900', padding: '4px 10px', borderRadius: '999px',
                        letterSpacing: '0.06em', textTransform: 'uppercase'
                      }}>
                        {tieneOferta ? 'Oferta' : badgeTexto}
                      </span>
                    )}

                    {!tieneOferta && p.variedades && p.variedades.length > 0 && (
                      <span style={{
                        position: 'absolute', top: '10px', left: '10px',
                        backgroundColor: colorPrincipal, color: '#fff', fontSize: '0.68rem',
                        fontWeight: '900', padding: '4px 10px', borderRadius: '999px',
                        display: 'inline-flex', alignItems: 'center', gap: '5px'
                      }}>
                        <FaStar size={10} /> {p.variedades.length} variedades
                      </span>
                    )}

                    {agotado && (
                      <div style={{
                        position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}>
                        <span style={{
                          backgroundColor: '#ef4444', color: '#fff', fontSize: '0.75rem',
                          fontWeight: '900', padding: '7px 18px', borderRadius: '999px',
                          letterSpacing: '0.08em', textTransform: 'uppercase'
                        }}>
                          Agotado
                        </span>
                      </div>
                    )}
                  </div>

                  <div style={{ padding: '15px', display: 'flex', flexDirection: 'column', gap: '10px', flexGrow: 1 }}>
                    <h3 style={{
                      margin: 0, fontSize: '0.95rem', fontWeight: '800', color: '#1f2937',
                      lineHeight: 1.35, minHeight: '2.6em',
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden'
                    }}>
                      {p.nombre}
                    </h3>

                    <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '10px' }}>
                      <div>
                        {tieneOferta && (
                          <div style={{
                            fontSize: '0.78rem', color: '#9ca3af',
                            textDecoration: 'line-through', fontWeight: '600'
                          }}>
                            ${p.precio.toLocaleString('es-AR')}
                          </div>
                        )}
                        <div style={{
                          fontSize: '1.25rem', fontWeight: '900',
                          color: tieneOferta ? '#ef4444' : colorPrincipal
                        }}>
                          ${precioAMostrar.toLocaleString('es-AR')}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => !agotado && onAgregar(p, 1)}
                        disabled={agotado}
                        aria-label={`Agregar ${p.nombre} al carrito`}
                        style={{
                          width: '40px', height: '40px', borderRadius: '50%',
                          border: 'none', backgroundColor: agotado ? '#e5e7eb' : colorPrincipal,
                          color: agotado ? '#9ca3af' : '#ffffff', fontSize: '1.2rem',
                          cursor: agotado ? 'not-allowed' : 'pointer', flexShrink: 0,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          transition: 'transform 0.2s ease'
                        }}
                        onMouseEnter={(e) => { if (!agotado) e.currentTarget.style.transform = 'scale(1.1)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {maxIndice > 0 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '7px', marginTop: '26px' }}>
            {Array.from({ length: maxIndice + 1 }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => irA(i)}
                aria-label={`Ir al slide ${i + 1}`}
                style={{
                  width: i === indiceActual ? '26px' : '8px',
                  height: '8px', borderRadius: '999px', border: 'none',
                  backgroundColor: i === indiceActual ? '#fbbf24' : '#d1d5db',
                  cursor: 'pointer', transition: 'all 0.3s ease'
                }}
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}