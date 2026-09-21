"use client";
import React from 'react';
import { FaShoppingCart } from 'react-icons/fa';
import { Cinzel } from 'next/font/google';

const cinzel = Cinzel({ subsets: ['latin'], weight: ['600', '700'], display: 'swap' });


interface NavbarProps {
  vista: string;
  setVista: (vista: 'inicio' | 'catalogo' | 'nosotros' | 'contacto') => void;
  cantidadTotal: number;
  setMostrarCarrito: (mostrar: boolean) => void;
  azulModerno: string;
}

export default function Navbar({ vista, setVista, cantidadTotal, setMostrarCarrito, azulModerno }: NavbarProps) {
  return (
    <>
      <style>{`
        .public-nav {
          display: flex; 
          justify-content: space-between; 
          align-items: center; 
          padding: 0 5%; 
          background-color: rgba(167, 139, 250, 0.85);
          backdrop-filter: blur(20px); 
          position: fixed; 
          top: 0; 
          left: 0;
          width: 100%;
          z-index: 100; 
          border-bottom: 1px solid rgba(255,255,255,0.08); 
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

        .nav-links-center {
          display: flex;
          align-items: center;
          gap: 15px;
        }
        
        .btn-nav-publica { 
          background-color: transparent; 
          color: #f3f4f6; 
          border: 1px solid transparent; 
          padding: 8px 16px; 
          border-radius: 12px; 
          font-weight: 700; 
          font-size: 0.85rem; 
          cursor: pointer; 
          letter-spacing: 1px; 
          text-transform: uppercase; 
          transition: all 0.3s ease; 
        }
        .btn-nav-publica:hover, .btn-nav-publica.activo { 
          color: ${azulModerno};
          background-color: rgba(255,255,255,0.04);
          border-color: rgba(255,255,255,0.1);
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
          transition: all 0.3s; 
          position: relative; 
          font-size: 0.85rem;
          font-weight: 700;
        }
        .btn-carrito-publico:hover { 
          background-color: rgba(255,255,255,0.12); 
        }
        
        @media (max-width: 768px) {
          .nav-links-center {
            display: none; /* Opcional o adaptable si querés menú hamburguesa, por ahora se prioriza diseño limpio */
          }
          .public-nav { height: 70px !important; padding: 0 4% !important; }
          .logo-nav-left { font-size: 1rem !important; }
        }
      `}</style>

      <nav className="public-nav">
        {/* LOGO E IMAGEN DE LA DISTRIBUIDORA */}
        <div className="logo-nav-left" onClick={() => setVista('inicio')}>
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
          <span
  style={{
    fontFamily: cinzel.style.fontFamily,
    fontWeight: 700,
    fontSize: '1.25rem',
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
  }}
>
  DISTRIBUIDORA INDIA
</span>
        </div>

        {/* BOTONES DE NAVEGACIÓN PRINCIPAL */}
        <div className="nav-links-center">
          <button 
            className={`btn-nav-publica ${vista === 'inicio' ? 'activo' : ''}`} 
            onClick={() => setVista('inicio')}
          >
            Inicio
          </button>
          <button 
            className={`btn-nav-publica ${vista === 'catalogo' ? 'activo' : ''}`} 
            onClick={() => setVista('catalogo')}
          >
            Tienda
          </button>
          <button 
            className={`btn-nav-publica ${vista === 'nosotros' ? 'activo' : ''}`} 
            onClick={() => setVista('nosotros')}
          >
            Nosotros
          </button>
          <button 
            className={`btn-nav-publica ${vista === 'contacto' ? 'activo' : ''}`} 
            onClick={() => setVista('contacto')}
          >
            Contacto
          </button>
        </div>

        {/* CARRITO DE COMPRAS */}
        <div className="nav-right-container">
          <button className="btn-carrito-publico" onClick={() => setMostrarCarrito(true)}>
            <FaShoppingCart size={15} color={azulModerno} />
            <span>Carrito</span>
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
        </div>
      </nav>
    </>
  );
}