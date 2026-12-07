"use client";

import React, { useState } from 'react';
import {
  FaShoppingCart,
  FaBars,
  FaTimes,
  FaHome,
  FaStore,
  FaUsers,
  FaEnvelope,
  FaWhatsapp,
  FaGoogle,
  FaUserCircle,
  FaSignOutAlt,
  FaIdBadge
} from 'react-icons/fa';
import BuscarCatalogo from './BuscarCatalogo';
import type { ClienteWeb } from '../lib/precios';

type Vista = 'inicio' | 'catalogo' | 'nosotros' | 'contacto';

interface NavbarProps {
  vista: string;
  setVista: (vista: Vista) => void;
  cantidadTotal: number;
  setMostrarCarrito: (mostrar: boolean) => void;
  azulModerno: string;
  productos?: any[];
  onElegirProducto?: (producto: any) => void;
  onVerTodos?: (termino: string) => void;
  cliente?: ClienteWeb | null;
  onAbrirPerfil?: () => void;
  onLogout?: () => void;
}

function NavbarLogo() {
  return (
    <svg
      className="az-nav-logo-svg"
      viewBox="0 0 360 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="AUTO ZONE Distribuidores"
      style={{ display: 'block', height: 'auto' }}
    >
      <defs>
        <linearGradient id="az-nav-silver" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="60%" stopColor="#E5E7EB" />
          <stop offset="100%" stopColor="#9CA3AF" />
        </linearGradient>
        <linearGradient id="az-nav-red" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#EF4444" />
        </linearGradient>
      </defs>

      <path
        d="M34 38 C76 10, 142 7, 198 25 C174 20, 126 17, 86 33 L258 31 C286 31, 312 37, 328 44 C300 38, 266 37, 230 38 L34 38 Z"
        fill="url(#az-nav-silver)"
      />
      <path
        d="M28 41 C48 51, 94 53, 140 49 C100 58, 46 60, 30 47 Z"
        fill="url(#az-nav-red)"
      />

      <text
        x="180"
        y="83"
        textAnchor="middle"
        fill="url(#az-nav-silver)"
        fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="44"
        letterSpacing="1.5"
      >
        AUTO ZONE
      </text>

      <rect x="34" y="95" width="96" height="4" rx="2" fill="url(#az-nav-red)" />
      <text
        x="142"
        y="102"
        fill="#EF4444"
        fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
        fontWeight="800"
        fontSize="14.5"
        letterSpacing="3.8"
      >
        DISTRIBUIDORES
      </text>
    </svg>
  );
}

