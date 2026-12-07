"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { normalizarUrlImagen } from '../lib/imagenes';
import WhatsAppChat from '../components/WhatsAppChat';
import {
  FaCheckCircle,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaClock,
  FaTruck,
  FaShieldAlt,
  FaPercent,
  FaStar,
  FaShoppingCart,
  FaArrowRight,
  FaWhatsapp,
  FaAward,
  FaBoxOpen,
  FaVolumeUp,
  FaLightbulb,
  FaSprayCan
} from 'react-icons/fa';

// Importación de componentes modulares adaptados
import Navbar from '../components/Navbar';
import CatalogoView, { type DestinoCatalogo } from '../components/CatalogoView';
import CartSidebar from '../components/CartSidebar';
import PerfilClienteModal from '../components/PerfilClienteModal';
import { aplicarOferta, calcularPrecio, esMayorista as esClienteMayorista, type ClienteWeb } from '../lib/precios';
import NosotrosView from '../components/NosotrosVIew';
import ContactoView from '../components/ContactoView';

// 1. INTERFACES (Compatibles con CatalogoView)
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
  precioMinorista?: number;
  precioMayorista?: number;
  precioOferta?: number | null;
  img: string;
  categoria: string;
  subcategoria?: string;
  subsubcategoria?: string;
  descripcion?: string;
  variedades?: Variedad[];
  sin_stock?: boolean;
  esDemo?: boolean;
}

interface ItemCarrito {
  producto: Producto;
  cantidad: number;
  variedad?: Variedad | null;
}

interface CategoriaBD {
  id: string | number;
  label?: string | null;
  nombre?: string | null;
  imagen_url?: string | null;
  orden?: number | null;
  es_principal?: boolean | null;
  visible_web?: boolean | null;
}

interface BrandingConfig {
  tema_activo: string | null;
  mensaje_tema: string;
  color_primario: string;
  color_secundario: string;
  imagen_fondo: string | null;
  imagen_banner: string | null;
}

interface ItemPortada {
  id: number;
  tipo: string;
  orden: number;
  stock_id: number | null;
  imagen_url: string | null;
  precio_oferta: number | null;
  titulo: string | null;
  activo: boolean;
}

const DURACION_TRANSICION_FONDO = 2000;

const normalizarCategoria = (valor: unknown) => String(valor ?? '').trim().toLowerCase();

const formatearCategoria = (valor: string) =>
  valor
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (letra) => letra.toUpperCase());

// Selecciona imagen de respaldo acorde a la temática de cada categoría
const obtenerImagenFallbackCategoria = (idCategoria: string, esPrincipal = false) => {
  if (/audio|sonido|parlante|stereo|estereo|led|cree|luz|luces|iluminacion|optica/.test(idCategoria)) {
    return '/imagenes/cat-audio-led.jpg';
  }
  return esPrincipal ? '/imagenes/cat-pulido.jpg' : '/imagenes/cat-lavado.jpg';
};

// Emblema vectorial fiel al logo de AUTO ZONE DISTRIBUIDORES
function AutoZoneLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const width = size === 'sm' ? 190 : size === 'lg' ? 310 : 250;
  return (
    <svg
      width={width}
      viewBox="0 0 420 145"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="AUTO ZONE Distribuidores"
      style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
    >
      <defs>
        <linearGradient id="az-silver" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#E5E7EB" />
          <stop offset="100%" stopColor="#9CA3AF" />
        </linearGradient>
        <linearGradient id="az-red" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#EF4444" />
        </linearGradient>
      </defs>

      {/* Silueta aerodinámica superior */}
      <path
        d="M52 54 C98 22, 168 18, 232 39 C205 33, 152 29, 108 48 L295 45 C326 45, 355 52, 372 60 C342 53, 304 52, 265 53 L52 54 Z"
        fill="url(#az-silver)"
      />
      {/* Trazo dinámico rojo inferior */}
      <path
        d="M46 57 C68 69, 118 71, 168 67 C124 77, 66 80, 48 64 Z"
        fill="url(#az-red)"
      />

      {/* Texto principal AUTO ZONE */}
      <text
        x="210"
        y="106"
        textAnchor="middle"
        fill="url(#az-silver)"
        fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="50"
        letterSpacing="2"
      >
        AUTO ZONE
      </text>

      {/* Barra roja + DISTRIBUIDORES */}
      <rect x="52" y="121" width="112" height="5" rx="2.5" fill="url(#az-red)" />
      <text
        x="178"
        y="129"
        fill="#EF4444"
        fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
        fontWeight="700"
        fontSize="17"
        letterSpacing="4.5"
      >
        DISTRIBUIDORES
      </text>
    </svg>
  );
}

