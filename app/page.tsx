"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import WhatsAppChat from '../components/WhatsAppChat';
import { FaCheckCircle, FaMapMarkerAlt, FaPhoneAlt, FaClock, FaTruck, FaShieldAlt, FaPercent, FaStar } from 'react-icons/fa';

// Importación de componentes modulares adaptados
import Navbar from '../components/Navbar';
import CatalogoView from '../components/CatalogoView';
import CartSidebar from '../components/CartSidebar';
import CerrarVenta from '../components/cerrarventa';

interface Producto { 
  id: number; 
  nombre: string; 
  precio: number; 
  img: string; 
  categoria: string; 
  descripcion?: string;
}

interface ItemCarrito { 
  producto: Producto; 
  cantidad: number; 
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

  // --- TRAER STOCK DE SUPABASE ---
  const cargarProductosNube = async () => {
    try {
      // SE ELIMINÓ EL FILTRO .gt('cantidad', 0) QUE CAUSABA EL ERROR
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
          id: item.id,
          nombre: item.nombre,
          // TOMA EXCLUSIVAMENTE EL PRECIO MAYORISTA
          precio: Number(item.precio_mayorista || 0), 
          img: item.imagen_url || `https://picsum.photos/seed/${item.id}/300/300`,
          categoria: String(item.categoria || 'general').toLowerCase().trim(),
          descripcion: item.descripcion || 'Producto directo importado de la India.'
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

  // Seleccionamos algunos productos al azar (o los últimos) para la barra de novedades
  const novedadesMarquee = useMemo(() => {
    if (productosBase.length === 0) return [];
    const topNovedades = productosBase.slice(0, 10);
    return [...topNovedades, ...topNovedades, ...topNovedades]; 
  }, [productosBase]);

  // --- MANEJO DEL CARRITO ---
  const agregarAlCarrito = (producto: Producto) => {
    setCarrito(prev => {
      const existe = prev.find(item => item.producto.id === producto.id);
      return existe ? prev.map(item => item.producto.id === producto.id ? { ...item, cantidad: item.cantidad + 1 } : item) : [...prev, { producto, cantidad: 1 }];
    });
    setNotificacion("¡Producto agregado al pedido con éxito!");
  };

  useEffect(() => {
    if (notificacion) {
      const timer = setTimeout(() => setNotificacion(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [notificacion]);

  const modificarCantidad = (id: number, delta: number) => {
    setCarrito(prev => prev.map(item => item.producto.id === id ? { ...item, cantidad: item.cantidad + delta } : item).filter(item => item.cantidad > 0));
  };

  const totalCarrito = carrito.reduce((acc, item) => acc + (item.producto.precio * item.cantidad), 0);
  const cantidadTotal = carrito.reduce((acc, item) => acc + item.cantidad, 0);

  const finalizarCompraWhatsApp = () => {
    if (carrito.length === 0) return;
    
    let mensaje = `✨ *NUEVO PEDIDO - DISTRIBUIDORA INDIA MENDOZA* ✨\n\n`;
    
    carrito.forEach(item => { 
      mensaje += `- ${item.cantidad}x ${item.producto.nombre} ($${(item.producto.precio * item.cantidad).toLocaleString('es-AR')})\n`; 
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

  const estiloTab = (idTab: string) => {
    const esActivo = categoriaActiva === idTab;
    return {
      padding: '10px 24px', 
      borderRadius: '30px', 
      border: `1px solid ${esActivo ? colorPrincipal : '#e5e7eb'}`,
      backgroundColor: esActivo ? colorPrincipal : '#ffffff', 
      color: esActivo ? '#fff' : '#4b5563', 
      fontWeight: 'bold' as const, 
      cursor: 'pointer', 
      fontSize: '0.85rem',
      textTransform: 'uppercase' as const, 
      letterSpacing: '1px', 
      transition: 'all 0.3s ease', 
      boxShadow: esActivo ? `0 4px 15px ${colorPrincipal}40` : '0 2px 5px rgba(0,0,0,0.05)'
    };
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

          {vista === 'inicio' ? (
            <div>
              <section style={{ 
                padding: '80px 5% 70px 5%', 
                background: 'linear-gradient(135deg, #fdfbf7 0%, #f3f0e7 100%)',
                borderBottom: '1px solid #eaeaea',
                textAlign: 'center'
              }}>
                <div style={{ maxWidth: '900px', margin: '0 auto' }}>
                  <span style={{ 
                    backgroundColor: `${colorPrincipal}15`, 
                    color: colorPrincipal, 
                    padding: '6px 16px', 
                    borderRadius: '20px', 
                    fontSize: '0.85rem', 
                    fontWeight: '800', 
                    textTransform: 'uppercase',
                    letterSpacing: '2px',
                    display: 'inline-block',
                    marginBottom: '25px',
                    border: `1px solid ${colorPrincipal}40`
                  }}>
                    Importación Directa en Mendoza
                  </span>
                  <h1 style={{ fontSize: 'clamp(2.2rem, 5vw, 3.8rem)', fontWeight: '900', lineHeight: 1.1, marginBottom: '20px', color: '#111827' }}>
                    Esencia, Arte y Tradición de la <span style={{ color: colorPrincipal }}>India</span>
                  </h1>
                  <p style={{ fontSize: 'clamp(1rem, 2vw, 1.2rem)', color: '#4b5563', marginBottom: '45px', lineHeight: 1.6 }}>
                    Proveedores mayoristas y minoristas. Catálogo exclusivo de productos seleccionados en origen: decoración, aromaterapia, indumentaria y mucho más. Envíos a todo Cuyo.
                  </p>
                  <div style={{ display: 'flex', gap: '15px', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <button 
                      onClick={() => setVista('catalogo')}
                      style={{
                        backgroundColor: colorPrincipal,
                        color: '#fff',
                        border: 'none',
                        padding: '16px 36px',
                        borderRadius: '35px',
                        fontSize: '1rem',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        boxShadow: `0 10px 25px ${colorPrincipal}40`,
                        transition: 'transform 0.2s'
                      }}
                    >
                      Ver Catálogo Completo
                    </button>
                    <a 
                      href="https://wa.me/5492614603074?text=Hola!%20Quiero%20consultar%20por%20el%20catálogo%20mayorista"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        backgroundColor: '#fff',
                        color: colorPrincipal,
                        border: `2px solid ${colorPrincipal}`,
                        padding: '16px 36px',
                        borderRadius: '35px',
                        fontSize: '1rem',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        textDecoration: 'none',
                        display: 'inline-block',
                        boxShadow: '0 5px 15px rgba(0,0,0,0.05)'
                      }}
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
          ) : (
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
              estiloTab={estiloTab} 
            />
          )}

          <section style={{ padding: '40px 5%', maxWidth: '1200px', margin: '0 auto', marginBottom: '60px' }}>
            <div style={{ backgroundColor: '#f9fafb', borderRadius: '35px', padding: 'clamp(20px, 5vw, 40px)', border: '1px solid #e5e7eb', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '30px', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.3rem)', fontWeight: '900', marginBottom: '20px', color: '#111827' }}>
                  Visítanos en <span style={{ color: colorPrincipal }}>Mendoza</span>
                </h2>
                <p style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '15px 0', fontSize: '1.05rem', color: '#4b5563' }}>
                  <FaMapMarkerAlt color={colorPrincipal} size={20} /> Salta 1161, Ciudad, Mendoza
                </p>
                <p style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '15px 0', fontSize: '1.05rem', color: '#4b5563' }}>
                  <FaClock color={colorPrincipal} size={20} /> Lunes a Viernes: 09:00 a 18:00 hs
                </p>
                <p style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '15px 0', fontSize: '1.05rem', color: '#4b5563' }}>
                  <FaPhoneAlt color={colorPrincipal} size={20} /> Atención comercial personalizada
                </p>
              </div>
              <div style={{ height: '300px', borderRadius: '25px', overflow: 'hidden', border: '1px solid #e5e7eb', boxShadow: '0 4px 15px rgba(0,0,0,0.05)' }}>
                <iframe src="https://maps.google.com/maps?q=Salta%201161,%20Mendoza&t=&z=15&ie=UTF8&iwloc=&output=embed" width="100%" height="100%" style={{ border: 0 }} allowFullScreen={true} loading="lazy" title="Ubicación Distribuidora India"></iframe>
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
        />
      )}

      <CerrarVenta 
        carrito={carrito}
        azulModerno={colorPrincipal}
        metodoEnvio={metodoEnvio}
        setMetodoEnvio={setMetodoEnvio}
        direccion={direccion}
        setDireccion={setDireccion}
      />

      {notificacion && (
        <div style={{ position: 'fixed', top: '100px', right: '25px', backgroundColor: '#ffffff', border: `1px solid ${colorPrincipal}`, borderRadius: '16px', padding: '14px 24px', color: '#1f2937', display: 'flex', alignItems: 'center', gap: '12px', zIndex: 5000, boxShadow: `0 10px 30px rgba(217, 119, 6, 0.2)`, fontWeight: '700', fontSize: '0.95rem' }}>
          <FaCheckCircle color="#10b981" size={20} /> {notificacion}
        </div>
      )}
    </div>
  );
}