export default function Navbar({
  vista,
  setVista,
  cantidadTotal,
  setMostrarCarrito,
  azulModerno,
  productos = [],
  onElegirProducto,
  onVerTodos,
  cliente = null,
  onAbrirPerfil,
  onLogout
}: NavbarProps) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [menuUsuario, setMenuUsuario] = useState(false);
  const [, setBuscando] = useState(false);
  const [senalApertura] = useState(0);

  const colorAcento = azulModerno || '#DC2626';

  const irAlInicio = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    setVista('inicio');
    setMenuAbierto(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const items: { label: string; id: Vista; icon: React.ReactNode }[] = [
    { label: 'Inicio', id: 'inicio', icon: <FaHome size={15} /> },
    { label: 'Catálogo / Tienda', id: 'catalogo', icon: <FaStore size={15} /> },
    { label: 'Nosotros', id: 'nosotros', icon: <FaUsers size={15} /> },
    { label: 'Contacto y Ubicación', id: 'contacto', icon: <FaEnvelope size={15} /> }
  ];

  return (
    <header
      style={{
        width: '100%',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: '80px',
        zIndex: 1000,
        backgroundColor: 'rgba(9, 9, 11, 0.96)',
        backdropFilter: 'blur(18px) saturate(160%)',
        WebkitBackdropFilter: 'blur(18px) saturate(160%)',
        borderBottom: `2px solid ${colorAcento}`,
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.45)'
      }}
    >
      <style>{`
        .az-nav-grid {
          display: grid;
          grid-template-columns: 1fr minmax(220px, 540px) 1fr;
          align-items: center;
          gap: 14px;
          height: 100%;
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 clamp(14px, 3vw, 32px);
        }

        .az-nav-logo-svg {
          width: 156px;
        }

        .az-menu-btn {
          width: 42px;
          height: 42px;
          border-radius: 6px;
          background-color: #18181B;
          border: 1px solid #27272A;
          color: #FFFFFF;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          font-size: 1.15rem;
          flex-shrink: 0;
          transition: border-color 0.2s ease, background-color 0.2s ease;
        }
        .az-menu-btn:hover {
          border-color: ${colorAcento};
          background-color: #27272A;
        }

        /* Garantiza un único recuadro en el buscador sin borde exterior ni borde en el input */
        .az-nav-search-slot {
          width: 100%;
          justify-self: center;
          min-width: 0;
          background: transparent !important;
          border: none !important;
          padding: 0 !important;
          box-shadow: none !important;
        }
        .az-nav-search-slot .busc-campo input,
        .az-nav-search-slot .busc-campo input:focus {
          border: none !important;
          outline: none !important;
          box-shadow: none !important;
        }

        .az-cart-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          height: 42px;
          padding: 0 15px;
          border-radius: 6px;
          background-color: #18181B;
          border: 1px solid #27272A;
          color: #FFFFFF;
          font-size: 0.88rem;
          font-weight: 800;
          cursor: pointer;
          position: relative;
          transition: border-color 0.2s ease, background-color 0.2s ease;
        }
        .az-cart-btn:hover {
          border-color: ${colorAcento};
          background-color: #27272A;
        }

        .az-login-btn,
        .az-user-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          height: 42px;
          padding: 0 14px;
          border-radius: 6px;
          background-color: #18181B;
          border: 1px solid #27272A;
          color: #FFFFFF;
          font-size: 0.84rem;
          font-weight: 800;
          cursor: pointer;
          text-decoration: none;
          transition: border-color 0.2s ease, background-color 0.2s ease;
        }
        .az-login-btn:hover,
        .az-user-btn:hover {
          border-color: ${colorAcento};
          background-color: #27272A;
        }
        .az-user-avatar {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          object-fit: cover;
          border: 1px solid #3F3F46;
        }
        .az-user-name {
          max-width: 120px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .az-user-menu {
          position: absolute;
          top: calc(100% + 10px);
          right: 0;
          min-width: 210px;
          background-color: #111114;
          border: 1px solid #27272A;
          border-radius: 10px;
          box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55);
          padding: 8px;
          z-index: 1002;
        }
        .az-user-menu button {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 10px 12px;
          border: none;
          border-radius: 7px;
          background: transparent;
          color: #E5E7EB;
          font-size: 0.85rem;
          font-weight: 700;
          cursor: pointer;
          text-align: left;
        }
        .az-user-menu button:hover {
          background-color: #27272A;
        }

        .az-drawer-item {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 13px 16px;
          border-radius: 8px;
          border: 1px solid transparent;
          font-size: 0.96rem;
          font-weight: 700;
          cursor: pointer;
          text-align: left;
          transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
        }
        .az-drawer-item:hover {
          background-color: #18181B;
          border-color: #27272A;
        }

        @media (max-width: 768px) {
          .az-nav-grid {
            display: flex;
            justify-content: space-between;
            gap: 8px;
          }
          .az-nav-logo-svg {
            width: 120px;
          }
          .az-cart-label {
            display: none;
          }
          .az-cart-btn {
            width: 42px;
            padding: 0;
          }
          .az-user-name,
          .az-login-label {
            display: none;
          }
          .az-login-btn,
          .az-user-btn {
            width: 42px;
            padding: 0;
          }
        }

        @media (max-width: 430px) {
          .az-nav-logo-svg {
            width: 102px;
          }
          .az-menu-btn,
          .az-cart-btn,
          .az-login-btn,
          .az-user-btn {
            width: 38px;
            height: 38px;
          }
        }
      `}</style>

      <div className="az-nav-grid">
        {/* IZQUIERDA: Botón Sandwich + Logo AUTO ZONE */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            justifySelf: 'start',
            flexShrink: 0
          }}
        >
          <button
            type="button"
            className="az-menu-btn"
            onClick={() => setMenuAbierto((prev) => !prev)}
            aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuAbierto}
          >
            {menuAbierto ? <FaTimes /> : <FaBars />}
          </button>

          <a
            href="#inicio"
            onClick={irAlInicio}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              textDecoration: 'none',
              cursor: 'pointer'
            }}
          >
            <NavbarLogo />
          </a>
        </div>

        {/* CENTRO: Buscador Centrado (sin contenedor con borde extra) */}
        <div className="az-nav-search-slot">
          {onElegirProducto && onVerTodos && (
            <BuscarCatalogo
              productos={productos}
              onElegirProducto={onElegirProducto}
              onVerTodos={onVerTodos}
              senalApertura={senalApertura}
              onEstadoCambio={setBuscando}
            />
          )}
        </div>

        {/* DERECHA: Cuenta + Carrito de Compras */}
        <div style={{ justifySelf: 'end', flexShrink: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
          {cliente ? (
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="az-user-btn"
                onClick={() => setMenuUsuario((prev) => !prev)}
                aria-label="Mi cuenta"
                aria-expanded={menuUsuario}
                title={`${cliente.nombre || ''} ${cliente.apellido || ''}`.trim() || 'Mi cuenta'}
              >
                {cliente.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="az-user-avatar" src={cliente.avatar_url} alt="" />
                ) : (
                  <FaUserCircle size={20} />
                )}
                <span className="az-user-name">{cliente.nombre || 'Mi cuenta'}</span>
              </button>

              {menuUsuario && (
                <div className="az-user-menu">
                  <div style={{ padding: '8px 12px 10px', borderBottom: '1px solid #27272A', marginBottom: '6px' }}>
                    <div style={{ color: '#FFFFFF', fontSize: '0.88rem', fontWeight: 800 }}>
                      {`${cliente.nombre || ''} ${cliente.apellido || ''}`.trim() || 'Mi cuenta'}
                    </div>
                    <div style={{ color: '#9CA3AF', fontSize: '0.75rem', marginTop: '2px' }}>
                      {cliente.email || 'Cliente web'}
                    </div>
                    <div style={{ color: '#22C55E', fontSize: '0.72rem', fontWeight: 800, marginTop: '6px' }}>
                      ✓ Precios mayoristas
                      {Number(cliente.descuento_especial) > 0 ? ` · ${cliente.descuento_especial}% extra` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuUsuario(false);
                      onAbrirPerfil?.();
                    }}
                  >
                    <FaIdBadge size={14} /> Mis datos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuUsuario(false);
                      onLogout?.();
                    }}
                  >
                    <FaSignOutAlt size={14} /> Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          ) : (
            <a className="az-login-btn" href="/api/auth/google" title="Ingresar con Google">
              <FaGoogle size={14} /> <span className="az-login-label">Ingresar</span>
            </a>
          )}

          <button
            type="button"
            className="az-cart-btn"
            onClick={() => setMostrarCarrito(true)}
            aria-label="Abrir carrito"
          >
            <FaShoppingCart size={16} color={cantidadTotal > 0 ? '#EF4444' : '#FFFFFF'} />
            <span className="az-cart-label">Pedido</span>
            {cantidadTotal > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-6px',
                  right: '-6px',
                  backgroundColor: colorAcento,
                  color: '#FFFFFF',
                  borderRadius: '6px',
                  minWidth: '20px',
                  height: '20px',
                  padding: '0 5px',
                  fontSize: '0.68rem',
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 8px rgba(220, 38, 38, 0.6)'
                }}
              >
                {cantidadTotal}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* MENÚ DESPLEGABLE */}
      {menuAbierto && (
        <nav
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            backgroundColor: '#09090B',
            borderBottom: `2px solid ${colorAcento}`,
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.65)',
            zIndex: 999,
            padding: '16px clamp(16px, 3vw, 32px) 20px'
          }}
        >
          <div
            style={{
              maxWidth: '1280px',
              margin: '0 auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}
          >
            <ul
              style={{
                listStyle: 'none',
                margin: 0,
                padding: 0,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '8px'
              }}
            >
              {items.map((item) => {
                const activo = vista === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="az-drawer-item"
                      onClick={() => {
                        setVista(item.id);
                        setMenuAbierto(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      style={{
                        backgroundColor: activo ? 'rgba(220, 38, 38, 0.16)' : 'transparent',
                        borderColor: activo ? 'rgba(220, 38, 38, 0.55)' : 'transparent',
                        color: activo ? '#FFFFFF' : '#D1D5DB'
                      }}
                    >
                      <span style={{ color: activo ? '#EF4444' : '#9CA3AF' }}>{item.icon}</span>
                      {item.label}
                    </button>
                  </li>
                );
              })}
            </ul>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
                marginTop: '4px'
              }}
            >
              {cliente ? (
                <>
                  <span style={{ fontSize: '0.84rem', color: '#E5E7EB', fontWeight: 700 }}>
                    {cliente.nombre || 'Mi cuenta'} · Mayorista
                  </span>
                  <button
                    type="button"
                    className="az-drawer-item"
                    style={{ width: 'auto', padding: '9px 14px', color: '#E5E7EB' }}
                    onClick={() => {
                      setMenuAbierto(false);
                      onAbrirPerfil?.();
                    }}
                  >
                    <FaIdBadge size={14} /> Mis datos
                  </button>
                  <button
                    type="button"
                    className="az-drawer-item"
                    style={{ width: 'auto', padding: '9px 14px', color: '#E5E7EB' }}
                    onClick={() => {
                      setMenuAbierto(false);
                      onLogout?.();
                    }}
                  >
                    <FaSignOutAlt size={14} /> Cerrar sesión
                  </button>
                </>
              ) : (
                <a
                  href="/api/auth/google"
                  className="az-drawer-item"
                  style={{ width: 'auto', textDecoration: 'none', color: '#E5E7EB' }}
                >
                  <FaGoogle size={14} /> Ingresar con Google (precio mayorista)
                </a>
              )}
            </div>

            <div
              style={{
                marginTop: '8px',
                paddingTop: '12px',
                borderTop: '1px solid #27272A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px'
              }}
            >
              <span style={{ fontSize: '0.8rem', color: '#9CA3AF' }}>
                Manuel A. Sáez 980, Las Heras, Mendoza • Venta Mayorista y Minorista
              </span>
              <a
                href="https://wa.me/5492616447605?text=Hola%20AUTO%20ZONE!%20Quiero%20hacer%20una%20consulta."
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  backgroundColor: '#16A34A',
                  color: '#FFFFFF',
                  padding: '8px 14px',
                  borderRadius: '6px',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  textDecoration: 'none'
                }}
              >
                <FaWhatsapp size={15} /> WhatsApp Directo
              </a>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}