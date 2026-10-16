"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { FaArrowRight, FaChevronLeft, FaChevronRight } from 'react-icons/fa';

interface ProductoMini {
  id: number;
  nombre: string;
  img: string;
}

interface CategoriaDestacada {
  id: string;
  label: string;
  imagen: string;
  count: number;
  productos: ProductoMini[];
}

interface CarruselCategoriasProps {
  categorias: CategoriaDestacada[];
  onClickCategoria: (id: string) => void;
  colorPrincipal: string;
}

const AUTOPLAY_MS = 5500;
// Mosaico de fotos por slide. Se muestran todas a la vez y van rotando.
const FOTOS_ESCRITORIO = 6;
const MAX_FOTOS_POR_SLIDE = 10;

export default function CarruselCategorias({ categorias, onClickCategoria, colorPrincipal }: CarruselCategoriasProps) {
  const [indice, setIndice] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [fotoActual, setFotoActual] = useState(0);
  const [esMobile, setEsMobile] = useState(false);

  const conProductos = useMemo(
    () => categorias.filter(c => c.productos.length > 0),
    [categorias]
  );

  useEffect(() => {
    const calcular = () => setEsMobile(window.innerWidth <= 700);
    calcular();
    window.addEventListener('resize', calcular);
    return () => window.removeEventListener('resize', calcular);
  }, []);

  // Se cargan 6 fotos siempre; el CSS oculta las que no entran en mobile.
  const cantidadFotos = FOTOS_ESCRITORIO;

  // Cambia de categoría cada AUTOPLAY_MS
  useEffect(() => {
    if (pausado || conProductos.length <= 1) return;
    const avanzar = () => {
      if (document.hidden) return;
      setIndice(prev => (prev + 1) % conProductos.length);
    };
    const timer = setInterval(avanzar, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [pausado, conProductos.length]);

  // Cuando cambia de categoría, arrancar el ciclo de fotos desde cero
  useEffect(() => {
    setFotoActual(0);
  }, [indice]);

  // Las fotos van pasando dentro de la categoría actual
  useEffect(() => {
    const cat = conProductos[indice];
    if (!cat || cat.productos.length <= cantidadFotos || pausado) return;
    const timer = setInterval(() => {
      setFotoActual(prev => (prev + 1) % cat.productos.length);
    }, 2600);
    return () => clearInterval(timer);
  }, [indice, conProductos, cantidadFotos, pausado]);

  const irA = useCallback((n: number) => {
    if (conProductos.length === 0) return;
    setIndice((prev: number) => (n + conProductos.length) % conProductos.length);
  }, [conProductos.length]);

  if (conProductos.length === 0) return null;

  const cat = conProductos[indice];
  const totalFotos = cat.productos.length;
  // Ventana circular de N fotos a partir de fotoActual
  const fotosVisibles = Array.from({ length: Math.min(cantidadFotos, totalFotos) }).map((_, i) => {
    return cat.productos[(fotoActual + i) % totalFotos];
  });

  return (
    <>
      <style>{`
        .catc-slide {
          display: block;
          width: 100%;
          position: relative;
          border-radius: 26px;
          overflow: hidden;
          cursor: pointer;
          border: none;
          padding: 0;
          text-align: left;
          background: #0f172a;
          box-shadow: 0 18px 45px -18px rgba(0, 0, 0, 0.55);
          transition: transform 0.35s ease, box-shadow 0.35s ease;
        }
        .catc-slide:hover, .catc-slide:focus-visible {
          transform: translateY(-5px);
          box-shadow: 0 28px 60px -20px rgba(217, 119, 6, 0.45);
          outline: none;
        }
        .catc-mosaico {
          position: absolute;
          inset: 0;
          display: grid;
          grid-template-columns: 2fr 1fr 1fr;
          grid-template-rows: repeat(3, 1fr);
          grid-auto-flow: dense;
          gap: 4px;
        }
        .catc-mosaico > div { position: relative; overflow: hidden; background: #0b1220; }
        .catc-mosaico > div:nth-child(1) { grid-row: span 3; }
        /* La ultima celda ocupa las dos columnas libres para que no quede hueco */
        .catc-mosaico > div:nth-child(6) { grid-column: span 2; }
        .catc-foto {
          width: 100%;
          height: 100%;
          object-fit: cover;
          animation: catcAparece 0.8s ease both;
        }
        @keyframes catcAparece {
          from { opacity: 0.2; transform: scale(1.06); }
          to   { opacity: 1;   transform: scale(1); }
        }
        @media (max-width: 700px) {
          .catc-mosaico {
            grid-template-columns: 1fr 1fr;
            grid-template-rows: repeat(3, 1fr);
          }
          .catc-mosaico > div:nth-child(n+5) { display: none; }
          .catc-mosaico > div:nth-child(1) { grid-row: span 3; }
        }
        .catc-punto {
          width: 9px; height: 9px; border-radius: 999px; border: none;
          background: rgba(255,255,255,0.4); cursor: pointer;
          transition: all 0.3s ease;
        }
        .catc-punto.activo { width: 30px; background: #fbbf24; }
        /* Flechas minimalistas para pasar de categoría a mano */
        .catc-flecha {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          z-index: 4;
          width: 46px;
          height: 46px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.28);
          background: rgba(0, 0, 0, 0.32);
          backdrop-filter: blur(8px);
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          opacity: 0.55;
          transition: opacity 0.25s ease, background 0.25s ease, transform 0.25s ease;
        }
        .catc-flecha:hover,
        .catc-flecha:focus-visible {
          opacity: 1;
          background: rgba(0, 0, 0, 0.62);
          outline: none;
        }
        .catc-flecha:active { transform: translateY(-50%) scale(0.94); }
        /* En pantallas anchas las flechas quedan AFUERA del cuadro, para que no
           tapen la foto ni el titulo. En angostas no hay margen: van adentro. */
        .catc-flecha--prev { left: 12px; }
        .catc-flecha--next { right: 12px; }
        @media (min-width: 1200px) {
          .catc-flecha--prev { left: -56px; }
          .catc-flecha--next { right: -56px; }
          .catc-flecha { width: 50px; height: 50px; opacity: 0.7; }
          .catc-flecha:hover, .catc-flecha:focus-visible { opacity: 1; }
          /* Achica el carrusel para que las flechas (que quedan AFUERA, a -56px)
             entren en pantalla y se alineen con el borde del contenido. */
          .catc-viewport { margin: 0 56px; }
        }
        @media (max-width: 700px) {
          .catc-flecha { width: 40px; height: 40px; }
          .catc-flecha--prev { left: 10px; }
          .catc-flecha--next { right: 10px; }
        }
      `}</style>

      <section style={{ padding: '0 clamp(16px, 1.6vw, 24px) 85px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '20px', flexWrap: 'wrap', marginBottom: '26px' }}>
          <div>
            <span style={{ color: '#b45309', fontSize: '0.75rem', fontWeight: '900', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              Explorá el catálogo
            </span>
            <h2 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.4rem)', color: '#111827', fontWeight: '900', margin: '8px 0 6px' }}>
              ¿Qué estás buscando hoy?
            </h2>
            <p style={{ color: '#6b7280', fontSize: '0.95rem', margin: 0 }}>
              Mira todas nuestras categorias y descubri todo lo que tenemos disponible.
            </p>
          </div>
        </div>

        <div
          className="catc-viewport"
          style={{ position: 'relative' }}
          onMouseEnter={() => setPausado(true)}
          onMouseLeave={() => setPausado(false)}
        >
          <button
            type="button"
            className="catc-slide"
            onClick={() => onClickCategoria(cat.id)}
            aria-label={`Ver todos los productos de ${cat.label}, ${cat.count} productos`}
            style={{ height: esMobile ? '420px' : '480px' }}
          >
            {/* Fotos del fondo: van rotando sola */}
            {/* Mosaico de fotos de productos reales de la categoría */}
            <div className="catc-mosaico">
              {fotosVisibles.map((f, i) => (
                <div key={`${cat.id}-${f.id}-${i}`}>
                  <img
                    className="catc-foto"
                    src={f.img}
                    alt={i === 0 ? `Productos de ${cat.label}` : ''}
                    loading="lazy"
                    style={{ animationDelay: `${i * 70}ms` }}
                  />
                </div>
              ))}
            </div>

            {/* Velo oscuro: fuerte a la izquierda para el texto, suave a la derecha
                para que se sigan viendo las fotos */}
            <div style={{
              position: 'absolute', inset: 0, zIndex: 2,
              background: 'linear-gradient(100deg, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.88) 30%, rgba(0,0,0,0.55) 58%, rgba(0,0,0,0.25) 100%)'
            }} />

            {/* Contenido */}
            <div style={{
              position: 'absolute', inset: 0, zIndex: 3,
              display: 'flex', flexDirection: 'column', justifyContent: 'center',
              alignItems: esMobile ? 'center' : 'flex-start',
              textAlign: esMobile ? 'center' : 'left',
              padding: esMobile ? '28px 22px' : '48px 56px',
              color: '#fff'
            }}>
              <span style={{
                color: '#fbbf24', fontSize: '0.76rem', fontWeight: '900',
                letterSpacing: '0.18em', textTransform: 'uppercase'
              }}>
                {cat.count} {cat.count === 1 ? 'producto' : 'productos'}
              </span>

              <h3 style={{
                margin: '12px 0 14px',
                fontSize: esMobile ? 'clamp(2rem, 10vw, 2.8rem)' : 'clamp(2.4rem, 6vw, 4.4rem)',
                fontWeight: '900', lineHeight: 1, maxWidth: esMobile ? '100%' : '620px',
                textShadow: '0 6px 30px rgba(0,0,0,0.7)'
              }}>
                {cat.label}
              </h3>

              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: '12px',
                background: '#000000', color: '#fff',
                padding: '15px 32px', borderRadius: '999px',
                fontSize: '1rem', fontWeight: '900', marginTop: '10px',
                boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
                transition: 'transform 0.25s ease'
              }}>
                Ver productos
                <FaArrowRight size={16} />
              </span>
            </div>
          </button>

          {/* Flechas para pasar manualmente (solo si hay más de una categoría) */}
          {conProductos.length > 1 && (
            <>
              <button
                type="button"
                className="catc-flecha catc-flecha--prev"
                onClick={() => irA(indice - 1)}
                aria-label="Categoría anterior"
              >
                <FaChevronLeft size={20} />
              </button>
              <button
                type="button"
                className="catc-flecha catc-flecha--next"
                onClick={() => irA(indice + 1)}
                aria-label="Categoría siguiente"
              >
                <FaChevronRight size={20} />
              </button>
            </>
          )}

          {/* Indicadores */}
          {conProductos.length > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '9px', marginTop: '24px' }}>
              {conProductos.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  className={`catc-punto ${i === indice ? 'activo' : ''}`}
                  onClick={() => irA(i)}
                  aria-label={`Ver ${c.label}`}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}