export default function AutoZoneMendoza() {
  // --- ESTADOS DE ENVÍO Y COMPRA ---
  const [metodoEnvio, setMetodoEnvio] = useState('retiro');
  const [direccion, setDireccion] = useState('');

  // --- ESTADOS DE NAVEGACIÓN ---
  const [vista, setVista] = useState<'inicio' | 'catalogo' | 'nosotros' | 'contacto'>('inicio');

  // --- ESTADOS DE PRODUCTOS Y CARRITO ---
  const [productosCrudos, setProductosCrudos] = useState<Producto[]>([]);
  const [categoriasBase, setCategoriasBase] = useState<CategoriaBD[]>([]);
  const [categoriasOcultas, setCategoriasOcultas] = useState<Set<string>>(new Set());
  const [cliente, setCliente] = useState<ClienteWeb | null>(null);
  const [mostrarPerfil, setMostrarPerfil] = useState(false);

  // Los precios se recalculan en el navegador según la cuenta logueada.
  const mayorista = esClienteMayorista(cliente);
  const productosBase = useMemo(
    () =>
      productosCrudos.map((producto) => ({
        ...producto,
        precio: calcularPrecio(
          {
            precioMinorista: producto.precioMinorista,
            precioMayorista: producto.precioMayorista,
          },
          cliente
        ),
      })),
    [productosCrudos, cliente]
  );
  const [branding, setBranding] = useState<BrandingConfig>({
    tema_activo: null,
    mensaje_tema: '',
    color_primario: '#DC2626',
    color_secundario: '#09090B',
    imagen_fondo: null,
    imagen_banner: null
  });

  // Rojo AUTO ZONE por defecto (o color temático activo desde Supabase)
  const colorPrincipal = branding.tema_activo ? branding.color_primario : '#DC2626';

  const [categoriaActiva, setCategoriaActiva] = useState<string>('todos');
  const [busquedaTermino, setBusquedaTermino] = useState('');
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [mostrarCarrito, setMostrarCarrito] = useState(false);
  const [notificacion, setNotificacion] = useState<string | null>(null);
  const [paginaActual, setPaginaActual] = useState(1);
  const [destinoCatalogo, setDestinoCatalogo] = useState<DestinoCatalogo | null>(null);
  const productosPorPagina = 8;

  // --- ESTADO DE LA PORTADA CONFIGURADA DESDE EL SISTEMA ---
  const [filasNovedades, setFilasNovedades] = useState<ItemPortada[]>([]);
  const [filasOfertas, setFilasOfertas] = useState<ItemPortada[]>([]);
  const [bannersHero, setBannersHero] = useState<string[]>([]);
  const [portadaResuelta, setPortadaResuelta] = useState(false);
  const [galeriaIniciada, setGaleriaIniciada] = useState(false);

  // --- ESTADO DEL SLIDER DE IMÁGENES DE FONDO ---
  const [imagenFondoIndex, setImagenFondoIndex] = useState(0);
  const [imagenFondoPrevia, setImagenFondoPrevia] = useState<number | null>(null);
  const imagenFondoIndexRef = useRef(0);
  imagenFondoIndexRef.current = imagenFondoIndex;

  useEffect(() => {
    const alTope = () => {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
      window.scrollTo(0, 0);
    };
    alTope();
    const timers = [300, 1000, 1600, 2400].map((ms) => setTimeout(alTope, ms));
    return () => timers.forEach(clearTimeout);
  }, []);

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

  // RESTAURAR CARRITO PERSISTIDO AL CARGAR LA PÁGINA
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const guardado = localStorage.getItem('carrito_local');
      if (!guardado) return;
      const items = JSON.parse(guardado);
      if (Array.isArray(items)) {
        const id = setTimeout(() => setCarrito(items), 0);
        return () => clearTimeout(id);
      }
    } catch (err) {
      console.error('Error restaurando carrito:', err);
    }
  }, []);

  // PERSISTIR EL CARRITO EN LOCALSTORAGE
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('carrito_local', JSON.stringify(carrito));
    }
  }, [carrito]);

  // --- TRAER STOCK DE SUPABASE ---
  const cargarProductosNube = async () => {
    try {
      const [stockRes, categoriasRes, portadaRes, subsRes, subsubsRes, brandingRes] = await Promise.all([
        supabase.from('stock').select('*').order('nombre', { ascending: true }),
        supabase.from('categorias').select('*'),
        supabase.from('portada_web').select('*').eq('activo', true).order('orden', { ascending: true }),
        supabase.from('subcategorias').select('*'),
        supabase.from('subsubcategorias').select('*'),
        supabase.from('configuracion_web').select('*').eq('id', 'config').single()
      ]);

      const { data, error } = stockRes;
      const { data: categorias, error: categoriasError } = categoriasRes;
      const { data: portada, error: portadaError } = portadaRes;
      const { data: subs } = subsRes;
      const { data: subsubs } = subsubsRes;
      const { data: brandingData, error: brandingError } = brandingRes;

      if (!brandingError && brandingData) {
        setBranding({
          tema_activo: brandingData.tema_activo || null,
          mensaje_tema: brandingData.mensaje_tema || '',
          color_primario: brandingData.color_primario || '#DC2626',
          color_secundario: brandingData.color_secundario || '#09090B',
          imagen_fondo: brandingData.imagen_fondo || null,
          imagen_banner: brandingData.imagen_banner || null
        });
      }

      const catsOcultas = new Set(
        (categorias || [])
          .filter((c: any) => c?.visible_web === false)
          .map((c: any) => normalizarCategoria(c.id))
      );
      const clavesDeSub = (s: any) =>
        `${normalizarCategoria(s.categoria)}|${String(s.nombre ?? '').trim().toLowerCase()}`;
      const subsOcultas = new Set(
        (subs || []).filter((s: any) => s?.visible_web === false).map(clavesDeSub)
      );
      const subsubsOcultas = new Set(
        (subsubs || [])
          .filter((s: any) => s?.visible_web === false)
          .map(
            (s: any) =>
              `${normalizarCategoria(s.categoria)}|${String(s.subcategoria ?? '').trim().toLowerCase()}|${String(s.nombre ?? '').trim().toLowerCase()}`
          )
      );

      const ocultaEnWeb = (fila: any): boolean => {
        if (fila?.visible_web === false) return true;
        const cat = normalizarCategoria(fila?.categoria) || 'general';
        if (catsOcultas.has(cat)) return true;
        const sub = String(fila?.subcategoria ?? '').trim().toLowerCase();
        if (sub && subsOcultas.has(`${cat}|${sub}`)) return true;
        const subsub = String(fila?.subsubcategoria ?? '').trim().toLowerCase();
        if (subsub && subsubsOcultas.has(`${cat}|${sub}|${subsub}`)) return true;
        return false;
      };

      if (portadaError) {
        console.warn('Tabla portada_web no disponible, se usan valores por defecto:', portadaError.message);
        setFilasNovedades([]);
        setFilasOfertas([]);
        setBannersHero([]);
        setPortadaResuelta(true);
      } else if (portada) {
        const filas = portada as ItemPortada[];
        setFilasNovedades(filas.filter((f) => f.tipo === 'novedad'));
        setFilasOfertas(filas.filter((f) => f.tipo === 'oferta'));
        setBannersHero(
          portada
            .filter((f) => f.tipo === 'banner' && f.imagen_url)
            .map((f) => normalizarUrlImagen(f.imagen_url))
        );
        setPortadaResuelta(true);
      }

      if (categoriasError) {
        console.error('Error cargando categorías:', categoriasError);
      } else if (categorias) {
        setCategoriasBase(categorias as CategoriaBD[]);
        setCategoriasOcultas(
          new Set(
            categorias
              .filter((c: any) => c?.visible_web === false)
              .map((c: any) => normalizarCategoria(c.id))
          )
        );
      }

      if (error) {
        console.error('Detalle exacto de Supabase:', JSON.stringify(error, null, 2));
        return;
      }

      if (data) {
        const mapeados = data
          .filter((item: any) => !ocultaEnWeb(item))
          .map((item: any) => ({
            id: Number(item.id),
            nombre: item.nombre,
            // Guardamos ambos precios. `productosBase` calcula el efectivo
            // según si el visitante está logueado o no.
            precio: Number(item.precio_minorista || item.precio_mayorista || 0),
            precioMinorista: Number(item.precio_minorista || 0),
            precioMayorista: Number(item.precio_mayorista || 0),
            img:
              normalizarUrlImagen(item.imagen_url) ||
              obtenerImagenFallbackCategoria(String(item.categoria || '').toLowerCase().trim()),
            categoria: String(item.categoria || 'general').toLowerCase().trim(),
            subcategoria: item.subcategoria ? String(item.subcategoria).toLowerCase().trim() : undefined,
            subsubcategoria: item.subsubcategoria ? String(item.subsubcategoria).toLowerCase().trim() : undefined,
            descripcion: item.descripcion || 'Consulte variedades disponibles.',
            variedades: Array.isArray(item.variedades)
              ? item.variedades.map((v: any) => ({
                  ...v,
                  imagen_url: normalizarUrlImagen(v?.imagen_url)
                }))
              : [],
            sin_stock: Boolean(item.sin_stock)
          }));
        setProductosCrudos(mapeados);
      }
    } catch (err: any) {
      console.error('Falla en la red o promesa:', JSON.stringify(err, null, 2));
    }
  };

  useEffect(() => {
    cargarProductosNube();
  }, []);

  // --- SESIÓN DEL CLIENTE WEB (LOGIN CON GOOGLE) ---
  useEffect(() => {
    let cancelado = false;

    fetch('/api/auth/me', { cache: 'no-store' })
      .then((respuesta) => respuesta.json())
      .then((datos) => {
        if (cancelado) return;
        const cuenta = (datos?.cliente as ClienteWeb | null) || null;
        setCliente(cuenta);
        if (cuenta && !cuenta.perfil_completo) setMostrarPerfil(true);
      })
      .catch((error) => {
        console.error('No se pudo leer la sesión:', error);
      });

    return () => {
      cancelado = true;
    };
  }, []);

  // Avisos después de volver de Google.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const login = params.get('login');
    if (!login) return;

    const mensajes: Record<string, string> = {
      ok: '¡Sesión iniciada! Ya ves los precios mayoristas.',
      cancelado: 'Cancelaste el inicio de sesión con Google.',
      inactivo: 'Tu cuenta está desactivada. Contactá a la distribuidora.',
      config: 'El inicio de sesión con Google no está configurado.',
      error: 'No se pudo iniciar sesión con Google. Intentá nuevamente.'
    };
    if (mensajes[login]) setNotificacion(mensajes[login]);
    if (params.get('perfil') === '1') setMostrarPerfil(true);

    const url = new URL(window.location.href);
    url.searchParams.delete('login');
    url.searchParams.delete('perfil');
    window.history.replaceState({}, '', url.toString());
  }, []);

  // Al cambiar de cuenta, actualizamos los precios que ya están en el carrito.
  useEffect(() => {
    setCarrito((previo) => {
      let huboCambios = false;
      const actualizado = previo.map((item) => {
        const base = productosBase.find((p) => Number(p.id) === Number(item.producto.id));
        if (!base) return item;

        const oferta = item.producto.precioOferta;
        const precio = oferta ? aplicarOferta(base.precio, oferta) : base.precio;
        if (item.producto.precio === precio) return item;

        huboCambios = true;
        return {
          ...item,
          producto: {
            ...item.producto,
            precio,
            precioMinorista: base.precioMinorista,
            precioMayorista: base.precioMayorista,
          },
        };
      });
      return huboCambios ? actualizado : previo;
    });
  }, [productosBase]);

  const cerrarSesion = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setCliente(null);
      setMostrarPerfil(false);
      setNotificacion('Sesión cerrada. Volviste a ver los precios minoristas.');
    }
  }, []);

  // --- FILTRADO Y PAGINACIÓN ---
  const productosFiltrados = useMemo(() => {
    return productosBase.filter((p) => {
      const pasaCategoria = categoriaActiva === 'todos' || p.categoria === categoriaActiva;
      return pasaCategoria && p.nombre.toLowerCase().includes(busquedaTermino.toLowerCase().trim());
    });
  }, [productosBase, categoriaActiva, busquedaTermino]);

  const conteoProductosPorCategoria = useMemo(() => {
    const conteos: Record<string, number> = {};
    productosBase.forEach((producto) => {
      const categoria = normalizarCategoria(producto.categoria);
      if (!categoria) return;
      conteos[categoria] = (conteos[categoria] || 0) + 1;
    });
    return conteos;
  }, [productosBase]);

  const categoriasPrincipales = useMemo(() => {
    const marcadasTodas = categoriasBase.filter((categoria) => categoria.es_principal === true);
    const marcadas = marcadasTodas.filter(
      (categoria) => !categoriasOcultas.has(normalizarCategoria(categoria.id))
    );

    const base =
      marcadasTodas.length > 0
        ? marcadas
            .sort((a, b) => (Number(a.orden) || 0) - (Number(b.orden) || 0))
            .map((categoria) => {
              const id = normalizarCategoria(categoria.id);
              const imagenSubida = normalizarUrlImagen(categoria.imagen_url);
              return {
                id,
                label: String(categoria.label || categoria.nombre || formatearCategoria(id)).trim(),
                imagen: imagenSubida || obtenerImagenFallbackCategoria(id, true),
                descripcion: '',
                count: 0
              };
            })
        : [];

    return base.map((categoria) => ({
      ...categoria,
      count: conteoProductosPorCategoria[categoria.id] || 0
    }));
  }, [categoriasBase, categoriasOcultas, conteoProductosPorCategoria]);

  const categoriasAdicionales = useMemo(() => {
    const idsPrincipales = new Set(categoriasPrincipales.map((categoria) => categoria.id));
    const categoriasPorId = new Map<string, { id: string; label: string; imagen: string }>();

    categoriasBase.forEach((categoria) => {
      if (categoriasOcultas.has(normalizarCategoria(categoria.id))) return;
      const id = normalizarCategoria(categoria.id);
      if (!id || idsPrincipales.has(id)) return;
      const label = String(categoria.label || categoria.nombre || formatearCategoria(id)).trim();
      const imagenCategoria = normalizarUrlImagen(categoria.imagen_url);
      categoriasPorId.set(id, {
        id,
        label,
        imagen:
          imagenCategoria ||
          productosBase.find((producto) => normalizarCategoria(producto.categoria) === id)?.img ||
          obtenerImagenFallbackCategoria(id, false)
      });
    });

    productosBase.forEach((producto) => {
      const id = normalizarCategoria(producto.categoria);
      if (!id || idsPrincipales.has(id) || categoriasPorId.has(id)) return;
      categoriasPorId.set(id, {
        id,
        label: formatearCategoria(id),
        imagen: producto.img || obtenerImagenFallbackCategoria(id, false)
      });
    });

    return Array.from(categoriasPorId.values())
      .map((categoria) => ({
        ...categoria,
        count: conteoProductosPorCategoria[categoria.id] || 0
      }))
      .sort((a, b) => a.label.localeCompare(b.label, 'es', { sensitivity: 'base' }));
  }, [categoriasBase, categoriasOcultas, conteoProductosPorCategoria, productosBase]);

  // Todas las categorías activas unificadas para la grilla visual
  const todasLasCategoriasPortada = useMemo(() => {
    return [...categoriasPrincipales, ...categoriasAdicionales];
  }, [categoriasPrincipales, categoriasAdicionales]);

  const abrirCategoria = (categoriaId: string) => {
    setCategoriaActiva(categoriaId);
    setBusquedaTermino('');
    setVista('catalogo');
    setDestinoCatalogo({ tipo: 'grid' });
  };

  useEffect(() => {
    setPaginaActual(1);
  }, [categoriaActiva, busquedaTermino]);

  const productosPaginados = useMemo(() => {
    const inicio = (paginaActual - 1) * productosPorPagina;
    return productosFiltrados.slice(inicio, inicio + productosPorPagina);
  }, [productosFiltrados, paginaActual]);

  const totalPaginas = Math.ceil(productosFiltrados.length / productosPorPagina);

  // Solo se muestran productos reales cargados desde el sistema de gestion.
  const fuenteProductosCarrusel = useMemo(() => {
    return productosBase;
  }, [productosBase]);

  const novedadesMarquee = useMemo(() => {
    if (fuenteProductosCarrusel.length === 0) return [];
    const topNovedades = fuenteProductosCarrusel.slice(0, 10);
    return [...topNovedades, ...topNovedades, ...topNovedades];
  }, [fuenteProductosCarrusel]);

  const resolverProductosPortada = useCallback(
    (filas: ItemPortada[]) => {
      const resueltos: { producto: Producto; precioOferta?: number | null }[] = [];
      filas.forEach((fila) => {
        if (fila.stock_id == null) return;
        const producto = productosBase.find((p) => Number(p.id) === Number(fila.stock_id));
        if (!producto) return;
        resueltos.push({ producto, precioOferta: fila.precio_oferta ?? null });
      });
      return resueltos;
    },
    [productosBase]
  );

  const novedadesFinales = useMemo(() => {
    if (filasNovedades.length > 0) {
      const resueltos = resolverProductosPortada(filasNovedades);
      if (resueltos.length > 0) return resueltos;
    }
    return [...fuenteProductosCarrusel]
      .sort((a, b) => Number(b.id) - Number(a.id))
      .slice(0, 8)
      .map((producto) => ({ producto, precioOferta: null }));
  }, [filasNovedades, fuenteProductosCarrusel, resolverProductosPortada]);

  // Carrusel continuo para la sección Destacados / Últimos Ingresos
  const destacadosCarrusel = useMemo(() => {
    if (novedadesFinales.length === 0) return [];
    return [...novedadesFinales, ...novedadesFinales, ...novedadesFinales];
  }, [novedadesFinales]);

  const ofertasFinales = useMemo(() => {
    if (filasOfertas.length === 0) return [];
    return resolverProductosPortada(filasOfertas);
  }, [filasOfertas, resolverProductosPortada]);

  const abrirProductoDesdePortada = useCallback((p: Producto) => {
    setBusquedaTermino('');
    setCategoriaActiva('todos');
    setVista('catalogo');
    if (p.esDemo || Number(p.id) < 0) {
      setDestinoCatalogo({ tipo: 'grid' });
    } else {
      setDestinoCatalogo({ tipo: 'producto', id: Number(p.id) });
    }
  }, []);

  // Banners del hero: si hay cargados en Supabase se usan; si no, alterna Detailing + Audio & Cree LED
  const imagenesHeroFinales = useMemo(() => {
    const vistas = new Set<string>();
    const lista = bannersHero.length
      ? bannersHero
      : ['/imagenes/hero-autozone.jpg', '/imagenes/hero-audio-led.jpg', '/imagenes/banner.webp'];
    return lista.filter((src) => {
      if (!src || vistas.has(src)) return false;
      vistas.add(src);
      return true;
    });
  }, [bannersHero]);

  useEffect(() => {
    if (vista !== 'inicio') return;
    const t = setTimeout(() => setGaleriaIniciada(true), 4000);
    return () => clearTimeout(t);
  }, [vista]);

  useEffect(() => {
    if (vista === 'inicio' && portadaResuelta && galeriaIniciada && imagenesHeroFinales.length > 1) {
      const intervalo = setInterval(() => {
        setImagenFondoPrevia((prev) => prev ?? imagenFondoIndexRef.current);
        setImagenFondoIndex((prev) => (prev + 1) % imagenesHeroFinales.length);
      }, 7000);
      return () => clearInterval(intervalo);
    }
  }, [vista, portadaResuelta, galeriaIniciada, imagenesHeroFinales.length]);

  useEffect(() => {
    if (imagenFondoPrevia === null) return;
    const t = setTimeout(() => setImagenFondoPrevia(null), DURACION_TRANSICION_FONDO + 100);
    return () => clearTimeout(t);
  }, [imagenFondoPrevia]);

  // --- MANEJO DEL CARRITO ---
  const agregarAlCarrito = (p: Producto | any, cantidad: number = 1, variedad?: Variedad | null) => {
    const producto: Producto = {
      ...p,
      id: typeof p.id === 'string' ? parseInt(p.id, 10) : p.id
    };

    setCarrito((prev) => {
      const index = prev.findIndex(
        (item) => item.producto.id === producto.id && item.variedad?.id === variedad?.id
      );

      if (index >= 0) {
        const nuevoCarrito = [...prev];
        nuevoCarrito[index].cantidad += cantidad;
        return nuevoCarrito;
      } else {
        return [...prev, { producto, cantidad, variedad }];
      }
    });
    setNotificacion('¡Producto agregado al pedido con éxito!');
  };

  const setCantidadEnCarrito = (
    p: Omit<Producto, 'id'> & { id: number | string },
    cantidad: number,
    variedad?: Variedad | null
  ) => {
    const producto: Producto = {
      ...p,
      id: typeof p.id === 'string' ? parseInt(p.id, 10) : p.id
    };

    setCarrito((prev) => {
      const index = prev.findIndex(
        (item) => item.producto.id === producto.id && item.variedad?.id === variedad?.id
      );

      if (index >= 0) {
        const nuevoCarrito = [...prev];
        nuevoCarrito[index].cantidad = cantidad;
        return nuevoCarrito;
      } else {
        return [...prev, { producto, cantidad, variedad }];
      }
    });
    setNotificacion('¡Cantidad actualizada en el pedido!');
  };

  useEffect(() => {
    if (notificacion) {
      const timer = setTimeout(() => setNotificacion(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [notificacion]);

  const modificarCantidad = (id: string | number, delta: number, variedadId?: string) => {
    const numId = typeof id === 'string' ? parseInt(id, 10) : id;
    setCarrito((prev) =>
      prev
        .map((item) => {
          const matchProducto = item.producto.id === numId;
          const matchVariedad = variedadId !== undefined ? item.variedad?.id === variedadId : true;
          if (matchProducto && matchVariedad) {
            return { ...item, cantidad: item.cantidad + delta };
          }
          return item;
        })
        .filter((item) => item.cantidad > 0)
    );
  };

  const totalCarrito = carrito.reduce((acc, item) => acc + item.producto.precio * item.cantidad, 0);
  const cantidadTotal = carrito.reduce((acc, item) => acc + item.cantidad, 0);

  const finalizarCompraWhatsApp = () => {
    if (carrito.length === 0) return;

    let mensaje = `✨ *NUEVO PEDIDO - AUTO ZONE DISTRIBUIDORES* ✨\n\n`;

    carrito.forEach((item) => {
      const nombreVariedad = item.variedad ? ` (${item.variedad.nombre})` : '';
      mensaje += `- ${item.cantidad}x ${item.producto.nombre}${nombreVariedad} ($${(
        item.producto.precio * item.cantidad
      ).toLocaleString('es-AR')})\n`;
    });

    mensaje += `\n*Total estimado: $${totalCarrito.toLocaleString('es-AR')}*\n\n`;

    if (metodoEnvio === 'envio') {
      mensaje += `📦 *Método:* Envío a domicilio\n`;
      mensaje += `📍 *Dirección:* ${direccion || 'No especificada'}\n\n`;
    } else {
      mensaje += `🛍️ *Método:* Retiro por el local en Manuel A. Sáez 980, Las Heras, Mendoza\n\n`;
    }

    mensaje += `¿Me confirman stock total y medios de pago por favor?`;

    window.open(`https://wa.me/5492616447605?text=${encodeURIComponent(mensaje)}`, '_blank');
  };

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100vh',
        backgroundColor: '#F8FAFC',
        color: '#0F172A',
        fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        overflowX: 'hidden'
      }}
    >
      <style>{`
        @keyframes scrollLeft {
          0% { transform: translateX(0); }
          100% { transform: translateX(-33.33%); }
        }
        @keyframes heroEntra {
          from { opacity: 0; transform: scale(1.05); filter: blur(8px); }
          to   { opacity: 1; transform: scale(1); filter: blur(0); }
        }
        @keyframes heroSale {
          from { opacity: 1; transform: scale(1); filter: blur(0); }
          to   { opacity: 0; transform: scale(1.02); filter: blur(8px); }
        }
        .hero-fondo-activo {
          animation: heroEntra ${DURACION_TRANSICION_FONDO}ms cubic-bezier(0.33, 0, 0.2, 1) both;
        }
        .hero-fondo-saliente {
          animation: heroSale ${DURACION_TRANSICION_FONDO}ms cubic-bezier(0.33, 0, 0.2, 1) both;
        }

        /* Cinta superior de novedades estilo e-commerce automotriz */
        .az-marquee-bar {
          background-color: #09090B;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          padding: 9px 0;
          overflow: hidden;
          display: flex;
          white-space: nowrap;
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
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 0 28px;
          cursor: pointer;
          transition: opacity 0.25s ease;
          color: #E5E7EB;
          font-size: 0.85rem;
          font-weight: 600;
        }
        .marquee-item:hover {
          opacity: 0.8;
        }

        /* Carrusel continuo de tarjetas Destacados / Últimos Ingresos */
        .az-destacados-track {
          display: flex;
          gap: 20px;
          width: max-content;
          animation: scrollLeft 48s linear infinite;
        }
        .az-destacados-track:hover {
          animation-play-state: paused;
        }
        .az-destacados-card-slide {
          width: 265px;
          flex-shrink: 0;
        }

        /* Botones principales AUTO ZONE */
        .az-btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          background-color: #DC2626;
          color: #FFFFFF;
          border: none;
          padding: 15px 30px;
          border-radius: 10px;
          font-size: 0.95rem;
          font-weight: 800;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          cursor: pointer;
          text-decoration: none;
          box-shadow: 0 10px 25px -5px rgba(220, 38, 38, 0.5);
          transition: transform 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease;
        }
        .az-btn-primary:hover {
          background-color: #B91C1C;
          transform: translateY(-2px);
          box-shadow: 0 14px 30px -5px rgba(220, 38, 38, 0.65);
        }

        .az-btn-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          background-color: rgba(255, 255, 255, 0.07);
          color: #FFFFFF;
          border: 1px solid rgba(255, 255, 255, 0.24);
          padding: 15px 28px;
          border-radius: 10px;
          font-size: 0.95rem;
          font-weight: 700;
          letter-spacing: 0.03em;
          text-transform: uppercase;
          cursor: pointer;
          text-decoration: none;
          backdrop-filter: blur(8px);
          transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
        }
        .az-btn-secondary:hover {
          background-color: rgba(255, 255, 255, 0.14);
          border-color: #FFFFFF;
          transform: translateY(-2px);
        }

        /* Tarjetas de Rubros Principales */
        .az-rubro-card {
          background: #111114;
          border: 1px solid #27272A;
          border-radius: 14px;
          padding: 22px 24px;
          display: flex;
          align-items: flex-start;
          gap: 16px;
          transition: transform 0.25s ease, border-color 0.25s ease;
        }
        .az-rubro-card:hover {
          transform: translateY(-3px);
          border-color: #DC2626;
        }

        /* Tarjetas de Categorías estilo BestDetail */
        .az-cat-card {
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          min-height: 210px;
          border-radius: 14px;
          overflow: hidden;
          padding: 20px;
          border: 1px solid #1E293B;
          background-color: #09090B;
          cursor: pointer;
          text-align: left;
          transition: transform 0.28s ease, border-color 0.28s ease, box-shadow 0.28s ease;
        }
        .az-cat-card-bg {
          position: absolute;
          inset: 0;
          background-size: cover;
          background-position: center;
          transition: transform 0.45s ease;
          z-index: 0;
        }
        .az-cat-card::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, rgba(9, 9, 11, 0.15) 10%, rgba(9, 9, 11, 0.9) 100%);
          z-index: 1;
        }
        .az-cat-card:hover {
          transform: translateY(-4px);
          border-color: #DC2626;
          box-shadow: 0 18px 34px -10px rgba(9, 9, 11, 0.35);
        }
        .az-cat-card:hover .az-cat-card-bg {
          transform: scale(1.07);
        }

        /* Tarjetas de Producto estilo e-commerce Detailing & Audio */
        .az-product-card {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 14px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .az-product-card:hover {
          transform: translateY(-4px);
          border-color: #CBD5E1;
          box-shadow: 0 16px 32px -12px rgba(15, 23, 42, 0.14);
        }
        .az-product-img-wrap {
          position: relative;
          width: 100%;
          aspect-ratio: 1 / 1;
          background-color: #F8FAFC;
          border-bottom: 1px solid #F1F5F9;
          overflow: hidden;
          cursor: pointer;
        }
        .az-product-img-wrap img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.35s ease;
        }
        .az-product-card:hover .az-product-img-wrap img {
          transform: scale(1.05);
        }

        .notificacion-toast {
          position: fixed;
          top: 96px;
          right: 24px;
          background-color: #09090B;
          border-radius: 12px;
          padding: 14px 20px;
          color: #FFFFFF;
          display: flex;
          align-items: center;
          gap: 10px;
          z-index: 5000;
          box-shadow: 0 14px 30px rgba(0, 0, 0, 0.3);
          font-weight: 700;
          font-size: 0.9rem;
          max-width: calc(100vw - 32px);
        }

        @media (max-width: 640px) {
          .notificacion-toast {
            left: 16px;
            right: 16px;
            justify-content: center;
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
          productos={productosBase}
          onElegirProducto={(p: Producto) => {
            setCategoriaActiva('todos');
            setBusquedaTermino('');
            setVista('catalogo');
            setDestinoCatalogo({ tipo: 'producto', id: Number(p.id) });
          }}
          onVerTodos={(terminoBusqueda: string) => {
            setBusquedaTermino(terminoBusqueda);
            setVista('catalogo');
            const primero = productosBase.find((p) =>
              p.nombre.toLowerCase().includes(terminoBusqueda.toLowerCase().trim())
            );
            setDestinoCatalogo(
              primero ? { tipo: 'producto', id: Number(primero.id) } : { tipo: 'grid' }
            );
          }}
          cliente={cliente}
          onAbrirPerfil={() => setMostrarPerfil(true)}
          onLogout={cerrarSesion}
        />

        {/* Banner superior temático (si está activo desde el panel) */}
        {branding.tema_activo && branding.mensaje_tema && (
          <div
            style={{
              backgroundColor: branding.color_primario,
              color: '#FFFFFF',
              textAlign: 'center',
              padding: '10px 16px',
              fontSize: '0.95rem',
              fontWeight: 800,
              letterSpacing: '0.05em',
              textTransform: 'uppercase'
            }}
          >
            {branding.mensaje_tema}
          </div>
        )}

        <div style={{ paddingTop: '80px' }}>
          {/* CINTA SUPERIOR DE PRODUCTOS / NOVEDADES */}
          {novedadesMarquee.length > 0 && (
            <div className="az-marquee-bar">
              <div className="novedades-marquee">
                {novedadesMarquee.map((p, index) => (
                  <div
                    key={`marquee-${p.id}-${index}`}
                    className="marquee-item"
                    onClick={() => abrirProductoDesdePortada(p)}
                  >
                    <FaStar color="#DC2626" size={11} />
                    <img
                      src={p.img}
                      alt={p.nombre}
                      style={{
                        width: '28px',
                        height: '28px',
                        objectFit: 'cover',
                        borderRadius: '6px',
                        border: '1px solid rgba(255,255,255,0.15)'
                      }}
                    />
                    <span>
                      {p.nombre}{' '}
                      <strong style={{ color: '#EF4444', marginLeft: '4px' }}>
                        ${p.precio.toLocaleString('es-AR')}
                      </strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== VISTA: INICIO ==================== */}
          {vista === 'inicio' && (
            <div>
              {/* 1. HERO SECTION ESTILO BESTDETAIL / AUTO ZONE */}
              <section
                style={{
                  position: 'relative',
                  backgroundColor: '#09090B',
                  color: '#FFFFFF',
                  minHeight: '590px',
                  display: 'flex',
                  alignItems: 'center',
                  overflow: 'hidden',
                  borderBottom: '3px solid #DC2626'
                }}
              >
                {/* Imagen de fondo dinámica con fallback seguro */}
                {imagenesHeroFinales[imagenFondoIndex] && (
                  <img
                    key={`hero-active-${imagenFondoIndex}`}
                    src={imagenesHeroFinales[imagenFondoIndex]}
                    alt="AUTO ZONE Estética Vehicular, Sonido y Cree LED"
                    className="hero-fondo-activo"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: 'center right',
                      opacity: 0.68,
                      zIndex: 0
                    }}
                  />
                )}

                {imagenFondoPrevia !== null && imagenesHeroFinales[imagenFondoPrevia] && (
                  <img
                    key={`hero-prev-${imagenFondoPrevia}`}
                    src={imagenesHeroFinales[imagenFondoPrevia]}
                    alt=""
                    aria-hidden="true"
                    className="hero-fondo-saliente"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: 'center right',
                      zIndex: 0
                    }}
                  />
                )}

                {/* Degradado oscuro lateral para máxima legibilidad del texto */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background:
                      'linear-gradient(90deg, rgba(9,9,11,0.96) 0%, rgba(9,9,11,0.85) 50%, rgba(9,9,11,0.32) 100%)',
                    zIndex: 1
                  }}
                />

                {/* Contenido Hero alineado a la izquierda */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    width: '100%',
                    maxWidth: '1280px',
                    margin: '0 auto',
                    padding: '64px clamp(20px, 4vw, 48px)'
                  }}
                >
                  <div style={{ maxWidth: '660px' }}>
                    <h1
                      style={{
                        fontSize: 'clamp(2rem, 4.2vw, 3.15rem)',
                        fontWeight: 900,
                        lineHeight: 1.12,
                        margin: '0 0 18px',
                        color: '#FFFFFF',
                        letterSpacing: '-0.02em'
                      }}
                    >
                      Estética Vehicular, <span style={{ color: '#ffffff' }}>Sonido</span> e{' '}
                      <span style={{ color: '#ffffff' }}>Iluminación para tu vehículo</span>
                    </h1>

                    <p
                      style={{
                        fontSize: 'clamp(1rem, 1.8vw, 1.12rem)',
                        color: '#D1D5DB',
                        lineHeight: 1.6,
                        margin: '0 0 32px'
                      }}
                    >
                      Distribución mayorista y minorista de productos para estética vehicular,
                      ceras, selladores, microfibras, parlantes, estéreos, subwoofers, luces Cree LED
                      y accesorios para detailers, lavaderos, autoradios y entusiastas.
                    </p>

                    <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginBottom: '36px' }}>
                      <button
                        type="button"
                        className="az-btn-primary"
                        onClick={() => abrirCategoria('todos')}
                      >
                        Explorar Catálogo <FaArrowRight size={14} />
                      </button>

                      <a
                        href="https://wa.me/5492616447605?text=Hola%20AUTO%20ZONE!%20Quiero%20consultar%20por%20precios%20y%20cat%C3%A1logo%20mayorista."
                        target="_blank"
                        rel="noopener noreferrer"
                        className="az-btn-secondary"
                      >
                        <FaWhatsapp size={18} color="#22C55E" /> Lista Mayorista
                      </a>
                    </div>

                    {/* Métricas rápidas */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                        gap: '16px',
                        paddingTop: '22px',
                        borderTop: '1px solid rgba(255,255,255,0.12)'
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#FFFFFF' }}>
                          {productosBase.length > 0 ? `+${productosBase.length}` : '+1000'}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#9CA3AF', fontWeight: 600 }}>
                          Productos en catálogo
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#EF4444' }}>
                          Mayorista
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#9CA3AF', fontWeight: 600 }}>
                          Y venta minorista directa
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#FFFFFF' }}>
                          Todo el País
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#9CA3AF', fontWeight: 600 }}>
                          Despachos desde Mendoza
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 1.2 DESTACADOS / ÚLTIMOS INGRESOS (Carrusel continuo antes de los 3 rubros) */}
              {destacadosCarrusel.length > 0 && (
                <section
                  style={{
                    backgroundColor: '#F8FAFC',
                    borderBottom: '1px solid #E2E8F0',
                    padding: '48px 0'
                  }}
                >
                  <div
                    style={{
                      maxWidth: '1280px',
                      margin: '0 auto 24px',
                      padding: '0 clamp(20px, 4vw, 48px)',
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                      gap: '16px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <div>
                      <span
                        style={{
                          color: '#DC2626',
                          fontSize: '0.75rem',
                          fontWeight: 900,
                          letterSpacing: '0.14em',
                          textTransform: 'uppercase'
                        }}
                      >
                        Destacados & Recién Llegados
                      </span>
                      <h2
                        style={{
                          fontSize: 'clamp(1.55rem, 3vw, 2.1rem)',
                          fontWeight: 900,
                          color: '#09090B',
                          margin: '6px 0 0'
                        }}
                      >
                        Últimos Ingresos y Destacados
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => abrirCategoria('todos')}
                      style={{
                        backgroundColor: '#09090B',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '10px 18px',
                        fontSize: '0.84rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      Ver catálogo completo <FaArrowRight size={12} />
                    </button>
                  </div>

                  {/* Contenedor del carrusel continuo */}
                  <div
                    style={{
                      width: '100%',
                      overflow: 'hidden',
                      padding: '6px 0 12px'
                    }}
                  >
                    <div className="az-destacados-track">
                      {destacadosCarrusel.map(({ producto }, idx) => (
                        <div
                          key={`dest-hero-${producto.id}-${idx}`}
                          className="az-product-card az-destacados-card-slide"
                        >
                          <div
                            className="az-product-img-wrap"
                            onClick={() => abrirProductoDesdePortada(producto)}
                          >
                            <span
                              style={{
                                position: 'absolute',
                                top: '12px',
                                left: '12px',
                                zIndex: 2,
                                backgroundColor: '#DC2626',
                                color: '#FFFFFF',
                                fontSize: '0.68rem',
                                fontWeight: 900,
                                padding: '4px 10px',
                                borderRadius: '6px',
                                letterSpacing: '0.08em',
                                textTransform: 'uppercase'
                              }}
                            >
                              Destacado
                            </span>
                            <img src={producto.img} alt={producto.nombre} loading="lazy" />
                          </div>

                          <div
                            style={{
                              padding: '16px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px'
                            }}
                          >
                            <span
                              style={{
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                color: '#64748B',
                                textTransform: 'uppercase',
                                letterSpacing: '0.06em'
                              }}
                            >
                              {formatearCategoria(producto.categoria)}
                            </span>

                            <h3
                              onClick={() => abrirProductoDesdePortada(producto)}
                              style={{
                                margin: 0,
                                fontSize: '0.95rem',
                                fontWeight: 800,
                                color: '#0F172A',
                                lineHeight: 1.35,
                                cursor: 'pointer',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                                minHeight: '2.7em'
                              }}
                            >
                              {producto.nombre}
                            </h3>

                            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#09090B' }}>
                              ${producto.precio.toLocaleString('es-AR')}
                            </div>

                            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                              <button
                                type="button"
                                onClick={() => abrirProductoDesdePortada(producto)}
                                style={{
                                  backgroundColor: '#F1F5F9',
                                  color: '#0F172A',
                                  border: '1px solid #E2E8F0',
                                  borderRadius: '8px',
                                  padding: '9px 12px',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                Ver
                              </button>
                              <button
                                type="button"
                                disabled={producto.sin_stock}
                                onClick={() => agregarAlCarrito(producto, 1)}
                                style={{
                                  flex: 1,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '7px',
                                  backgroundColor: producto.sin_stock ? '#94A3B8' : '#09090B',
                                  color: '#FFFFFF',
                                  border: 'none',
                                  borderRadius: '8px',
                                  padding: '9px 12px',
                                  fontSize: '0.8rem',
                                  fontWeight: 800,
                                  cursor: producto.sin_stock ? 'not-allowed' : 'pointer'
                                }}
                              >
                                <FaShoppingCart size={12} />
                                {producto.sin_stock ? 'Sin Stock' : 'Agregar'}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {/* 1.5 FRANJA DE 3 RUBROS PRINCIPALES (Detailing + Audio + Cree LED) */}
              <section
                style={{
                  backgroundColor: '#09090B',
                  borderBottom: '1px solid #27272A'
                }}
              >
                <div
                  style={{
                    maxWidth: '1280px',
                    margin: '0 auto',
                    padding: '28px clamp(20px, 4vw, 48px)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                    gap: '18px'
                  }}
                >
                  <div className="az-rubro-card">
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '10px',
                        backgroundColor: 'rgba(220, 38, 38, 0.15)',
                        border: '1px solid rgba(220, 38, 38, 0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}
                    >
                      <FaSprayCan size={20} color="#EF4444" />
                    </div>
                    <div>
                      <h3 style={{ margin: '0 0 5px', fontSize: '1rem', fontWeight: 800, color: '#FFFFFF' }}>
                        Estética Vehicular & Detailing
                      </h3>
                      <p style={{ margin: 0, fontSize: '0.83rem', color: '#A1A1AA', lineHeight: 1.45 }}>
                        Shampoos snow foam, ceras, selladores cerámicos, microfibras, pads y pulidoras.
                      </p>
                    </div>
                  </div>

                  <div className="az-rubro-card">
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '10px',
                        backgroundColor: 'rgba(220, 38, 38, 0.15)',
                        border: '1px solid rgba(220, 38, 38, 0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}
                    >
                      <FaVolumeUp size={20} color="#EF4444" />
                    </div>
                    <div>
                      <h3 style={{ margin: '0 0 5px', fontSize: '1rem', fontWeight: 800, color: '#FFFFFF' }}>
                        Sonido Vehicular & Car Audio
                      </h3>
                      <p style={{ margin: 0, fontSize: '0.83rem', color: '#A1A1AA', lineHeight: 1.45 }}>
                        Parlantes coaxiales y triaxiales, estéreos multimedia, subwoofers, potencias y cables.
                      </p>
                    </div>
                  </div>

                  <div className="az-rubro-card">
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '10px',
                        backgroundColor: 'rgba(220, 38, 38, 0.15)',
                        border: '1px solid rgba(220, 38, 38, 0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}
                    >
                      <FaLightbulb size={20} color="#EF4444" />
                    </div>
                    <div>
                      <h3 style={{ margin: '0 0 5px', fontSize: '1rem', fontWeight: 800, color: '#FFFFFF' }}>
                        Iluminación Cree LED & Accesorios
                      </h3>
                      <p style={{ margin: 0, fontSize: '0.83rem', color: '#A1A1AA', lineHeight: 1.45 }}>
                        Kits Cree LED de alta potencia (H1, H4, H7, H11, 9006), piojitos LED, barras y accesorios.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* 2. BARRA DE BENEFICIOS / PILARES DE CONFIANZA */}
              <section
                style={{
                  backgroundColor: '#FFFFFF',
                  borderBottom: '1px solid #E2E8F0'
                }}
              >
                <div
                  style={{
                    maxWidth: '1280px',
                    margin: '0 auto',
                    padding: '26px clamp(20px, 4vw, 48px)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                    gap: '20px'
                  }}
                >
                  {[
                    {
                      icon: <FaTruck size={22} color="#DC2626" />,
                      titulo: 'Envíos a Todo el País',
                      desc: 'Despachos rápidos y embalaje seguro desde Mendoza.'
                    },
                    {
                      icon: <FaPercent size={22} color="#DC2626" />,
                      titulo: 'Precios Mayoristas',
                      desc: 'Condiciones especiales para lavaderos, autoradios y comercios.'
                    },
                    {
                      icon: <FaAward size={22} color="#DC2626" />,
                      titulo: 'Línea Profesional',
                      desc: 'Insumos y equipamiento seleccionados de alto rendimiento.'
                    },
                    {
                      icon: <FaShieldAlt size={22} color="#DC2626" />,
                      titulo: 'Compra Directa y Segura',
                      desc: 'Armá tu pedido online y coordiná pago o retiro al instante.'
                    }
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '14px'
                      }}
                    >
                      <div
                        style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '10px',
                          backgroundColor: '#FEF2F2',
                          border: '1px solid #FECACA',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {item.icon}
                      </div>
                      <div>
                        <h3
                          style={{
                            margin: '0 0 4px',
                            fontSize: '0.95rem',
                            fontWeight: 800,
                            color: '#0F172A'
                          }}
                        >
                          {item.titulo}
                        </h3>
                        <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748B', lineHeight: 1.45 }}>
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 3. CATEGORÍAS DE ESTÉTICA VEHICULAR, AUDIO Y LED */}
              {todasLasCategoriasPortada.length > 0 && (
                <section
                  style={{
                    maxWidth: '1280px',
                    margin: '0 auto',
                    padding: '64px clamp(20px, 4vw, 48px) 24px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                      gap: '16px',
                      flexWrap: 'wrap',
                      marginBottom: '28px'
                    }}
                  >
                    <div>
                      <span
                        style={{
                          color: '#DC2626',
                          fontSize: '0.75rem',
                          fontWeight: 900,
                          letterSpacing: '0.14em',
                          textTransform: 'uppercase'
                        }}
                      >
                        Líneas de Productos
                      </span>
                      <h2
                        style={{
                          fontSize: 'clamp(1.6rem, 3vw, 2.2rem)',
                          fontWeight: 900,
                          color: '#09090B',
                          margin: '6px 0 0'
                        }}
                      >
                        Explorá por Categoría
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => abrirCategoria('todos')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        backgroundColor: '#09090B',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '11px 18px',
                        fontSize: '0.84rem',
                        fontWeight: 800,
                        cursor: 'pointer'
                      }}
                    >
                      Ver todo el catálogo <FaArrowRight size={12} />
                    </button>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                      gap: '18px'
                    }}
                  >
                    {todasLasCategoriasPortada.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        className="az-cat-card"
                        onClick={() => abrirCategoria(cat.id)}
                      >
                        <div
                          className="az-cat-card-bg"
                          style={{ backgroundImage: `url("${cat.imagen}")` }}
                        />
                        <div style={{ position: 'relative', zIndex: 2 }}>
                          <span
                            style={{
                              display: 'inline-block',
                              backgroundColor: 'rgba(220, 38, 38, 0.9)',
                              color: '#FFFFFF',
                              fontSize: '0.7rem',
                              fontWeight: 800,
                              padding: '3px 9px',
                              borderRadius: '4px',
                              textTransform: 'uppercase',
                              letterSpacing: '0.06em',
                              marginBottom: '8px'
                            }}
                          >
                            {cat.count} {cat.count === 1 ? 'producto' : 'productos'}
                          </span>
                          <h3
                            style={{
                              margin: '0 0 4px',
                              fontSize: '1.15rem',
                              fontWeight: 900,
                              color: '#FFFFFF'
                            }}
                          >
                            {cat.label}
                          </h3>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              color: '#E5E7EB'
                            }}
                          >
                            Ver línea <FaArrowRight size={11} color="#EF4444" />
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* 4. OFERTAS IMPERDIBLES (Si hay ofertas configuradas en Supabase) */}
              {ofertasFinales.length > 0 && (
                <section
                  style={{
                    maxWidth: '1280px',
                    margin: '0 auto',
                    padding: '48px clamp(20px, 4vw, 48px) 16px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                      gap: '16px',
                      flexWrap: 'wrap',
                      marginBottom: '26px'
                    }}
                  >
                    <div>
                      <span
                        style={{
                          color: '#DC2626',
                          fontSize: '0.75rem',
                          fontWeight: 900,
                          letterSpacing: '0.14em',
                          textTransform: 'uppercase'
                        }}
                      >
                        Oportunidades Destacadas
                      </span>
                      <h2
                        style={{
                          fontSize: 'clamp(1.6rem, 3vw, 2.2rem)',
                          fontWeight: 900,
                          color: '#09090B',
                          margin: '6px 0 0'
                        }}
                      >
                        Ofertas Especiales
                      </h2>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                      gap: '20px'
                    }}
                  >
                    {ofertasFinales.map(({ producto, precioOferta }) => {
                      // La oferta nunca puede quedar por encima del precio que
                      // le corresponde al cliente (por ejemplo, un mayorista).
                      const precioMostrar = aplicarOferta(producto.precio, precioOferta);
                      return (
                        <div key={`oferta-${producto.id}`} className="az-product-card">
                          <div
                            className="az-product-img-wrap"
                            onClick={() => abrirProductoDesdePortada(producto)}
                          >
                            <span
                              style={{
                                position: 'absolute',
                                top: '12px',
                                left: '12px',
                                zIndex: 2,
                                backgroundColor: '#DC2626',
                                color: '#FFFFFF',
                                fontSize: '0.7rem',
                                fontWeight: 900,
                                padding: '4px 10px',
                                borderRadius: '6px',
                                letterSpacing: '0.08em',
                                textTransform: 'uppercase'
                              }}
                            >
                              Oferta
                            </span>
                            <img src={producto.img} alt={producto.nombre} loading="lazy" />
                          </div>

                          <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <span
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                color: '#64748B',
                                textTransform: 'uppercase',
                                letterSpacing: '0.06em'
                              }}
                            >
                              {formatearCategoria(producto.categoria)}
                            </span>

                            <h3
                              onClick={() => abrirProductoDesdePortada(producto)}
                              style={{
                                margin: 0,
                                fontSize: '0.98rem',
                                fontWeight: 800,
                                color: '#0F172A',
                                lineHeight: 1.35,
                                cursor: 'pointer',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                                minHeight: '2.7em'
                              }}
                            >
                              {producto.nombre}
                            </h3>

                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                              <span style={{ fontSize: '1.3rem', fontWeight: 900, color: '#09090B' }}>
                                ${precioMostrar.toLocaleString('es-AR')}
                              </span>
                              {precioOferta && precioOferta < producto.precio && (
                                <span
                                  style={{
                                    fontSize: '0.85rem',
                                    color: '#94A3B8',
                                    textDecoration: 'line-through',
                                    fontWeight: 600
                                  }}
                                >
                                  ${producto.precio.toLocaleString('es-AR')}
                                </span>
                              )}
                            </div>

                            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                              <button
                                type="button"
                                disabled={producto.sin_stock}
                                onClick={() =>
                                  agregarAlCarrito(
                                    {
                                      ...producto,
                                      precio: precioMostrar,
                                      precioOferta: precioOferta && precioOferta > 0 ? precioOferta : null
                                    },
                                    1
                                  )
                                }
                                style={{
                                  flex: 1,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '7px',
                                  backgroundColor: producto.sin_stock ? '#94A3B8' : '#09090B',
                                  color: '#FFFFFF',
                                  border: 'none',
                                  borderRadius: '8px',
                                  padding: '11px 12px',
                                  fontSize: '0.82rem',
                                  fontWeight: 800,
                                  cursor: producto.sin_stock ? 'not-allowed' : 'pointer'
                                }}
                              >
                                <FaShoppingCart size={13} />
                                {producto.sin_stock ? 'Sin Stock' : 'Agregar'}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 5. BANNER EXCLUSIVO MAYORISTAS / DETAILERS / LAVADEROS / AUTORADIOS */}
              <section
                style={{
                  maxWidth: '1280px',
                  margin: '48px auto 64px',
                  padding: '0 clamp(20px, 4vw, 48px)'
                }}
              >
                <div
                  style={{
                    backgroundColor: '#09090B',
                    borderRadius: '20px',
                    padding: 'clamp(28px, 5vw, 52px)',
                    border: '1px solid #27272A',
                    borderLeft: '5px solid #DC2626',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                    gap: '32px',
                    alignItems: 'center',
                    boxShadow: '0 24px 48px -16px rgba(9, 9, 11, 0.4)'
                  }}
                >
                  <div>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        color: '#EF4444',
                        fontSize: '0.78rem',
                        fontWeight: 900,
                        letterSpacing: '0.14em',
                        textTransform: 'uppercase',
                        marginBottom: '12px'
                      }}
                    >
                      <FaBoxOpen /> Canal Comercial B2B
                    </span>
                    <h2
                      style={{
                        fontSize: 'clamp(1.6rem, 3.2vw, 2.3rem)',
                        fontWeight: 900,
                        color: '#FFFFFF',
                        margin: '0 0 14px',
                        lineHeight: 1.18
                      }}
                    >
                      ¿Tenés Lavadero, Taller de Detailing, Autoradio o Comercio?
                    </h2>
                    <p
                      style={{
                        color: '#D1D5DB',
                        fontSize: '1rem',
                        lineHeight: 1.6,
                        margin: 0
                      }}
                    >
                      Accedé a nuestra lista mayorista con descuentos por volumen en productos de
                      estética vehicular, audio automotor y kits Cree LED para equipar tu negocio.
                    </p>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: '14px'
                    }}
                  >
                    <a
                      href="https://wa.me/5492616447605?text=Hola%20AUTO%20ZONE!%20Tengo%20un%20comercio/taller%20y%20quiero%20solicitar%20la%20lista%20mayorista."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="az-btn-primary"
                    >
                      <FaWhatsapp size={19} /> Solicitar Cuenta Mayorista
                    </a>
                    <span style={{ color: '#9CA3AF', fontSize: '0.82rem' }}>
                      Atención directa de Lunes a Viernes de 09:00 a 19:00 hs.
                    </span>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ==================== VISTA: CATÁLOGO ==================== */}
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
              destinoCatalogo={destinoCatalogo}
              onConsumidoDestino={() => setDestinoCatalogo(null)}
            />
          )}

          {/* ==================== VISTA: NOSOTROS ==================== */}
          {vista === 'nosotros' && <NosotrosView azulModerno={colorPrincipal} />}

          {/* ==================== VISTA: CONTACTO ==================== */}
          {vista === 'contacto' && <ContactoView azulModerno={colorPrincipal} />}

          {/* 7. SHOWROOM / UBICACIÓN EN LAS HERAS, MENDOZA */}
          <section
            style={{
              maxWidth: '1280px',
              margin: '0 auto 64px',
              padding: '0 clamp(20px, 4vw, 48px)'
            }}
          >
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '20px',
                padding: 'clamp(24px, 4vw, 42px)',
                border: '1px solid #E2E8F0',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: '32px',
                alignItems: 'center',
                boxShadow: '0 10px 30px -10px rgba(15, 23, 42, 0.06)'
              }}
            >
              <div>
                <span
                  style={{
                    color: '#DC2626',
                    fontSize: '0.75rem',
                    fontWeight: 900,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase'
                  }}
                >
                  Punto de Retiro y Atención
                </span>
                <h2
                  style={{
                    fontSize: 'clamp(1.6rem, 3.2vw, 2.2rem)',
                    fontWeight: 900,
                    margin: '8px 0 20px',
                    color: '#09090B'
                  }}
                >
                  Visitanos en <span style={{ color: '#140101' }}>Mendoza</span>
                </h2>
                <p
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    margin: '14px 0',
                    fontSize: '1rem',
                    color: '#334155',
                    fontWeight: 600
                  }}
                >
                  <FaMapMarkerAlt color="#DC2626" size={18} />
                  Manuel A. Sáez 980, Las Heras, Mendoza.
                </p>
                <p
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    margin: '14px 0',
                    fontSize: '1rem',
                    color: '#334155',
                    fontWeight: 600
                  }}
                >
                  <FaClock color="#DC2626" size={18} />
                  Lunes a Viernes: 09:00 a 19:00 hs
                </p>
                <p
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    margin: '14px 0',
                    fontSize: '1rem',
                    color: '#334155',
                    fontWeight: 600
                  }}
                >
                  <FaPhoneAlt color="#DC2626" size={18} />
                  Atención comercial mayorista y minorista personalizada
                </p>
              </div>

              <div
                style={{
                  height: '300px',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  border: '1px solid #CBD5E1'
                }}
              >
                <iframe
                  src="https://maps.google.com/maps?q=Manuel%20A.%20Saez%20980,%20Las%20Heras,%20Mendoza&t=&z=16&ie=UTF8&iwloc=&output=embed"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen={true}
                  loading="lazy"
                  title="Ubicación AUTO ZONE - Manuel A. Sáez 980, Las Heras, Mendoza"
                />
              </div>
            </div>
          </section>

          <WhatsAppChat />

          {/* FOOTER OSCURO ESTILO AUTOMOTRIZ */}
          <footer
            style={{
              backgroundColor: '#09090B',
              color: '#9CA3AF',
              borderTop: '3px solid #DC2626',
              padding: '44px clamp(20px, 4vw, 48px) 32px'
            }}
          >
            <div
              style={{
                maxWidth: '1280px',
                margin: '0 auto',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '18px',
                textAlign: 'center'
              }}
            >
              <AutoZoneLogo size="sm" />
              <p style={{ margin: 0, fontSize: '0.88rem', color: '#D1D5DB', maxWidth: '560px' }}>
                Distribuidor mayorista y minorista de estética vehicular, sonido automotor e
                iluminación Cree LED en Las Heras, Mendoza. Envíos a todo el país.
              </p>
              <div
                style={{
                  width: '100%',
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                  paddingTop: '18px',
                  fontSize: '0.82rem',
                  color: '#6B7280'
                }}
              >
                © 2026 AUTO ZONE Distribuidores — Manuel A. Sáez 980, Las Heras, Mendoza. Todos los derechos reservados.
              </div>
            </div>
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
          cliente={cliente}
          esMayorista={mayorista}
          onPerfilIncompleto={() => setMostrarPerfil(true)}
        />
      )}

      {mostrarPerfil && cliente && (
        <PerfilClienteModal
          cliente={cliente}
          obligatorio={!cliente.perfil_completo}
          onGuardado={(actualizado) => {
            setCliente(actualizado);
            setNotificacion('Perfil actualizado. ¡Ya podés confirmar tu pedido!');
          }}
          onCerrar={() => setMostrarPerfil(false)}
        />
      )}

      {notificacion && (
        <div className="notificacion-toast" style={{ border: '1px solid #DC2626' }}>
          <FaCheckCircle color="#22C55E" size={18} /> {notificacion}
        </div>
      )}
    </div>
  );
}