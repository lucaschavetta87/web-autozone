"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import WhatsAppChat from '../components/WhatsAppChat';
import { FaCheckCircle, FaMapMarkerAlt, FaPhoneAlt, FaClock, FaTruck, FaShieldAlt, FaPercent, FaStar } from 'react-icons/fa';

// Importación de componentes modulares adaptados
import Navbar from '../components/Navbar';
import CatalogoView from '../components/CatalogoView';
import CartSidebar from '../components/CartSidebar';
import NosotrosView from '../components/NosotrosVIew';
import ContactoView from '../components/ContactoView';

// 1. NUEVAS INTERFACES (Compatibles con CatalogoView)
interface Variedad {
  id: string;
  nombre: string;
  codigo?: string;
  imagen_url?: string;
}

interface Producto { 
  id: number;
  nombre: string; 
  precio: number; 
  img: string; 
  categoria: string;
  subcategoria?: string; 
  descripcion?: string;
  variedades?: Variedad[];
  sin_stock?: boolean;
}

interface ItemCarrito { 
  producto: Producto; 
  cantidad: number;
  variedad?: Variedad | null; // Guardar qué variedad se eligió
}

export default function DistribuidoraIndiaMendoza() {
  const colorPrincipal = "#000000"; 

  // --- ESTADOS DE ENVÍO Y COMPRA ---
  const [metodoEnvio, setMetodoEnvio] = useState('retiro'); 
  const [direccion, setDireccion] = useState('');

  // --- ESTADOS DE NAVEGACIÓN ---
  const [vista, setVista] = useState<'inicio' | 'catalogo' | 'nosotros' | 'contacto'>('inicio');

  // --- ESTADOS DE PRODUCTOS Y CARRITO ---
  const [productosBase, setProductosBase] = useState<Producto[]>([]);
  const [categoriaActiva, setCategoriaActiva] = useState<string>('todos');
  const [busquedaTermino, setBusquedaTermino] = useState('');
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [mostrarCarrito, setMostrarCarrito] = useState(false);
  const [notificacion, setNotificacion] = useState<string | null>(null);
  const [paginaActual, setPaginaActual] = useState(1);
  const productosPorPagina = 8;

  // --- ESTADO DEL SLIDER DE IMÁGENES DE FONDO ---
  const [imagenFondoIndex, setImagenFondoIndex] = useState(0);
  const imagenesFondo = useMemo(() => [
    '/imagenes/banner.webp',
    '/imagenes/aromanza.webp',
    '/imagenes/sagrada-madre.webp',
    '/imagenes/iluminarte.webp',
    '/imagenes/bazar.webp'
  ], []);

  // Efecto para cambiar la imagen de fondo cada 5 segundos
  useEffect(() => {
    if (vista === 'inicio') {
      const intervalo = setInterval(() => {
        setImagenFondoIndex((prev) => (prev + 1) % imagenesFondo.length);
      }, 5000); // 5000ms = 5 segundos
      return () => clearInterval(intervalo);
    }
  }, [vista, imagenesFondo.length]);

  // RECUPERAR RESPALDO DEL CARRITO SI DEVUELVE MERCADO PAGO
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const status = params.get('status') || params.get('collection_status');
      if (status === 'approved') {
        const respaldo = localStorage.getItem('carrito_respaldo');
        if (respaldo) {
          setCarrito(JSON.parse(respaldo));
          localStorage.removeItem('carrito_respaldo');
        }
      }
    }
  }, []);

  // RESTAURAR CARRITO PERSISTIDO AL CARGAR LA PAGINA
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const guardado = localStorage.getItem('carrito_local');
      if (!guardado) return;
      const items = JSON.parse(guardado);
      if (Array.isArray(items)) {
        // setTimeout: evita mismatch de hidratación y cascading renders en el cuerpo del effect
        const id = setTimeout(() => setCarrito(items), 0);
        return () => clearTimeout(id);
      }
    } catch (err) {
      console.error('Error restaurando carrito:', err);
    }
  }, []);

  // PERSISTIR EL CARRITO EN LOCALSTORAGE (sobrevive a recargar/cerrar navegador)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('carrito_local', JSON.stringify(carrito));
    }
  }, [carrito]);

  // --- TRAER STOCK DE SUPABASE ---
  const cargarProductosNube = async () => {
    try {
      const { data, error } = await supabase
        .from('stock')
        .select('*')
        .order('nombre', { ascending: true });
        
      if (error) {
        console.error("Detalle exacto de Supabase:", JSON.stringify(error, null, 2));
        return;
      }
      
      if (data) {
        const mapeados = data.map((item: any) => ({
          id: Number(item.id),
          nombre: item.nombre,
          precio: Number(item.precio_mayorista || 0),
          img: item.imagen_url || `https://picsum.photos/seed/${item.id}/300/300`,
          categoria: String(item.categoria || 'general').toLowerCase().trim(),
          subcategoria: item.subcategoria ? String(item.subcategoria).toLowerCase().trim() : undefined,
          descripcion: item.descripcion || 'Producto directo importado de la India.',
          variedades: Array.isArray(item.variedades) ? item.variedades : [],
          sin_stock: Boolean(item.sin_stock)
        }));
        setProductosBase(mapeados);
      }
    } catch (err: any) { 
      console.error("Falla en la red o promesa:", JSON.stringify(err, null, 2)); 
    }
  };

  useEffect(() => { cargarProductosNube(); }, []);

  // --- FILTRADO Y PAGINACIÓN ---
  const productosFiltrados = useMemo(() => {
    return productosBase.filter(p => {
      const pasaCategoria = categoriaActiva === 'todos' || p.categoria === categoriaActiva;
      return pasaCategoria && p.nombre.toLowerCase().includes(busquedaTermino.toLowerCase().trim());
    });
  }, [productosBase, categoriaActiva, busquedaTermino]);

  useEffect(() => { setPaginaActual(1); }, [categoriaActiva, busquedaTermino]);

  const productosPaginados = useMemo(() => {
    const inicio = (paginaActual - 1) * productosPorPagina;
    return productosFiltrados.slice(inicio, inicio + productosPorPagina);
  }, [productosFiltrados, paginaActual]);

  const totalPaginas = Math.ceil(productosFiltrados.length / productosPorPagina);

  const novedadesMarquee = useMemo(() => {
    if (productosBase.length === 0) return [];
    const topNovedades = productosBase.slice(0, 10);
    return [...topNovedades, ...topNovedades, ...topNovedades]; 
  }, [productosBase]);

  // --- MANEJO DEL CARRITO (Actualizado para variedades y cantidad) ---
  const agregarAlCarrito = (p: Producto | any, cantidad: number = 1, variedad?: Variedad | null) => {
    // Normalizar el producto para asegurar que id es número
    const producto: Producto = {
      ...p,
      id: typeof p.id === 'string' ? parseInt(p.id, 10) : p.id
    };

    setCarrito(prev => {
      // Buscar si ya existe el mismo producto Y la misma variedad
      const index = prev.findIndex(item => 
        item.producto.id === producto.id && 
        item.variedad?.id === variedad?.id
      );

      if (index >= 0) {
        const nuevoCarrito = [...prev];
        nuevoCarrito[index].cantidad += cantidad;
        return nuevoCarrito;
      } else {
        return [...prev, { producto, cantidad, variedad }];
      }
    });
    setNotificacion("¡Producto agregado al pedido con éxito!");
  };

  // Establece (no acumula) la cantidad exacta de un producto/variedad en el carrito
  const setCantidadEnCarrito = (p: Omit<Producto, 'id'> & { id: number | string }, cantidad: number, variedad?: Variedad | null) => {
    const producto: Producto = {
      ...p,
      id: typeof p.id === 'string' ? parseInt(p.id, 10) : p.id
    };

    setCarrito(prev => {
      const index = prev.findIndex(item => 
        item.producto.id === producto.id && 
        item.variedad?.id === variedad?.id
      );

      if (index >= 0) {
        const nuevoCarrito = [...prev];
        nuevoCarrito[index].cantidad = cantidad;
        return nuevoCarrito;
      } else {
        return [...prev, { producto, cantidad, variedad }];
      }
    });
    setNotificacion("¡Cantidad actualizada en el pedido!");
  };

  useEffect(() => {
    if (notificacion) {
      const timer = setTimeout(() => setNotificacion(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [notificacion]);

  const modificarCantidad = (id: string | number, delta: number, variedadId?: string) => {
    const numId = typeof id === 'string' ? parseInt(id, 10) : id;
    setCarrito(prev => prev.map(item => {
      const matchProducto = item.producto.id === numId;
      const matchVariedad = variedadId !== undefined ? item.variedad?.id === variedadId : true;
      if (matchProducto && matchVariedad) {
        return { ...item, cantidad: item.cantidad + delta };
      }
      return item;
    }).filter(item => item.cantidad > 0));
  };

  const totalCarrito = carrito.reduce((acc, item) => acc + (item.producto.precio * item.cantidad), 0);
  const cantidadTotal = carrito.reduce((acc, item) => acc + item.cantidad, 0);

  // Mensaje de WhatsApp actualizado para incluir las variedades
  const finalizarCompraWhatsApp = () => {
    if (carrito.length === 0) return;
    
    let mensaje = `✨ *NUEVO PEDIDO - DISTRIBUIDORA INDIA MENDOZA* ✨\n\n`;
    
    carrito.forEach(item => { 
      const nombreVariedad = item.variedad ? ` (${item.variedad.nombre})` : '';
      mensaje += `- ${item.cantidad}x ${item.producto.nombre}${nombreVariedad} ($${(item.producto.precio * item.cantidad).toLocaleString('es-AR')})\n`; 
    });
    
    mensaje += `\n*Total estimado: $${totalCarrito.toLocaleString('es-AR')}*\n\n`;
    
    if (metodoEnvio === 'envio') {
      mensaje += `📦 *Método:* Envío a domicilio\n`;
      mensaje += `📍 *Dirección:* ${direccion || 'No especificada'}\n\n`;
    } else {
      mensaje += `🛍️ *Método:* Retiro por el depósito/local\n\n`;
    }
    
    mensaje += `¿Me confirman stock total y medios de pago por favor?`;
    
    window.open(`https://wa.me/5492614603074?text=${encodeURIComponent(mensaje)}`, '_blank');
  };

  return (
    <div style={{ position: 'relative', minHeight: '100vh', backgroundColor: '#ffffff', color: '#1f2937', fontFamily: 'sans-serif', overflowX: 'hidden' }}>
      
      <style>{`
        @keyframes scrollLeft {
          0% { transform: translateX(0); }
          100% { transform: translateX(-33.33%); }
        }
        .novedades-marquee {
          display: flex;
          width: max-content;
          animation: scrollLeft 45s linear infinite;
        }
        .novedades-marquee:hover {
          animation-play-state: paused;
        }
        .marquee-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 0 30px;
          cursor: pointer;
          transition: opacity 0.3s ease;
        }
        .marquee-item:hover {
          opacity: 0.7;
        }
        .notificacion-toast {
          position: fixed;
          top: 100px;
          right: 25px;
          background-color: #ffffff;
          border-radius: 16px;
          padding: 14px 24px;
          color: #1f2937;
          display: flex;
          align-items: center;
          gap: 12px;
          z-index: 5000;
          box-shadow: 0 10px 30px rgba(217, 119, 6, 0.2);
          font-weight: 700;
          font-size: 0.95rem;
          max-width: calc(100vw - 40px);
        }
        @media (max-width: 600px) {
          .notificacion-toast {
            left: 16px;
            right: 16px;
            top: 96px;
            justify-content: center;
            text-align: center;
            padding: 12px 16px;
            font-size: 0.85rem;
          }
        }
      `}</style>

      <div style={{ position: 'relative', zIndex: 1 }}>
        <Navbar 
          vista={vista} 
          setVista={setVista} 
          cantidadTotal={cantidadTotal} 
          setMostrarCarrito={setMostrarCarrito} 
          azulModerno={colorPrincipal} 
        />
        
        <div style={{ paddingTop: '80px' }}>
          
          {novedadesMarquee.length > 0 && (
            <div style={{ 
              backgroundColor: '#fffbeb', 
              borderBottom: `1px solid ${colorPrincipal}30`, 
              padding: '10px 0',
              overflow: 'hidden',
              display: 'flex',
              whiteSpace: 'nowrap',
              boxShadow: 'inset 0 -2px 10px rgba(0,0,0,0.02)'
            }}>
              <div className="novedades-marquee">
                {novedadesMarquee.map((p, index) => (
                  <div 
                    key={`marquee-${p.id}-${index}`} 
                    className="marquee-item"
                    onClick={() => { setVista('catalogo'); setBusquedaTermino(p.nombre); }}
                  >
                    <span style={{ color: colorPrincipal, fontSize: '0.8rem' }}><FaStar /></span>
                    <img src={p.img} alt={p.nombre} style={{ width: '36px', height: '36px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #e5e7eb' }} />
                    <span style={{ fontSize: '0.9rem', fontWeight: '700', color: '#374151' }}>
                      {p.nombre} <span style={{ color: colorPrincipal }}>${p.precio.toLocaleString('es-AR')}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {vista === 'inicio' && (
            <div>
              {/* 🌟 NUEVA SECCIÓN HERO CON SLIDER DE FONDO 🌟 */}
              <section style={{ 
                position: 'relative',
                padding: '120px 5% 120px 5%', 
                textAlign: 'center',
                overflow: 'hidden',
                minHeight: '600px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                
                {/* Carrusel de Imágenes de Fondo */}
                {imagenesFondo.map((img, index) => (
                  <img
                    key={img}
                    src={img}
                    alt={`Fondo ${index}`}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      opacity: imagenFondoIndex === index ? 1 : 0,
                      transition: 'opacity 1.5s ease-in-out',
                      zIndex: -2
                    }}
                  />
                ))}

                {/* Capa oscura superpuesta para asegurar legibilidad */}
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  backgroundColor: 'rgba(0, 0, 0, 0.55)',
                  zIndex: -1
                }}></div>

                {/* Contenido Principal */}
                <div style={{ position: 'relative', zIndex: 1, maxWidth: '900px', margin: '0 auto' }}>
                  <span style={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.15)', 
                    color: '#ffffff', 
                    padding: '8px 20px', 
                    borderRadius: '30px', 
                    fontSize: '0.9rem', 
                    fontWeight: '800', 
                    textTransform: 'uppercase',
                    letterSpacing: '3px',
                    display: 'inline-block',
                    marginBottom: '25px',
                    border: `1px solid rgba(255, 255, 255, 0.4)`,
                    backdropFilter: 'blur(4px)'
                  }}>
                    Descubrí Nuestros Productos
                  </span>
                  
                  <h1 style={{ 
                    fontSize: 'clamp(2.5rem, 6vw, 4.2rem)', 
                    fontWeight: '900', 
                    lineHeight: 1.1, 
                    marginBottom: '20px', 
                    color: '#ffffff',
                    textShadow: '0 4px 15px rgba(0,0,0,0.5)'
                  }}>
                    Toda la India en <span style={{ color: '#f3f3f2' }}>Mendoza</span>
                  </h1>
                  
                  <p style={{ 
                    fontSize: 'clamp(1.1rem, 2.5vw, 1.3rem)', 
                    color: '#f3f4f6', 
                    marginBottom: '45px', 
                    lineHeight: 1.6,
                    textShadow: '0 2px 10px rgba(0,0,0,0.5)'
                  }}>
                    Mayoristas y Minoristas. El catálogo más completo de Aromanza, Sagrada Madre e Iluminarte con envíos a todo Cuyo y el país.
                  </p>
                  
                  <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <button 
                      onClick={() => setVista('catalogo')}
                      style={{
                        backgroundColor: '#fbbf24', // Amarillo cálido para resaltar
                        color: '#000',
                        border: 'none',
                        padding: '18px 40px',
                        borderRadius: '35px',
                        fontSize: '1.05rem',
                        fontWeight: '900',
                        cursor: 'pointer',
                        boxShadow: `0 10px 25px rgba(251, 191, 36, 0.4)`,
                        transition: 'transform 0.2s',
                        textTransform: 'uppercase'
                      }}
                    >
                      Ver Catálogo Completo
                    </button>
                    <a 
                      href="https://wa.me/2616408145?text=Hola!%20Quiero%20consultar%20por%20el%20catálogo%20mayorista"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        backgroundColor: 'transparent',
                        color: '#ffffff',
                        border: `2px solid #ffffff`,
                        padding: '18px 40px',
                        borderRadius: '35px',
                        fontSize: '1.05rem',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        textDecoration: 'none',
                        display: 'inline-block',
                        transition: 'all 0.3s',
                        textTransform: 'uppercase'
                      }}
                      onMouseOver={(e) => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.1)'; }}
                      onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      Consulta Mayorista
                    </a>
                  </div>
                </div>
              </section>

              <section style={{ padding: '70px 5%', maxWidth: '1200px', margin: '0 auto' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '25px' }}>
                  <div style={{ background: '#ffffff', padding: '35px 25px', borderRadius: '20px', border: '1px solid #f3f4f6', textAlign: 'center', boxShadow: '0 10px 30px -5px rgba(0,0,0,0.05)' }}>
                    <FaTruck size={36} color={colorPrincipal} style={{ marginBottom: '20px' }} />
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '10px', color: '#1f2937', fontWeight: '800' }}>Envíos a Todo el País</h3>
                    <p style={{ fontSize: '0.95rem', color: '#6b7280' }}>Despachos seguros desde Mendoza hacia toda la región.</p>
                  </div>
                  <div style={{ background: '#ffffff', padding: '35px 25px', borderRadius: '20px', border: '1px solid #f3f4f6', textAlign: 'center', boxShadow: '0 10px 30px -5px rgba(0,0,0,0.05)' }}>
                    <FaPercent size={36} color={colorPrincipal} style={{ marginBottom: '20px' }} />
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '10px', color: '#1f2937', fontWeight: '800' }}>Venta Mayorista</h3>
                    <p style={{ fontSize: '0.95rem', color: '#6b7280' }}>Precios especiales para comercios, revendedores y feriantes.</p>
                  </div>
                  <div style={{ background: '#ffffff', padding: '35px 25px', borderRadius: '20px', border: '1px solid #f3f4f6', textAlign: 'center', boxShadow: '0 10px 30px -5px rgba(0,0,0,0.05)' }}>
                    <FaShieldAlt size={36} color={colorPrincipal} style={{ marginBottom: '20px' }} />
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '10px', color: '#1f2937', fontWeight: '800' }}>Calidad Original</h3>
                    <p style={{ fontSize: '0.95rem', color: '#6b7280' }}>Seleccionamos personalmente cada artículo importado.</p>
                  </div>
                </div>
              </section>
            </div>
          )}

          {vista === 'catalogo' && (
            <CatalogoView 
              cantidadTotal={cantidadTotal} 
              setMostrarCarrito={setMostrarCarrito} 
              productosFiltrados={productosFiltrados} 
              productosPaginados={productosPaginados} 
              busquedaTermino={busquedaTermino} 
              setBusquedaTermino={setBusquedaTermino} 
              categoriaActiva={categoriaActiva} 
              setCategoriaActiva={setCategoriaActiva} 
              paginaActual={paginaActual} 
              setPaginaActual={setPaginaActual} 
              totalPaginas={totalPaginas} 
              agregarAlCarrito={agregarAlCarrito} 
              azulModerno={colorPrincipal} 
              carrito={carrito} 
              setCantidadEnCarrito={setCantidadEnCarrito} 
            />
          )}

          {vista === 'nosotros' && (
            <NosotrosView azulModerno={colorPrincipal} />
          )}

          {vista === 'contacto' && (
            <ContactoView azulModerno={colorPrincipal} />
          )}

          <section style={{ padding: '40px 5%', maxWidth: '1200px', margin: '0 auto', marginBottom: '60px' }}>
            <div style={{ backgroundColor: '#f9fafb', borderRadius: '35px', padding: 'clamp(20px, 5vw, 40px)', border: '1px solid #e5e7eb', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '30px', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.3rem)', fontWeight: '900', marginBottom: '20px', color: '#111827' }}>
                  Visítanos en <span style={{ color: colorPrincipal }}>Mendoza</span>
                </h2>
                <p style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '15px 0', fontSize: '1.05rem', color: '#4b5563' }}>
                  <FaMapMarkerAlt color={colorPrincipal} size={20} /> Catamarca 44, Ciudad, Mendoza
                </p>
                <p style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '15px 0', fontSize: '1.05rem', color: '#4b5563' }}>
                  <FaClock color={colorPrincipal} size={20} /> Lunes a Viernes: 09:00 a 19:00 hs
                </p>
                <p style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '15px 0', fontSize: '1.05rem', color: '#4b5563' }}>
                  <FaPhoneAlt color={colorPrincipal} size={20} /> Atención comercial personalizada
                </p>
              </div>
              <div style={{ height: '300px', borderRadius: '25px', overflow: 'hidden', border: '1px solid #e5e7eb', boxShadow: '0 4px 15px rgba(0,0,0,0.05)' }}>
                <iframe src="https://maps.google.com/maps?q=Catamarca%2044,%20Mendoza&t=&z=15&ie=UTF8&iwloc=&output=embed" width="100%" height="100%" style={{ border: 0 }} allowFullScreen={true} loading="lazy" title="Ubicación Distribuidora India"></iframe>
              </div>
            </div>
          </section>

          <WhatsAppChat />
          <footer style={{ textAlign: 'center', padding: '40px 5%', color: '#9ca3af', fontSize: '0.85rem', borderTop: '1px solid #f3f4f6' }}>
            © 2026 Distribuidora de Productos de la India - Mendoza, Argentina. Todos los derechos reservados.
          </footer>
        </div>
      </div>

      {mostrarCarrito && (
        <CartSidebar 
          carrito={carrito} 
          setMostrarCarrito={setMostrarCarrito} 
          modificarCantidad={modificarCantidad} 
          totalCarrito={totalCarrito} 
          finalizarCompraWhatsApp={finalizarCompraWhatsApp} 
          azulModerno={colorPrincipal} 
          metodoEnvio={metodoEnvio}
          setMetodoEnvio={setMetodoEnvio}
          direccion={direccion}
          setDireccion={setDireccion}
          vaciarCarrito={() => setCarrito([])}
        />
      )}

      {notificacion && (
        <div className="notificacion-toast" style={{ border: `1px solid ${colorPrincipal}` }}>
          <FaCheckCircle color="#10b981" size={20} /> {notificacion}
        </div>
      )}
    </div>
  );
}