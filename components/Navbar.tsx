"use client";
import React, { useEffect, useRef, useState } from 'react';
import { FaShoppingCart } from 'react-icons/fa';
import BuscarCatalogo from './BuscarCatalogo';
import { Dancing_Script } from 'next/font/google';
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
  const mobileMenuRef = useRef(null);

  // El menú móvil se abre/cierra con CSS: antes usaba GSAP, que pesa 6 MB
  // y hacía falta solo para animar el círculo de la navegación.
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const alTeclear = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsMobileMenuOpen(false); };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [isMobileMenuOpen]);

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);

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
          opacity: 0;
          visibility: hidden;
          transform: translateY(-10px);
          transition: opacity 0.22s ease, transform 0.22s ease, visibility 0.22s;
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
        .mobile-menu-popover.abierto {
          opacity: 1;
          visibility: visible;
          transform: translateY(0);
        }
        .mobile-menu-link.is-active {
          color: #fbbf24;
          font-weight: 800;
        }
        
        @media (max-width: 900px) {
          /* Navegación por tabs: se lee mejor que una cápsula sobre el fondo negro
           y no necesita JavaScript para la animación. */
        .nav-tabs {
          display: none;
          align-items: center;
          gap: 4px;
        }
        .nav-tab {
          position: relative;
          background: transparent;
          border: none;
          cursor: pointer;
          color: rgba(255,255,255,0.68);
          font-family: inherit;
          font-size: 0.9rem;
          font-weight: 600;
          letter-spacing: 0.02em;
          padding: 10px 14px;
          border-radius: 8px;
          transition: color 0.2s ease, background-color 0.2s ease;
        }
        .nav-tab:hover { color: #ffffff; background: rgba(255,255,255,0.07); }
        .nav-tab:focus-visible { outline: 2px solid #A78BFA; outline-offset: 2px; }
        .nav-tab.activo { color: #ffffff; font-weight: 700; }
        /* Subrayado que crece desde el centro */
        .nav-tab::after {
          content: '';
          position: absolute;
          left: 12px;
          right: 12px;
          bottom: 2px;
          height: 2px;
          border-radius: 2px;
          background: #A78BFA;
          transform: scaleX(0);
          transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .nav-tab.activo::after,
        .nav-tab:hover::after { transform: scaleX(1); }
        .nav-tab.activo::after { background: #fbbf24; }
        @media (min-width: 901px) { .nav-tabs { display: flex; } }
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
        <div className="logo-nav-left" onClick={() => { setVista('inicio'); closeMobileMenu(); }}>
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

        <nav className="nav-tabs" aria-label="Navegación principal">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-tab ${vista === item.id ? 'activo' : ''}`}
              aria-current={vista === item.id ? 'page' : undefined}
              onClick={() => setVista(item.id as any)}
            >
              {item.label}
            </button>
          ))}
        </nav>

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

        <div className={`mobile-menu-popover ${isMobileMenuOpen ? 'abierto' : ''}`}>
          {items.map((item) => (
            <button
              key={item.id}
              className={`mobile-menu-link ${vista === item.id ? 'is-active' : ''}`}
              onClick={() => {
                setVista(item.id as any);
                closeMobileMenu();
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