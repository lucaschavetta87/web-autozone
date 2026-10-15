"use client";
import React, { useEffect, useRef, useState } from 'react';
import { FaShoppingCart } from 'react-icons/fa';
import BuscarCatalogo from './BuscarCatalogo';
import { Dancing_Script } from 'next/font/google';
import { gsap } from 'gsap';
import './PillNav.css';

// Dancing Script: la caligráfica que más se parece al lettering del favicon.
const marcaFuente = Dancing_Script({ subsets: ['latin'], weight: ['400', '700'], display: 'swap' });

interface NavbarProps {
  vista: string;
  setVista: (vista: 'inicio' | 'catalogo' | 'nosotros' | 'contacto') => void;
  cantidadTotal: number;
  setMostrarCarrito: (mostrar: boolean) => void;
  azulModerno: string;
  /** Datos para el buscador del navbar (solo escritorio). */
  productos?: any[];
  onElegirProducto?: (producto: any) => void;
  onVerTodos?: (termino: string) => void;
}

export default function Navbar({
  vista, setVista, cantidadTotal, setMostrarCarrito, azulModerno,
  productos = [], onElegirProducto, onVerTodos
}: NavbarProps) {
  const items = [
    { label: 'Inicio', id: 'inicio' },
    { label: 'Tienda', id: 'catalogo' },
    { label: 'Nosotros', id: 'nosotros' },
    { label: 'Contacto', id: 'contacto' },
  ];

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const circleRefs = useRef<any[]>([]);
  const tlRefs = useRef<any[]>([]);
  const activeTweenRefs = useRef<any[]>([]);
  const mobileMenuRef = useRef(null);
  const navItemsRef = useRef(null);
  const logoRef = useRef(null);

  // Animaciones GSAP optimizadas con debounce en el resize
  useEffect(() => {
    const layout = () => {
      circleRefs.current.forEach((circle, index) => {
        if (!circle?.parentElement) return;

        const pill = circle.parentElement;
        const rect = pill.getBoundingClientRect();
        const { width: w, height: h } = rect;
        const R = ((w * w) / 4 + h * h) / (2 * h);
        const D = Math.ceil(2 * R) + 2;
        const delta = Math.ceil(R - Math.sqrt(Math.max(0, R * R - (w * w) / 4))) + 1;
        const originY = D - delta;

        circle.style.width = `${D}px`;
        circle.style.height = `${D}px`;
        circle.style.bottom = `-${delta}px`;

        gsap.set(circle, {
          xPercent: -50,
          scale: 0,
          transformOrigin: `50% ${originY}px`
        });

        const label = pill.querySelector('.pill-label');
        const white = pill.querySelector('.pill-label-hover');

        if (label) gsap.set(label, { y: 0 });
        if (white) gsap.set(white, { y: h + 12, opacity: 0 });

        tlRefs.current[index]?.kill();
        const tl = gsap.timeline({ paused: true });

        tl.to(circle, { scale: 1.2, xPercent: -50, duration: 0.4, ease: 'power2.out', overwrite: 'auto' }, 0);

        if (label) {
          tl.to(label, { y: -(h + 8), duration: 0.4, ease: 'power2.out', overwrite: 'auto' }, 0);
        }

        if (white) {
          gsap.set(white, { y: Math.ceil(h + 100), opacity: 0 });
          tl.to(white, { y: 0, opacity: 1, duration: 0.4, ease: 'power2.out', overwrite: 'auto' }, 0);
        }

        tlRefs.current[index] = tl;
      });
    };

    layout();

    let resizeTimer: any;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(layout, 150); // Evita sobrecarga de procesamiento al redimensionar
    };
    window.addEventListener('resize', onResize);

    const menu = mobileMenuRef.current;
    if (menu) {
      gsap.set(menu, { visibility: 'hidden', opacity: 0, scaleY: 1 });
    }

    return () => {
      window.removeEventListener('resize', onResize);
      clearTimeout(resizeTimer);
    };
  }, []);

  const handleEnter = (i: number) => {
    const tl = tlRefs.current[i];
    if (!tl) return;
    activeTweenRefs.current[i]?.kill();
    activeTweenRefs.current[i] = tl.tweenTo(tl.duration(), {
      duration: 0.25,
      ease: 'power2.out',
      overwrite: 'auto'
    });
  };

  const handleLeave = (i: number) => {
    const tl = tlRefs.current[i];
    if (!tl) return;
    activeTweenRefs.current[i]?.kill();
    activeTweenRefs.current[i] = tl.tweenTo(0, {
      duration: 0.2,
      ease: 'power2.out',
      overwrite: 'auto'
    });
  };

  // Función para cerrar el menú móvil con animación fluida antes de cambiar de estado
  const closeMobileMenu = (callback?: () => void) => {
    setIsMobileMenuOpen(false);
    const menu = mobileMenuRef.current;
    if (menu) {
      gsap.to(menu, {
        opacity: 0,
        y: 10,
        duration: 0.2,
        ease: 'power2.out',
        onComplete: () => {
          gsap.set(menu, { visibility: 'hidden' });
          callback?.();
        }
      });
    } else {
      callback?.();
    }
  };

  const toggleMobileMenu = () => {
    const newState = !isMobileMenuOpen;
    const menu = mobileMenuRef.current;

    if (newState) {
      setIsMobileMenuOpen(true);
      if (menu) {
        gsap.set(menu, { visibility: 'visible' });
        gsap.fromTo(
          menu,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out', transformOrigin: 'top center' }
        );
      }
    } else {
      closeMobileMenu();
    }
  };

  const cssVars = {
    ['--base']: '#fff',
    ['--pill-bg']: 'rgba(255,255,255,0.10)',
    ['--hover-text']: '#120F17',
    ['--pill-text']: '#fff'
  } as React.CSSProperties;

  return (
    <>
      <style>{`
        .public-nav {
          display: flex; 
          justify-content: space-between; 
          align-items: center; 
          padding: 0 5%; 
          background-color: rgba(15, 18, 28, 0.92);
          backdrop-filter: blur(16px); 
          position: fixed; 
          top: 0; 
          left: 0;
          width: 100%;
          z-index: 100; 
          border-bottom: 1px solid rgba(255,255,255,0.10); 
          height: 80px; 
          box-sizing: border-box;
        }
        
        .logo-nav-left { 
          display: flex; 
          align-items: center; 
          cursor: pointer; 
          font-weight: 900;
          font-size: 1.2rem;
          color: #fff;
          letter-spacing: 1px;
        }

        .nav-right-container { 
          display: flex; 
          align-items: center; 
          gap: 15px;
        }

        .btn-carrito-publico { 
          background-color: rgba(255,255,255,0.06); 
          border: 1px solid rgba(255,255,255,0.15); 
          color: #fff; 
          padding: 8px 16px; 
          border-radius: 12px; 
          display: flex; 
          align-items: center; 
          gap: 8px; 
          cursor: pointer; 
          transition: background-color 0.2s; 
          position: relative; 
          font-size: 0.85rem;
          font-weight: 700;
        }
        .btn-carrito-publico:hover { 
          background-color: rgba(255,255,255,0.12); 
        }

        .mobile-menu-popover {
          position: absolute;
          top: 80px;
          left: 0;
          width: 100%;
          background: rgba(15, 18, 28, 0.97);
          backdrop-filter: blur(15px);
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          border-bottom: 1px solid rgba(255,255,255,0.1);
        }
        
        .mobile-menu-link {
          color: #fff;
          text-decoration: none;
          font-weight: bold;
          font-size: 1.1rem;
          display: block;
          padding: 10px;
          text-align: center;
        }
        .mobile-menu-link.is-active {
          color: #fbbf24;
          font-weight: 800;
        }
        
        @media (max-width: 900px) {
          .desktop-pill-nav { display: none; }
          .mobile-menu-button { display: block; background: none; border: none; color: #fff; font-size: 1.5rem; cursor: pointer; }
        }

        /* Celular y tablet: grilla de 3 columnas para que el título quede
           exactamente al centro (1fr auto 1fr). El buscador y las píldoras
           están ocultos acá, así que solo ocupa 3 celdas. */
        @media (max-width: 900px) {
          .public-nav {
            display: grid;
            grid-template-columns: 1fr auto 1fr;
            align-items: center;
            gap: 8px;
            padding: 0 14px;
          }
          .logo-nav-left { justify-self: start; }
          .nav-right-container { justify-self: end; }
          .titulo-marca { font-size: 1.35rem !important; }
        }
        @media (max-width: 480px) {
          .titulo-marca { font-size: 1.2rem !important; }
        }
        @media (max-width: 360px) {
          .titulo-marca { font-size: 1.05rem !important; }
        }
        @media (min-width: 901px) {
          .mobile-menu-button { display: none; }
          .mobile-menu-popover { display: none !important; }
        }
        @media (max-width: 600px) {
          .public-nav { padding: 0 4%; }
          .logo-nav-left span { letter-spacing: 0.02em; font-size: 0.88rem; }
          .logo-nav-left img { height: 38px; margin-right: 8px; }
          .nav-right-container { gap: 8px; }
          .btn-carrito-publico { padding: 8px 11px; }
        }
        @media (max-width: 420px) {
          
          .public-nav { padding: 0 12px; }
        }
      `}</style>

      <nav className="public-nav">
        <div className="logo-nav-left" onClick={() => { setVista('inicio'); closeMobileMenu(); }} ref={logoRef}>
          <img 
            src="/PUEBLOSDELMUNDO.jpeg" 
            alt="Pueblos del Mundo" 
            style={{ 
              height: '45px', 
              width: 'auto', 
              borderRadius: '6px', 
              marginRight: '12px',
              objectFit: 'contain'
            }} 
          />
        </div>

        {/* Título de la marca: en escritorio va junto al logo; en celular queda
            centrado en el medio de la pantalla. */}
        <span
          className="titulo-marca"
          style={{
            fontFamily: marcaFuente.style.fontFamily,
            fontWeight: 800,
            fontSize: '1.85rem',
            letterSpacing: '0.04em',
            lineHeight: 1,
            color: '#f2f1f4',
            textShadow: '0 1px 8px rgba(249, 248, 251, 0.35)',
            whiteSpace: 'nowrap'
          }}
        >
          Distribuidora India
        </span>

        {/* Buscador del catálogo: en el medio, solo en escritorio */}
        {onElegirProducto && onVerTodos && (
          <BuscarCatalogo
            productos={productos}
            onElegirProducto={onElegirProducto}
            onVerTodos={onVerTodos}
          />
        )}

        <div className="desktop-pill-nav" ref={navItemsRef}>
          <div className="pill-nav" style={cssVars}>
            <ul className="pill-list" role="menubar">
              {items.map((item, i) => (
                <li key={item.id} role="none">
                  <button
                    role="menuitem"
                    className={`pill ${vista === item.id ? 'is-active' : ''}`}
                    onClick={() => setVista(item.id as any)}
                    onMouseEnter={() => handleEnter(i)}
                    onMouseLeave={() => handleLeave(i)}
                  >
                    <span
                      className="hover-circle"
                      aria-hidden="true"
                      ref={el => { circleRefs.current[i] = el; }}
                    />
                    <span className="label-stack">
                      <span className="pill-label">{item.label}</span>
                      <span className="pill-label-hover" aria-hidden="true">
                        {item.label}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="nav-right-container">
          <button className="btn-carrito-publico" onClick={() => setMostrarCarrito(true)}>
            <FaShoppingCart size={15} color="#ffffff" />
            
            {cantidadTotal > 0 && (
              <div style={{ 
                position: 'absolute', top: '-8px', right: '-8px', backgroundColor: '#ef4444', 
                color: '#fff', fontSize: '0.7rem', fontWeight: 'bold', width: '20px', 
                height: '20px', borderRadius: '50%', display: 'flex', justifyContent: 'center', 
                alignItems: 'center', boxShadow: '0 2px 5px rgba(0,0,0,0.5)' 
              }}>
                {cantidadTotal}
              </div>
            )}
          </button>

          <button className="mobile-menu-button" onClick={toggleMobileMenu} aria-label="Toggle menu">
            ☰
          </button>
        </div>

        <div className="mobile-menu-popover" ref={mobileMenuRef} style={cssVars}>
          {items.map((item) => (
            <button
              key={item.id}
              className={`mobile-menu-link ${vista === item.id ? 'is-active' : ''}`}
              onClick={() => {
                closeMobileMenu(() => {
                  setVista(item.id as any);
                });
              }}
              style={{ background: 'transparent', border: 'none', width: '100%', cursor: 'pointer' }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}