"use client";
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { FaShoppingCart, FaTimes, FaFire, FaLayerGroup } from 'react-icons/fa';

interface Producto {
  id: number;
  nombre: string;
  precio: number;
  img: string;
  categoria: string;        // Categoría principal (ej: 'ganesha', 'aromanza', 'iluminarte', 'sagrada madre')
  subcategoria?: string;    // Subcategoría opcional
}

interface CatalogoViewProps {
  productosFiltrados: Producto[];
  productosPaginados: Producto[];
  busquedaTermino: string;
  setBusquedaTermino: (v: string) => void;
  categoriaActiva: string;
  setCategoriaActiva: (cat: string) => void;
  paginaActual: number;
  setPaginaActual: (pag: number) => void;
  totalPaginas: number;
  agregarAlCarrito: (p: Producto) => void;
  cantidadTotal: number;
  setMostrarCarrito: (mostrar: boolean) => void;
  azulModerno: string;
  estiloTab: (idTab: string) => React.CSSProperties;
  novedades?: Producto[];
}

export default function CatalogoView({ 
  productosFiltrados, productosPaginados, busquedaTermino, setBusquedaTermino, 
  categoriaActiva, setCategoriaActiva, paginaActual, setPaginaActual, totalPaginas, 
  agregarAlCarrito, cantidadTotal, setMostrarCarrito, azulModerno, 
  novedades 
}: CatalogoViewProps) {
  
  const [productoSeleccionado, setProductoSeleccionado] = useState<Producto | null>(null);
  const [subcategoriaActiva, setSubcategoriaActiva] = useState<string>('todos');
  const [isHovered, setIsHovered] = useState(false);
  const carruselRef = useRef<HTMLDivElement>(null);

  // Definición de las marcas/categorías principales con sus imágenes y estilos visuales basados en tu diseño
  const marcasPrincipales = [
    { 
      id: 'todos', 
      nombre: 'TODOS LOS PRODUCTOS', 
      imagen: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=300&auto=format&fit=crop&q=80',
      descripcion: 'Catálogo completo' 
    },
    { 
      id: 'ganesha', 
      nombre: 'AROMAS GANESHA', 
      imagen: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=300&auto=format&fit=crop&q=80', // Reemplazable por tu asset
      descripcion: 'Premium' 
    },
    { 
      id: 'aromanza', 
      nombre: 'AROMANZA', 
      imagen: 'https://images.unsplash.com/photo-1602928321679-560bb453f190?w=300&auto=format&fit=crop&q=80', 
      descripcion: 'Sahumerios y esencias' 
    },
    { 
      id: 'iluminarte', 
      nombre: 'ILUMINARTE', 
      imagen: 'https://images.unsplash.com/photo-1546743120-84a487d12f93?w=300&auto=format&fit=crop&q=80', 
      descripcion: 'Velas y fanales' 
    },
    { 
      id: 'sagrada madre', 
      nombre: 'SAGRADA MADRE', 
      imagen: 'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?w=300&auto=format&fit=crop&q=80', 
      descripcion: 'Sahumerios ecológicos' 
    }
  ];

  // Obtener subcategorías disponibles según la categoría activa seleccionada
  const subcategoriasDisponibles = useMemo(() => {
    const base = categoriaActiva === 'todos' 
      ? productosFiltrados 
      : productosFiltrados.filter(p => p.categoria?.toLowerCase() === categoriaActiva.toLowerCase());
    
    const subs = Array.from(new Set(base.map(p => p.subcategoria).filter(Boolean))) as string[];
    return subs;
  }, [productosFiltrados, categoriaActiva]);

  // Resetear subcategoría al cambiar de categoría principal
  useEffect(() => {
    setSubcategoriaActiva('todos');
  }, [categoriaActiva]);

  // Obtener novedades
  const listaNovedades = novedades && novedades.length > 0 
    ? novedades.slice(0, 20) 
    : productosFiltrados.slice(-20).reverse();

  const novedadesInfinitas = [...listaNovedades, ...listaNovedades];

  // Auto-scroll continuo de novedades
  useEffect(() => {
    const contenedor = carruselRef.current;
    if (!contenedor || isHovered || listaNovedades.length === 0) return;

    const interval = setInterval(() => {
      if (contenedor.scrollLeft >= contenedor.scrollWidth / 2) {
        contenedor.scrollLeft = 0;
      } else {
        contenedor.scrollLeft += 0.5;
      }
    }, 20);

    return () => clearInterval(interval);
  }, [isHovered, listaNovedades.length]);

  return (
    <section style={{ padding: '40px 4% 100px', maxWidth: '1200px', margin: '0 auto' }}>
      
      <style>{`
        .grid-marcas {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 20px;
          margin-bottom: 40px;
        }
        .card-marca {
          position: relative;
          height: 180px;
          border-radius: 20px;
          overflow: hidden;
          cursor: pointer;
          border: 2px solid rgba(255,255,255,0.1);
          transition: all 0.3s ease;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          padding: 15px;
          box-sizing: border-box;
          background-size: cover;
          background-position: center;
        }
        .card-marca::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.85) 100%);
          z-index: 1;
        }
        .card-marca > * {
          position: relative;
          z-index: 2;
        }
        .card-marca:hover {
          transform: translateY(-6px);
          border-color: ${azulModerno};
          box-shadow: 0 10px 25px rgba(217, 119, 6, 0.3);
        }
        .card-marca.activa {
          border-color: ${azulModerno};
          box-shadow: 0 0 20px ${azulModerno}60;
        }

        .grid-productos {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
          gap: 25px;
        }
        .card-producto {
          background-color: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(20px);
          border-radius: 20px;
          overflow: hidden;
          border: 1px solid rgba(255,255,255,0.08);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          transition: all 0.3s ease-in-out;
        }

        .carrusel-container {
          display: flex;
          gap: 16px;
          overflow-x: auto;
          padding: 10px 0;
          scrollbar-width: none;
        }
        .carrusel-container::-webkit-scrollbar {
          display: none;
        }

        .carrusel-card {
          min-width: 200px;
          max-width: 220px;
          flex: 0 0 auto;
          position: relative;
        }

        .img-contenedor-mobile {
          width: 100%; 
          height: 180px; 
          overflow: hidden;
          cursor: pointer;
          background-color: #000;
        }

        .img-catalogo {
          width: 100%; 
          height: 100%; 
          object-fit: cover; 
          transition: transform 0.3s ease-in-out;
        }

        .btn-agregar-carrito {
          display: flex; alignItems: center; justifyContent: center; gap: 6px;
          width: 100%; padding: 12px; border-radius: 12px; border: none;
          background-color: ${azulModerno}; color: #fff; font-weight: bold;
          cursor: pointer; fontSize: 0.8rem;
        }
        .btn-agregar-carrito:active {
          transform: scale(0.95);
        }

        @media (max-width: 480px) {
          .grid-marcas {
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
          }
          .card-marca {
            height: 140px;
            padding: 10px;
          }
          .grid-productos {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 12px !important;
          }
          .img-contenedor-mobile {
            height: 140px !important;
          }
        }

        .btn-flotante-carrito {
          position: fixed;
          bottom: 30px;
          right: 25px;
          background-color: #25d366;
          color: white;
          border: none;
          border-radius: 50%;
          width: 60px;
          height: 60px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
          z-index: 2900;
        }
      `}</style>

      <h2 style={{ fontSize: 'clamp(1.8rem, 5vw, 2.6rem)', fontWeight: '900', marginBottom: '25px', textAlign: 'center' }}>
        Nuestras <span style={{ color: azulModerno }}>Marcas</span>
      </h2>

      {/* --- TARJETAS DE MARCAS PRINCIPALES (ESTILO IMAGEN) --- */}
      <div className="grid-marcas">
        {marcasPrincipales.map((marca) => {
          const esActiva = categoriaActiva.toLowerCase() === marca.id.toLowerCase();
          // Calcular cantidad de productos de esta marca desde Supabase
          const count = marca.id === 'todos' 
            ? productosFiltrados.length 
            : productosFiltrados.filter(p => p.categoria?.toLowerCase() === marca.id.toLowerCase()).length;

          return (
            <div 
              key={marca.id} 
              className={`card-marca ${esActiva ? 'activa' : ''}`}
              style={{ backgroundImage: `url(${marca.imagen})` }}
              onClick={() => setCategoriaActiva(marca.id)}
            >
              <span style={{ fontSize: '0.7rem', color: '#fbbf24', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px' }}>
                {marca.descripcion}
              </span>
              <h3 style={{ margin: '4px 0 2px 0', fontSize: '1rem', fontWeight: '900', color: '#fff', lineHeight: 1.2 }}>
                {marca.nombre}
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)', fontWeight: '600' }}>
                {count} {count === 1 ? 'PRODUCTO' : 'PRODUCTOS'}
              </span>
            </div>
          );
        })}
      </div>

      {/* --- SUBCATEGORÍAS DINÁMICAS (SI EXISTEN PARA LA MARCA SELECCIONADA) --- */}
      {subcategoriasDisponibles.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '25px', flexWrap: 'wrap' }}>
          <button 
            onClick={() => setSubcategoriaActiva('todos')}
            style={{
              padding: '8px 18px',
              borderRadius: '20px',
              border: `1px solid ${subcategoriaActiva === 'todos' ? azulModerno : 'rgba(255,255,255,0.1)'}`,
              backgroundColor: subcategoriaActiva === 'todos' ? azulModerno : 'rgba(255,255,255,0.04)',
              color: '#fff',
              fontSize: '0.8rem',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            Todas las subcategorías
          </button>
          {subcategoriasDisponibles.map(sub => (
            <button
              key={sub}
              onClick={() => setSubcategoriaActiva(sub)}
              style={{
                padding: '8px 18px',
                borderRadius: '20px',
                border: `1px solid ${subcategoriaActiva === sub ? azulModerno : 'rgba(255,255,255,0.1)'}`,
                backgroundColor: subcategoriaActiva === sub ? azulModerno : 'rgba(255,255,255,0.04)',
                color: '#fff',
                fontSize: '0.8rem',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              {sub}
            </button>
          ))}
        </div>
      )}

      {/* --- SECCIÓN CARRUSEL DE NOVEDADES --- */}
      {listaNovedades.length > 0 && categoriaActiva === 'todos' && (
        <div style={{ marginBottom: '40px', marginTop: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '15px' }}>
            <FaFire color="#ef4444" size={18} />
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '800', color: '#fff' }}>
              Últimas <span style={{ color: azulModerno }}>Novedades</span>
            </h3>
          </div>

          <div 
            ref={carruselRef}
            className="carrusel-container"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            {novedadesInfinitas.map((p, index) => (
              <div key={`nov-${p.id}-${index}`} className="card-producto carrusel-card">
                <span style={{
                  position: 'absolute', top: '8px', left: '8px',
                  backgroundColor: azulModerno, color: '#fff',
                  fontSize: '0.65rem', fontWeight: '900', padding: '3px 8px',
                  borderRadius: '10px', zIndex: 2, textTransform: 'uppercase'
                }}>
                  Nuevo
                </span>
                <div className="img-contenedor-mobile" onClick={() => setProductoSeleccionado(p)}>
                  <img src={p.img} alt={p.nombre} className="img-catalogo" />
                </div>
                <div style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <h4 style={{ margin: 0, fontSize: '0.82rem', fontWeight: '700', height: '34px', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', color: '#fff' }}>
                    {p.nombre}
                  </h4>
                  <span style={{ color: azulModerno, fontWeight: '800', fontSize: '1rem' }}>
                    ${p.precio.toLocaleString('es-AR')}
                  </span>
                  <button onClick={() => agregarAlCarrito(p)} className="btn-agregar-carrito" style={{ padding: '8px 4px' }}>
                    <FaShoppingCart size={12} /> AGREGAR
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BUSCADOR */}
      <div style={{ maxWidth: '500px', margin: '0 auto 30px' }}>
        <input 
          type="text" 
          placeholder="🔍 Buscar producto, aroma o variante..." 
          value={busquedaTermino}
          onChange={(e) => setBusquedaTermino(e.target.value)}
          style={{ width: '100%', padding: '14px 18px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.15)', backgroundColor: 'rgba(255,255,255,0.06)', color: '#fff', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
        />
      </div>

      {/* GRILLA DE PRODUCTOS FILTRADOS */}
      {productosFiltrados.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', opacity: 0.5, fontSize: '0.95rem', border: '1px dashed rgba(255,255,255,0.15)', borderRadius: '20px' }}>
          No se encontraron artículos disponibles en esta categoría.
        </div>
      ) : (
        <>
          <div className="grid-productos">
            {productosPaginados
              .filter(p => subcategoriaActiva === 'todos' || p.subcategoria === subcategoriaActiva)
              .map((p) => (
                <div key={p.id} className="card-producto">
                  <div className="img-contenedor-mobile" onClick={() => setProductoSeleccionado(p)}>
                    <img src={p.img} alt={p.nombre} className="img-catalogo" />
                  </div>
                  <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: '700', height: '38px', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', color: '#fff' }}>
                      {p.nombre}
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <span style={{ color: azulModerno, fontWeight: '800', fontSize: '1.05rem' }}>
                        ${p.precio.toLocaleString('es-AR')}
                      </span>
                      <button onClick={() => agregarAlCarrito(p)} className="btn-agregar-carrito">
                        <FaShoppingCart size={13} /> AGREGAR AL CARRITO
                      </button>
                    </div>
                  </div>
                </div>
              ))}
          </div>

          {/* PAGINACIÓN */}
          {totalPaginas > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginTop: '35px' }}>
              {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((num) => {
                const esActiva = paginaActual === num;
                return (
                  <button
                    key={num} onClick={() => setPaginaActual(num)}
                    style={{ width: '36px', height: '36px', borderRadius: '50%', border: `1px solid ${esActiva ? azulModerno : 'rgba(255,255,255,0.1)'}`, backgroundColor: esActiva ? azulModerno : 'rgba(255,255,255,0.05)', color: '#fff', fontWeight: 'bold', fontSize: '0.85rem', cursor: 'pointer' }}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* MODAL DE DETALLE / VARIANTES */}
      {productoSeleccionado && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)', zIndex: 5000, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px', boxSizing: 'border-box' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} onClick={() => setProductoSeleccionado(null)}></div>
          
          <div style={{ position: 'relative', width: '100%', maxWidth: '440px', backgroundColor: '#0f172a', borderRadius: '28px', border: `1px solid ${azulModerno}`, overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 50px rgba(0,0,0,0.6)', zIndex: 5001 }}>
            
            <button onClick={() => setProductoSeleccionado(null)} style={{ position: 'absolute', top: '15px', right: '15px', backgroundColor: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 10 }}>
              <FaTimes size={16} />
            </button>

            <div style={{ width: '100%', height: '300px', backgroundColor: '#000', overflow: 'hidden' }}>
              <img src={productoSeleccionado.img} alt={productoSeleccionado.nombre} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>

            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: azulModerno, fontWeight: '800', letterSpacing: '1px' }}>
                Marca: {productoSeleccionado.categoria}
              </span>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '800', color: '#fff', lineHeight: '1.4' }}>
                {productoSeleccionado.nombre}
              </h3>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '10px' }}>
                <span style={{ fontSize: '1.8rem', fontWeight: '900', color: '#fff' }}>
                  ${productoSeleccionado.precio.toLocaleString('es-AR')}
                </span>
                <button 
                  onClick={() => {
                    agregarAlCarrito(productoSeleccionado);
                    setProductoSeleccionado(null);
                  }} 
                  className="btn-agregar-carrito" 
                  style={{ width: 'auto', padding: '14px 24px', fontSize: '0.9rem' }}
                >
                  <FaShoppingCart size={15} /> AGREGAR
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* BOTÓN FLOTANTE CARRITO */}
      {cantidadTotal > 0 && (
        <button 
          className="btn-flotante-carrito" 
          onClick={() => setMostrarCarrito(true)}
          style={{ backgroundColor: azulModerno }}
        >
          <FaShoppingCart size={22} />
          <div style={{ position: 'absolute', top: '2px', right: '2px', backgroundColor: '#ef4444', color: '#fff', fontSize: '0.65rem', fontWeight: '900', width: '18px', height: '18px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            {cantidadTotal}
          </div>
        </button>
      )}

    </section>
  );
}