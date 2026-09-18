"use client";
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { FaShoppingCart, FaTimes, FaFilter, FaChevronRight } from 'react-icons/fa';

interface Producto {
  id: number;
  nombre: string;
  precio: number;
  img: string;
  categoria: string;
  subcategoria?: string;
  ventas?: number;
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
  novedades?: Producto[];
}

export default function CatalogoView({ 
  productosFiltrados, productosPaginados, busquedaTermino, setBusquedaTermino, 
  categoriaActiva, setCategoriaActiva, paginaActual, setPaginaActual, totalPaginas, 
  agregarAlCarrito, cantidadTotal, setMostrarCarrito, azulModerno, novedades 
}: CatalogoViewProps) {
  
  const [productoSeleccionado, setProductoSeleccionado] = useState<Producto | null>(null);
  const [subcategoriaActiva, setSubcategoriaActiva] = useState<string>('todos');
  const [ordenFiltro, setOrdenFiltro] = useState<'novedades' | 'mas_vendidos' | 'menor_precio' | 'mayor_precio'>('novedades');
  const carruselRef = useRef<HTMLDivElement>(null);

  const marcasPrincipales = [
    { id: 'todos', nombre: 'TODOS LOS PRODUCTOS', imagen: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=300&q=80', descripcion: 'Catálogo completo' },
    { id: 'ganesha', nombre: 'AROMAS GANESHA', imagen: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=300&q=80', descripcion: 'Premium' },
    { id: 'aromanza', nombre: 'AROMANZA', imagen: 'https://images.unsplash.com/photo-1602928321679-560bb453f190?w=300&q=80', descripcion: 'Sahumerios y esencias' },
    { id: 'iluminarte', nombre: 'ILUMINARTE', imagen: 'https://images.unsplash.com/photo-1546743120-84a487d12f93?w=300&q=80', descripcion: 'Velas y fanales' },
    { id: 'sagrada madre', nombre: 'SAGRADA MADRE', imagen: 'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?w=300&q=80', descripcion: 'Sahumerios ecológicos' }
  ];

  // Fotos referenciales para las tarjetas de subcategorías
  const imagenesSubcategorias: Record<string, string> = {
    'box kit sahumerios': 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=300&q=80',
    'conos esferas y pastillas': 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=300&q=80',
    'velas aromanza': 'https://images.unsplash.com/photo-1546743120-84a487d12f93?w=300&q=80',
    'sahumerios aromanza': 'https://images.unsplash.com/photo-1602928321679-560bb453f190?w=300&q=80',
  };

  const productosDeCategoria = useMemo(() => {
    return categoriaActiva === 'todos' 
      ? productosFiltrados 
      : productosFiltrados.filter(p => p.categoria?.toLowerCase() === categoriaActiva.toLowerCase());
  }, [productosFiltrados, categoriaActiva]);

  const subcategoriasConConteo = useMemo(() => {
    const conteoMap: Record<string, number> = {};
    productosDeCategoria.forEach(p => {
      if (p.subcategoria) {
        const sub = p.subcategoria.toLowerCase();
        conteoMap[sub] = (conteoMap[sub] || 0) + 1;
      }
    });
    return Object.entries(conteoMap).map(([nombre, count]) => ({ nombre, count }));
  }, [productosDeCategoria]);

  const productosFinales = useMemo(() => {
    // Si estamos en una marca y NO se seleccionó una subcategoría específica, no mostramos productos directos, solo las tarjetas de subcategorías
    if (categoriaActiva !== 'todos' && subcategoriaActiva === 'todos') {
      return [];
    }

    let filtrados = subcategoriaActiva === 'todos' 
      ? productosDeCategoria 
      : productosDeCategoria.filter(p => p.subcategoria?.toLowerCase() === subcategoriaActiva.toLowerCase());

    return [...filtrados].sort((a, b) => {
      if (ordenFiltro === 'mas_vendidos') return (b.ventas || 0) - (a.ventas || 0);
      if (ordenFiltro === 'menor_precio') return a.precio - b.precio;
      if (ordenFiltro === 'mayor_precio') return b.precio - a.precio;
      return 0;
    });
  }, [productosDeCategoria, subcategoriaActiva, categoriaActiva, ordenFiltro]);

  useEffect(() => {
    setSubcategoriaActiva('todos');
    setOrdenFiltro('novedades');
  }, [categoriaActiva]);

  return (
    <section style={{ padding: '40px 4% 100px', maxWidth: '1300px', margin: '0 auto' }}>
      
      <style>{`
        .grid-marcas { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 40px; }
        .card-marca { position: relative; height: 160px; border-radius: 16px; overflow: hidden; cursor: pointer; border: 2px solid transparent; transition: all 0.3s ease; display: flex; flex-direction: column; justify-content: flex-end; padding: 15px; box-sizing: border-box; background-size: cover; background-position: center; box-shadow: 0 4px 10px rgba(0,0,0,0.05); }
        .card-marca::before { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.75) 100%); z-index: 1; }
        .card-marca > * { position: relative; z-index: 2; }
        .card-marca:hover { transform: translateY(-4px); box-shadow: 0 10px 25px rgba(217, 119, 6, 0.2); border-color: ${azulModerno}; }
        .card-marca.activa { border-color: ${azulModerno}; box-shadow: 0 0 0 2px ${azulModerno}40; }

        .layout-catalogo { display: flex; gap: 35px; align-items: flex-start; }
        .sidebar-filtros { width: 260px; flex-shrink: 0; background: #fff; padding: 25px; border-radius: 20px; border: 1px solid #f3f4f6; box-shadow: 0 4px 15px rgba(0,0,0,0.03); position: sticky; top: 100px; }
        .main-productos { flex: 1; min-width: 0; }

        .btn-subcategoria { display: flex; align-items: center; justify-content: space-between; width: 100%; text-align: left; padding: 12px 10px; background: transparent; border: none; border-bottom: 1px solid #f3f4f6; color: #4b5563; font-size: 0.9rem; cursor: pointer; transition: color 0.2s; }
        .btn-subcategoria:hover { color: ${azulModerno}; }
        .btn-subcategoria.activa { color: ${azulModerno}; font-weight: 800; border-bottom-color: ${azulModerno}; }

        .select-orden { width: 100%; padding: 12px; border-radius: 10px; border: 1px solid #e5e7eb; background: #f9fafb; color: #374151; font-size: 0.9rem; outline: none; margin-bottom: 25px; cursor: pointer; }
        .select-orden:focus { border-color: ${azulModerno}; }

        .grid-subcategorias-visual { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 20px; margin-bottom: 40px; }
        .card-subcat-visual { position: relative; height: 220px; border-radius: 16px; overflow: hidden; cursor: pointer; box-shadow: 0 4px 15px rgba(0,0,0,0.06); display: flex; align-items: flex-end; border: 1px solid #eaeaea; transition: transform 0.3s ease; }
        .card-subcat-visual:hover { transform: translateY(-5px); border-color: ${azulModerno}; }
        .card-subcat-visual img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 0.5s ease; }
        .card-subcat-visual:hover img { transform: scale(1.08); }
        .titulo-subcat-visual { position: relative; z-index: 2; width: 100%; background: rgba(255,255,255,0.96); padding: 14px 12px; text-align: center; border-top: 1px solid #eaeaea; }

        .grid-productos { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 25px; }
        .card-producto { background-color: #fff; border-radius: 16px; overflow: hidden; border: 1px solid #f3f4f6; display: flex; flex-direction: column; justify-content: space-between; transition: all 0.3s ease; box-shadow: 0 4px 10px rgba(0,0,0,0.02); }
        .card-producto:hover { box-shadow: 0 10px 25px rgba(0,0,0,0.08); transform: translateY(-4px); }
        .img-contenedor-mobile { width: 100%; height: 200px; overflow: hidden; cursor: pointer; background: #f9fafb; display: flex; align-items: center; justify-content: center; }
        .img-catalogo { width: 100%; height: 100%; object-fit: contain; padding: 10px; }

        @media (max-width: 860px) {
          .layout-catalogo { flex-direction: column; }
          .sidebar-filtros { width: 100%; position: relative; top: 0; margin-bottom: 20px; }
          .grid-subcategorias-visual { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>

      {/* --- MARCAS PRINCIPALES --- */}
      <div className="grid-marcas">
        {marcasPrincipales.map((marca) => {
          const esActiva = categoriaActiva.toLowerCase() === marca.id.toLowerCase();
          const count = marca.id === 'todos' ? productosFiltrados.length : productosFiltrados.filter(p => p.categoria?.toLowerCase() === marca.id.toLowerCase()).length;
          return (
            <div key={marca.id} className={`card-marca ${esActiva ? 'activa' : ''}`} style={{ backgroundImage: `url(${marca.imagen})` }} onClick={() => setCategoriaActiva(marca.id)}>
              <span style={{ fontSize: '0.7rem', color: '#fbbf24', fontWeight: '800', textTransform: 'uppercase' }}>{marca.descripcion}</span>
              <h3 style={{ margin: '4px 0 2px 0', fontSize: '1.05rem', fontWeight: '900', color: '#fff', lineHeight: 1.2 }}>{marca.nombre}</h3>
              <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.8)', fontWeight: '600' }}>{count} PRODUCTOS</span>
            </div>
          );
        })}
      </div>

      <div className="layout-catalogo">
        {/* --- SIDEBAR IZQUIERDO --- */}
        <aside className="sidebar-filtros">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '15px', color: '#1f2937' }}>
            <FaFilter size={16} color={azulModerno} />
            <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800' }}>Filtros</h4>
          </div>

          <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#6b7280', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>Ordenar por</label>
          <select 
            className="select-orden" 
            value={ordenFiltro} 
            onChange={(e) => setOrdenFiltro(e.target.value as any)}
          >
            <option value="novedades">Novedades</option>
            <option value="mas_vendidos">Más Vendidos</option>
            <option value="menor_precio">Menor Precio</option>
            <option value="mayor_precio">Mayor Precio</option>
          </select>

          {subcategoriasConConteo.length > 0 && (
            <>
              <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#6b7280', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>Categorías</label>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <button 
                  className={`btn-subcategoria ${subcategoriaActiva === 'todos' ? 'activa' : ''}`} 
                  onClick={() => setSubcategoriaActiva('todos')}
                >
                  <span>Ver todas</span> 
                  <span>{productosDeCategoria.length}</span>
                </button>
                {subcategoriasConConteo.map(sub => (
                  <button 
                    key={sub.nombre} 
                    className={`btn-subcategoria ${subcategoriaActiva.toLowerCase() === sub.nombre ? 'activa' : ''}`} 
                    onClick={() => setSubcategoriaActiva(sub.nombre)}
                  >
                    <span style={{ textTransform: 'uppercase' }}>{sub.nombre}</span>
                    <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{sub.count}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </aside>

        {/* --- CONTENIDO PRINCIPAL --- */}
        <main className="main-productos">
          
          <div style={{ marginBottom: '20px', fontSize: '0.9rem', color: '#6b7280', fontWeight: '600', textTransform: 'uppercase' }}>
            Inicio » Productos {categoriaActiva !== 'todos' && `» ${categoriaActiva}`} {subcategoriaActiva !== 'todos' && `» ${subcategoriaActiva}`}
          </div>

          {/* TARJETAS VISUALES DE SUBCATEGORÍAS (Se muestran al entrar a una marca, antes de elegir una subcategoría) */}
          {categoriaActiva !== 'todos' && subcategoriaActiva === 'todos' && subcategoriasConConteo.length > 0 && (
            <div className="grid-subcategorias-visual">
              {subcategoriasConConteo.map(sub => (
                <div key={`visual-${sub.nombre}`} className="card-subcat-visual" onClick={() => setSubcategoriaActiva(sub.nombre)}>
                  <img src={imagenesSubcategorias[sub.nombre] || 'https://images.unsplash.com/photo-1610444391217-195b05a610c5?w=300&q=80'} alt={sub.nombre} />
                  <div className="titulo-subcat-visual">
                    <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: '800', color: '#1f2937', textTransform: 'uppercase' }}>{sub.nombre}</h4>
                    <span style={{ fontSize: '0.75rem', color: azulModerno, fontWeight: '700' }}>{sub.count} PRODUCTOS</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Buscador */}
          <div style={{ marginBottom: '25px' }}>
            <input 
              type="text" 
              placeholder={`Buscar en ${categoriaActiva === 'todos' ? 'todo el catálogo' : categoriaActiva}...`}
              value={busquedaTermino}
              onChange={(e) => setBusquedaTermino(e.target.value)}
              style={{ width: '100%', padding: '14px 20px', borderRadius: '14px', border: '1px solid #e5e7eb', background: '#fff', color: '#1f2937', fontSize: '0.95rem', outline: 'none', boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.02)' }}
            />
          </div>

          {/* MENSAJE CUANDO ESTÁ EN LA VISTA DE MARCA PURA */}
          {categoriaActiva !== 'todos' && subcategoriaActiva === 'todos' ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#9ca3af', fontSize: '0.95rem' }}>
              Seleccioná una categoría de arriba o del menú lateral para ver sus productos.
            </div>
          ) : productosFinales.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#6b7280', fontSize: '1rem', border: '1px dashed #d1d5db', borderRadius: '20px' }}>
              No se encontraron artículos con estos filtros.
            </div>
          ) : (
            <div className="grid-productos">
              {productosFinales.map((p) => (
                <div key={p.id} className="card-producto">
                  <div className="img-contenedor-mobile" onClick={() => setProductoSeleccionado(p)}>
                    <img src={p.img} alt={p.nombre} className="img-catalogo" />
                  </div>
                  <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '800', height: '42px', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', color: '#1f2937' }}>
                      {p.nombre}
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <span style={{ color: azulModerno, fontWeight: '900', fontSize: '1.2rem' }}>
                        ${p.precio.toLocaleString('es-AR')}
                      </span>
                      <button 
                        onClick={() => agregarAlCarrito(p)} 
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%', padding: '10px', borderRadius: '10px', border: 'none', backgroundColor: azulModerno, color: '#fff', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.85rem' }}
                      >
                        <FaShoppingCart size={14} /> AGREGAR
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* MODAL DETALLE PRODUCTO */}
      {productoSeleccionado && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)', zIndex: 5000, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ position: 'absolute', inset: 0 }} onClick={() => setProductoSeleccionado(null)}></div>
          <div style={{ position: 'relative', width: '100%', maxWidth: '440px', backgroundColor: '#fff', borderRadius: '24px', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 50px rgba(0,0,0,0.2)', zIndex: 5001 }}>
            <button onClick={() => setProductoSeleccionado(null)} style={{ position: 'absolute', top: '15px', right: '15px', backgroundColor: 'rgba(0,0,0,0.5)', color: '#fff', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: 'none', zIndex: 10 }}>
              <FaTimes size={16} />
            </button>
            <div style={{ width: '100%', height: '280px', backgroundColor: '#f9fafb' }}>
              <img src={productoSeleccionado.img} alt={productoSeleccionado.nombre} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '20px' }} />
            </div>
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: azulModerno, fontWeight: '800', letterSpacing: '1px' }}>
                {productoSeleccionado.categoria} {productoSeleccionado.subcategoria ? `» ${productoSeleccionado.subcategoria}` : ''}
              </span>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '800', color: '#1f2937', lineHeight: '1.4' }}>
                {productoSeleccionado.nombre}
              </h3>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '10px' }}>
                <span style={{ fontSize: '1.8rem', fontWeight: '900', color: '#1f2937' }}>
                  ${productoSeleccionado.precio.toLocaleString('es-AR')}
                </span>
                <button 
                  onClick={() => { agregarAlCarrito(productoSeleccionado); setProductoSeleccionado(null); }} 
                  style={{ padding: '14px 24px', borderRadius: '12px', border: 'none', backgroundColor: azulModerno, color: '#fff', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <FaShoppingCart size={16} /> AGREGAR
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
          style={{ backgroundColor: azulModerno, position: 'fixed', bottom: '30px', right: '25px', border: 'none', borderRadius: '50%', width: '60px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', cursor: 'pointer', boxShadow: '0 4px 20px rgba(0,0,0,0.3)', zIndex: 2900 }}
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