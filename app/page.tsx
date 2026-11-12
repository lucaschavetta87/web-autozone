"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import WhatsAppChat from '../components/WhatsAppChat';
import { FaCheckCircle, FaMapMarkerAlt, FaPhoneAlt, FaClock, FaTruck, FaShieldAlt, FaPercent, FaStar } from 'react-icons/fa';

// Importación de componentes modulares adaptados
import Navbar from '../components/Navbar';
import CatalogoView, { type DestinoCatalogo } from '../components/CatalogoView';
import CartSidebar from '../components/CartSidebar';
import NosotrosView from '../components/NosotrosVIew';
import ContactoView from '../components/ContactoView';
import PortadaCategorias from '../components/PortadaCategorias';
import CarruselNovedades from '../components/CarruselNovedades';
import CarruselCategorias from '../components/CarruselCategorias';
import AccordionGalleryRaw from '../components/AccordionGallery.jsx';

// AccordionGallery viene en JS plano (código de React Bits): TypeScript no conoce
// sus tipos, así que se usa `as any` (mismo criterio que AnimatedContent/CardNav).
const AccordionGallery = AccordionGalleryRaw as any;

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
  subsubcategoria?: string;
  descripcion?: string;
  variedades?: Variedad[];
  sin_stock?: boolean;
}

interface ItemCarrito { 
  producto: Producto; 
  cantidad: number;
  variedad?: Variedad | null; // Guardar qué variedad se eligió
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

interface CategoriaPortada {
  id: string;
  label: string;
  imagen: string;
  descripcion: string;
  count: number;
}

// Configuración de branding temático de la web
interface BrandingConfig {
  tema_activo: string | null;
  mensaje_tema: string;
  color_primario: string;
  color_secundario: string;
  imagen_fondo: string | null;
  imagen_banner: string | null;
}
// Filas de la tabla `portada_web`, configuradas desde el sistema de gestion.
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

// Duracion del desvanecido + difuminado entre fotos del hero
const DURACION_TRANSICION_FONDO = 2000;

// Imagen fija que se muestra apenas carga la página (local, liviana y
// precargada), SIN esperar a Supabase. A los pocos segundos arranca la
// galería de fondo con difuminado sobre esta imagen.
const IMAGEN_FIJA_HERO = '/imagenes/banner.webp';

// Fallback: se usa solo si la columna `es_principal` todavía no existe en
// Supabase. Mientras tanto, estas 4 siguen siendo las principales de fábrica.
const CATEGORIAS_PRINCIPALES: CategoriaPortada[] = [
  { id: 'aromanza', label: 'Aromanza', imagen: '/imagenes/aromanza.jpg', descripcion: 'Sahumerios y esencias', count: 0 },
  { id: 'sagrada_madre', label: 'Sagrada Madre', imagen: '/imagenes/sagrada-madre.jpg', descripcion: 'Sahumerios ecológicos', count: 0 },
  { id: 'ganesha', label: 'Aromas Ganesha', imagen: '/imagenes/ganesha.jpg', descripcion: 'Aromas y rituales', count: 0 },
  { id: 'iluminarte', label: 'Iluminarte', imagen: '/imagenes/iluminarte.jpg', descripcion: 'Velas y fanales', count: 0 }
];

const normalizarCategoria = (valor: unknown) => String(valor ?? '').trim().toLowerCase();

const formatearCategoria = (valor: string) => valor
  .replace(/[_-]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .replace(/\b\w/g, (letra) => letra.toUpperCase());

export default function DistribuidoraIndiaMendoza() {

  // --- ESTADOS DE ENVÍO Y COMPRA ---
  const [metodoEnvio, setMetodoEnvio] = useState('retiro'); 
  const [direccion, setDireccion] = useState('');

  // --- ESTADOS DE NAVEGACIÓN ---
  const [vista, setVista] = useState<'inicio' | 'catalogo' | 'nosotros' | 'contacto'>('inicio');

  // --- ESTADOS DE PRODUCTOS Y CARRITO ---
  const [productosBase, setProductosBase] = useState<Producto[]>([]);
  const [categoriasBase, setCategoriasBase] = useState<CategoriaBD[]>([]);
  // Ids de categorías apagadas con el ojito del sistema de gestión.
  const [categoriasOcultas, setCategoriasOcultas] = useState<Set<string>>(new Set());
  const [branding, setBranding] = useState<BrandingConfig>({ tema_activo: null, mensaje_tema: '', color_primario: '#111827', color_secundario: '#ffffff', imagen_fondo: null, imagen_banner: null });
  const colorPrincipal = branding.tema_activo ? branding.color_primario : "#000000";
  const [categoriaActiva, setCategoriaActiva] = useState<string>('todos');
  const [busquedaTermino, setBusquedaTermino] = useState('');
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [mostrarCarrito, setMostrarCarrito] = useState(false);
  const [notificacion, setNotificacion] = useState<string | null>(null);
  const [paginaActual, setPaginaActual] = useState(1);
  // A dónde dejar la vista al entrar al catálogo desde el buscador, una categoría
  // o un producto de la portada. Antes esto abría la ficha del producto; ahora
  // se posiciona la pantalla sobre su tarjeta (nombre, precio y agregar al
  // carrito), que es lo que pidió el usuario. Se consume una sola vez.
  const [destinoCatalogo, setDestinoCatalogo] = useState<DestinoCatalogo | null>(null);
  const productosPorPagina = 8;

  // --- ESTADO DE LA PORTADA CONFIGURADA DESDE EL SISTEMA ---
  const [filasNovedades, setFilasNovedades] = useState<ItemPortada[]>([]);
  const [filasOfertas, setFilasOfertas] = useState<ItemPortada[]>([]);
  const [bannersHero, setBannersHero] = useState<string[]>([]);
  // Evita el parpadeo inicial: hasta que no se sepa qué banners hay, no se pinta
  // ninguno (si no, se ve la imagen local y salta a la de la base un segundo).
  const [portadaResuelta, setPortadaResuelta] = useState(false);
  // La imagen fija del hero se ve un instante al cargar; a los pocos segundos
  // se activa la galería de fondo (con difuminado) sobre esa imagen.
  const [galeriaIniciada, setGaleriaIniciada] = useState(false);

  // --- ESTADO DEL SLIDER DE IMÁGENES DE FONDO ---
  const [imagenFondoIndex, setImagenFondoIndex] = useState(0);
  // Indice de la imagen que se esta yendo, para el desvanecido en dos capas
  const [imagenFondoPrevia, setImagenFondoPrevia] = useState<number | null>(null);
  // Ref espejo del indice: lo usa el intervalo sin depender del estado,
  // para que el temporizador no se reinicie en cada cambio de imagen.
  const imagenFondoIndexRef = useRef(0);
  imagenFondoIndexRef.current = imagenFondoIndex;
  const imagenesFondo = useMemo(() => [
    '/imagenes/banner.webp',
    '/imagenes/aromanza.webp',
    '/imagenes/sagrada-madre.webp',
    '/imagenes/iluminarte.webp',
    '/imagenes/bazar.webp'
  ], []);

  // Precargar la primera foto del hero apenas monta, en paralelo a la consulta a
  // Supabase. Así, cuando `portadaResuelta` se resuelve, la imagen ya está en
  // caché y el hero se pinta al instante sobre el fondo oscuro (sin esperar la
  // descarga). No pinta nada, solo calienta la caché: no genera parpadeo.
  useEffect(() => {
    const primera = imagenesFondo[0];
    if (!primera) return;
    const img = new window.Image();
    img.src = primera;
  }, [imagenesFondo]);

  // RECARGA SIEMPRE ARRIBA DEL TODO. Sin esto el navegador restaura la posición
  // del scroll anterior al recargar, y como además la SPA reinicia `vista` al
  // inicio, la página queda a media altura con el contenido ya distinto.
  //
  // Ojo: no alcanza con hacerlo una sola vez al montar. GSAP ScrollTrigger, en su
  // `_refreshAll`, vuelve a poner `history.scrollRestoration = 'auto'` y
  // reaplica su memoria de scroll (~1s después), deshaciendo el reset. Por eso
  // se reapunta varias veces durante los primeros segundos.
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
      // Las 5 consultas se disparan en paralelo: antes eran secuenciales y el
      // hero esperaba la SUMA de las tres. Ahora solo espera la más lenta.
      // No cambia la lógica posterior: mismos errores, mismos setters.
      const [stockRes, categoriasRes, portadaRes, subsRes, subsubsRes, brandingRes] = await Promise.all([
        supabase
          .from('stock')
          .select('*')
          .order('nombre', { ascending: true }),
        supabase
          .from('categorias')
          .select('*'),
        // Portada administrada desde el sistema de gestion.
        // Si la tabla todavia no existe o falla, la web sigue con los valores por defecto.
        supabase
          .from('portada_web')
          .select('*')
          .eq('activo', true)
          .order('orden', { ascending: true }),
        // Ojito del sistema de gestion: lo que este apagado no se muestra aca.
        supabase.from('subcategorias').select('*'),
        supabase.from('subsubcategorias').select('*'),
        // Branding tematico: si la tabla no existe, se ignora y la web sigue normal.
        supabase.from('configuracion_web').select('*').eq('id', 'config').single()
      ]);

      const { data, error } = stockRes;
      const { data: categorias, error: categoriasError } = categoriasRes;
      const { data: portada, error: portadaError } = portadaRes;
      const { data: subs } = subsRes;
      const { data: subsubs } = subsubsRes;
      const { data: brandingData, error: brandingError } = brandingRes;

      // Branding tematico: si la tabla no existe o falla, se ignora.
      if (!brandingError && brandingData) {
        setBranding({
          tema_activo: brandingData.tema_activo || null,
          mensaje_tema: brandingData.mensaje_tema || '',
          color_primario: brandingData.color_primario || '#111827',
          color_secundario: brandingData.color_secundario || '#ffffff',
          imagen_fondo: brandingData.imagen_fondo || null,
          imagen_banner: brandingData.imagen_banner || null
        });
      }

      // Ocultos en la web: una carpeta apagada saca TODOS sus productos, no
      // solo la carpeta. Si la columna visible_web todavia no existe en la
      // base, no hay nada oculto y se sigue mostrando todo como siempre.
      const catsOcultas = new Set(
        (categorias || []).filter((c: any) => c?.visible_web === false).map((c: any) => normalizarCategoria(c.id))
      );
      const clavesDeSub = (s: any) =>
        `${normalizarCategoria(s.categoria)}|${String(s.nombre ?? '').trim().toLowerCase()}`;
      const subsOcultas = new Set((subs || []).filter((s: any) => s?.visible_web === false).map(clavesDeSub));
      const subsubsOcultas = new Set(
        (subsubs || [])
          .filter((s: any) => s?.visible_web === false)
          .map((s: any) =>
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
        setFilasNovedades(filas.filter(f => f.tipo === 'novedad'));
        setFilasOfertas(filas.filter(f => f.tipo === 'oferta'));
        setBannersHero(
          portada
            .filter(f => f.tipo === 'banner' && f.imagen_url)
            .map(f => f.imagen_url as string)
        );
        setPortadaResuelta(true);
      }

      if (categoriasError) {
        console.error('Error cargando categorías:', categoriasError);
      } else if (categorias) {
        setCategoriasBase(categorias as CategoriaBD[]);
        // Ids apagados con el ojito: no se muestran en ningún lado de la web.
        setCategoriasOcultas(new Set(
          categorias.filter((c: any) => c?.visible_web === false).map((c: any) => normalizarCategoria(c.id))
        ));
      }
        
      if (error) {
        console.error("Detalle exacto de Supabase:", JSON.stringify(error, null, 2));
        return;
      }
      
      if (data) {
        const mapeados = data
          .filter((item: any) => !ocultaEnWeb(item))
          .map((item: any) => ({
          id: Number(item.id),
          nombre: item.nombre,
          precio: Number(item.precio_mayorista || 0),
          img: item.imagen_url || `https://picsum.photos/seed/${item.id}/300/300`,
          categoria: String(item.categoria || 'general').toLowerCase().trim(),
          subcategoria: item.subcategoria ? String(item.subcategoria).toLowerCase().trim() : undefined,
          subsubcategoria: item.subsubcategoria ? String(item.subsubcategoria).toLowerCase().trim() : undefined,
          descripcion: item.descripcion || 'Consulte variedades disponibles.',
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

  const conteoProductosPorCategoria = useMemo(() => {
    const conteos: Record<string, number> = {};
    productosBase.forEach(producto => {
      const categoria = normalizarCategoria(producto.categoria);
      if (!categoria) return;
      conteos[categoria] = (conteos[categoria] || 0) + 1;
    });
    return conteos;
  }, [productosBase]);

  // Categorías principales: vienen de Supabase (columna `es_principal`).
  // Si esa columna todavía no existe, se usan las 4 de fábrica con sus imágenes
  // locales; en cuanto exista, manda lo que se marque desde el sistema de gestión.
  const categoriasPrincipales = useMemo(() => {
    const marcadasTodas = categoriasBase.filter(categoria => categoria.es_principal === true);
    const marcadas = marcadasTodas.filter(categoria => !categoriasOcultas.has(normalizarCategoria(categoria.id)));
    const porDefecto = CATEGORIAS_PRINCIPALES;

    // Si hay marcas en la base manda lo que se ve; si todas quedaron ocultas,
    // la portada no muestra ninguna (no vuelve a aparecer la de fábrica).
    const base = marcadasTodas.length > 0
      ? marcadas
          .sort((a, b) => (Number(a.orden) || 0) - (Number(b.orden) || 0))
          .map((categoria) => {
            const id = normalizarCategoria(categoria.id);
            const deFabrica = porDefecto.find(c => c.id === id);
            const imagenSubida = String(categoria.imagen_url || '').trim();
            return {
              id,
              label: String(categoria.label || categoria.nombre || formatearCategoria(id)).trim(),
              // La imagen sale del sistema de gestión; si no hay, la local.
              imagen: imagenSubida || deFabrica?.imagen || '/imagenes/banner.webp',
              descripcion: deFabrica?.descripcion || '',
              count: 0
            };
          })
      : porDefecto;

    return base.map(categoria => ({
      ...categoria,
      count: conteoProductosPorCategoria[categoria.id] || 0
    }));
  }, [categoriasBase, categoriasOcultas, conteoProductosPorCategoria]);

  const categoriasAdicionales = useMemo(() => {
    const idsPrincipales = new Set(categoriasPrincipales.map(categoria => categoria.id));
    const categoriasPorId = new Map<string, { id: string; label: string; imagen: string }>();

    categoriasBase.forEach(categoria => {
      if (categoriasOcultas.has(normalizarCategoria(categoria.id))) return;
      const id = normalizarCategoria(categoria.id);
      if (!id || idsPrincipales.has(id)) return;
      const label = String(categoria.label || categoria.nombre || formatearCategoria(id)).trim();
      const imagenCategoria = String(categoria.imagen_url || '').trim();
      categoriasPorId.set(id, {
        id,
        label,
        imagen: imagenCategoria || productosBase.find(producto => normalizarCategoria(producto.categoria) === id)?.img || '/imagenes/banner.webp'
      });
    });

    productosBase.forEach(producto => {
      const id = normalizarCategoria(producto.categoria);
      if (!id || idsPrincipales.has(id) || categoriasPorId.has(id)) return;
      categoriasPorId.set(id, {
        id,
        label: formatearCategoria(id),
        imagen: producto.img || '/imagenes/banner.webp'
      });
    });

    return Array.from(categoriasPorId.values())
      .map(categoria => ({
        ...categoria,
        count: conteoProductosPorCategoria[categoria.id] || 0
      }))
      .sort((a, b) => a.label.localeCompare(b.label, 'es', { sensitivity: 'base' }));
  }, [categoriasBase, categoriasOcultas, conteoProductosPorCategoria, productosBase]);

  // Categorías para el carrusel grande: cada una con fotos de productos
  // reales que tiene adentro, para que se vea "de qué trata" la categoría.
  const categoriasCarrusel = useMemo(() => {
    const MAX_FOTOS = 10;

    return [...categoriasPrincipales, ...categoriasAdicionales]
      .map((categoria) => {
        const idCat = normalizarCategoria(categoria.id);
        const productos = productosBase
          .filter((p) => normalizarCategoria(p.categoria) === idCat)
          .filter((p) => p.img && !p.sin_stock)
          .slice(0, MAX_FOTOS)
          .map((p) => ({ id: p.id, nombre: p.nombre, img: p.img }));

        return { ...categoria, productos };
      })
      .filter((categoria) => categoria.productos.length > 0);
  }, [categoriasPrincipales, categoriasAdicionales, productosBase]);

  const abrirCategoria = (categoriaId: string) => {
    setCategoriaActiva(categoriaId);
    setBusquedaTermino('');
    setVista('catalogo');
    // Antes llevaba al top y dejaba la pantalla pegada arriba, sin productos a
    // la vista. Ahora baja hasta el arranque de la grilla de esa categoría.
    setDestinoCatalogo({ tipo: 'grid' });
  };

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

  // --- CRUCE ENTRE LA CONFIGURACION DE PORTADA Y EL CATALOGO ---
  // Las filas de portada_web guardan stock_id; el catalogo real ya esta mapeado.
  const resolverProductosPortada = useCallback((filas: ItemPortada[]) => {
    const resueltos: { producto: Producto; precioOferta?: number | null }[] = [];
    filas.forEach(fila => {
      if (fila.stock_id == null) return;
      const producto = productosBase.find(p => Number(p.id) === Number(fila.stock_id));
      if (!producto) return; // el producto fue borrado del stock
      resueltos.push({ producto, precioOferta: fila.precio_oferta ?? null });
    });
    return resueltos;
  }, [productosBase]);

  // Si el gestor no selecciono nada, se cae al criterio actual: los ultimos
  // por id, que es el mismo criterio que usa el catalogo para "novedades".
  const novedadesFinales = useMemo(() => {
    if (filasNovedades.length > 0) return resolverProductosPortada(filasNovedades);
    return [...productosBase]
      .sort((a, b) => Number(b.id) - Number(a.id))
      .slice(0, 12)
      .map(producto => ({ producto, precioOferta: null }));
  }, [filasNovedades, productosBase, resolverProductosPortada]);

  const ofertasFinales = useMemo(() => {
    if (filasOfertas.length === 0) return [];
    return resolverProductosPortada(filasOfertas);
  }, [filasOfertas, resolverProductosPortada]);

  // --- ACORDEÓN DE PRODUCTOS DESTACADOS / OFERTAS ---
  // Pool de candidatos: primero las ofertas (con precio especial), luego los
  // destacados/novedades, y se completa con productos del catálogo si faltan.
  const poolAcordeaProductos = useMemo(() => {
    const vistos = new Set<number>();
    const pool: Producto[] = [];
    const agregar = (p?: Producto) => {
      if (p && p.img && !vistos.has(p.id)) { vistos.add(p.id); pool.push(p); }
    };
    ofertasFinales.forEach((x) => agregar(x.producto));
    novedadesFinales.forEach((x) => agregar(x.producto));
    if (pool.length < 6) {
      [...productosBase].sort(() => Math.random() - 0.5).forEach((p) => agregar(p));
    }
    return pool;
  }, [ofertasFinales, novedadesFinales, productosBase]);

  // Selección visible en el acordeón: se baraja al azar y se vuelve a elegir
  // cada cierto tiempo para que no siempre se muestren los mismos productos.
  const ACORDEON_CANT = 6;
  const [accordionItems, setAccordionItems] = useState<Producto[]>([]);
  useEffect(() => {
    if (poolAcordeaProductos.length === 0) return;
    const elegir = () => {
      const barajado = [...poolAcordeaProductos].sort(() => Math.random() - 0.5);
      setAccordionItems(barajado.slice(0, Math.min(ACORDEON_CANT, barajado.length)));
    };
    elegir();
    const t = setInterval(elegir, 13000);
    return () => clearInterval(t);
  }, [poolAcordeaProductos]);

  // Un producto tocado en la portada (acordeón, novedades u ofertas): se entra
  // al catálogo y se deja la pantalla sobre su tarjeta, no en el top.
  const abrirProductoDesdePortada = useCallback((p: Producto) => {
    setBusquedaTermino('');
    setCategoriaActiva('todos');
    setVista('catalogo');
    setDestinoCatalogo({ tipo: 'producto', id: Number(p.id) });
  }, []);

  const abrirProductoAcordeon = useCallback((nombre: string) => {
    setBusquedaTermino(nombre);
    setVista('catalogo');
    const primero = productosBase.find(p => p.nombre === nombre);
    setDestinoCatalogo(primero
      ? { tipo: 'producto', id: Number(primero.id) }
      : { tipo: 'grid' });
  }, [productosBase]);

  // Se usan los banners que carga el gestor desde la base y, si no hay, los que
  // ya venían en /imagenes. Antes solo se mostraba uno u otro grupo según
  // hubiera banners, y eso provocaba un salto de imagen al cargar.
  const imagenesHeroFinales = useMemo(() => {
    const vistas = new Set<string>();
    return [...bannersHero, ...imagenesFondo].filter((src) => {
      if (!src || vistas.has(src)) return false;
      vistas.add(src);
      return true;
    });
  }, [bannersHero, imagenesFondo]);

  // La imagen fija (banner.webp) se ve apenas carga la página. A los 4s se
  // activa la galería de fondo, que arranca sobre esa imagen con difuminado.
  useEffect(() => {
    if (vista !== 'inicio') return;
    const t = setTimeout(() => setGaleriaIniciada(true), 4000);
    return () => clearTimeout(t);
  }, [vista]);

  // Efecto para pasar las imágenes de fondo cada 7 segundos. Solo corre cuando
  // la galería ya arrancó y Supabase resolvió la portada.
  useEffect(() => {
    if (vista === 'inicio' && portadaResuelta && galeriaIniciada && imagenesHeroFinales.length > 0) {
      const intervalo = setInterval(() => {
        // Dejamos la imagen actual como capa saliente y montamos la siguiente
        // encima, para que una se difumine mientras la otra entra.
        setImagenFondoPrevia(prev => prev ?? imagenFondoIndexRef.current);
        setImagenFondoIndex((prev) => (prev + 1) % imagenesHeroFinales.length);
      }, 7000); // 7 segundos entre imagenes
      return () => clearInterval(intervalo);
    }
  }, [vista, imagenesHeroFinales.length, portadaResuelta, galeriaIniciada]);

  // Cuando termina la transición retiramos la capa vieja del DOM
  useEffect(() => {
    if (imagenFondoPrevia === null) return;
    const t = setTimeout(() => setImagenFondoPrevia(null), DURACION_TRANSICION_FONDO + 100);
    return () => clearTimeout(t);
  }, [imagenFondoPrevia]);

  // Si cambian los banners administrados, reiniciar el indice para no quedar fuera de rango
  useEffect(() => {
    setImagenFondoIndex(0);
  }, [imagenesHeroFinales.length]);

  // Precargar la imagen siguiente para que el cambio de fondo sea fluido
  useEffect(() => {
    if (imagenesHeroFinales.length <= 1) return;
    const siguiente = imagenesHeroFinales[(imagenFondoIndex + 1) % imagenesHeroFinales.length];
    if (!siguiente) return;
    const img = new window.Image();
    img.src = siguiente;
  }, [imagenFondoIndex, imagenesHeroFinales]);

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
    <div style={{ position: 'relative', minHeight: '100vh', backgroundColor: branding.tema_activo ? branding.color_secundario : '#ffffff', color: '#1f2937', fontFamily: 'sans-serif', overflowX: 'hidden' }}>
      
      {branding.tema_activo && (
        <style>{`
          :root {
            --tema-color: ${branding.color_primario};
            --tema-secundario: ${branding.color_secundario};
          }
          .tema-banner {
            background: linear-gradient(135deg, ${branding.color_primario}22, ${branding.color_secundario});
          }
          .tema-boton {
            background-color: ${branding.color_primario} !important;
            border-color: ${branding.color_primario} !important;
            color: ${branding.color_secundario} !important;
          }
          .tema-boton:hover {
            opacity: 0.9;
          }
          .tema-mensaje {
            color: ${branding.color_primario};
            font-weight: 800;
          }
        `}</style>
      )}
      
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
        /* Transicion del fondo del hero: la entrante entra en foco (desde
           desenfocada) y la saliente se desenfoca mientras se va, en vez de un
           corte seco entre fotos. Se usan animaciones (y no transiciones)
           porque cada capa es un elemento nuevo: React lo monta de cero. */
        @keyframes heroEntra {
          from { opacity: 0; transform: scale(1.06); filter: blur(10px); }
          to   { opacity: 1; transform: scale(1); filter: blur(0); }
        }
        @keyframes heroSale {
          from { opacity: 1; transform: scale(1); filter: blur(0); }
          to   { opacity: 0; transform: scale(1.02); filter: blur(10px); }
        }
        .hero-fondo {
          will-change: opacity, filter, transform;
          backface-visibility: hidden;
        }
        .hero-fondo-activo {
          opacity: 1;
          animation: heroEntra ${DURACION_TRANSICION_FONDO}ms cubic-bezier(0.33, 0, 0.2, 1) both;
        }
        .hero-fondo-saliente {
          opacity: 0;
          animation: heroSale ${DURACION_TRANSICION_FONDO}ms cubic-bezier(0.33, 0, 0.2, 1) both;
        }
        /* Si el visitante prefiere menos movimiento, fades simples sin difuminado */
        @media (prefers-reduced-motion: reduce) {
          .hero-fondo-activo, .hero-fondo-saliente {
            animation-duration: 600ms;
          }
          .hero-fondo-saliente { display: none; }
        }
        .portada-card-marca,
        .portada-card-categoria {
          position: relative;
          display: block;
          width: 100%;
          overflow: hidden;
          cursor: pointer;
          border: 2px solid transparent;
          background-size: cover;
          background-position: center;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
          transition: transform 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease;
        }
        .portada-card-marca {
          height: 260px;
          border-radius: 20px;
          padding: 0;
          text-align: left;
        }
        .portada-card-categoria {
          min-height: 180px;
          border-radius: 18px;
          padding: 0;
          text-align: left;
          background-color: #1f2937;
        }
        .portada-card-marca::before,
        .portada-card-categoria::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, rgba(0, 0, 0, 0.05) 20%, rgba(0, 0, 0, 0.78) 100%);
          z-index: 1;
        }
        .portada-card-marca > *,
        .portada-card-categoria > * {
          position: relative;
          z-index: 2;
        }
        .portada-card-marca:hover,
        .portada-card-marca:focus-visible,
        .portada-card-categoria:hover,
        .portada-card-categoria:focus-visible {
          transform: translateY(-5px);
          border-color: #000000;
          box-shadow: 0 14px 30px rgba(217, 119, 6, 0.25);
          outline: none;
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
          productos={productosBase}
          onElegirProducto={(p: Producto) => {
            // El término del navbar es estado local de BuscarCatalogo y nunca
            // llega a `busquedaTermino` (ese es el filtro del catálogo). Se
            // limpian categoría y término para garantizar que el producto esté
            // entre los filtrados, y se deja la pantalla parada sobre su
            // tarjeta. Antes, además de limpiar, abría la ficha del producto.
            setCategoriaActiva('todos');
            setBusquedaTermino('');
            setVista('catalogo');
            setDestinoCatalogo({ tipo: 'producto', id: Number(p.id) });
          }}
          onVerTodos={(terminoBusqueda: string) => {
            setBusquedaTermino(terminoBusqueda);
            setVista('catalogo');
            // Si el término coincide con algo se baja hasta ese producto; si no,
            // hasta el arranque de la grilla con los resultados. Se busca sobre
            // productosBase (no sobre productosFiltrados, que depende del
            // término viejo); si el producto no sobrevive a los filtros del
            // catálogo, CatalogoView cae al grid por su cuenta.
            const primero = productosBase.find(p =>
              p.nombre.toLowerCase().includes(terminoBusqueda.toLowerCase().trim()));
            setDestinoCatalogo(primero
              ? { tipo: 'producto', id: Number(primero.id) }
              : { tipo: 'grid' });
          }}
        />

      {branding.tema_activo && branding.mensaje_tema && (
        <div style={{
          backgroundColor: branding.color_primario,
          color: branding.color_secundario,
          textAlign: 'center',
          padding: '12px 16px',
          fontSize: '1.1rem',
          fontWeight: 900,
          letterSpacing: '0.05em',
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
        }}>
          {branding.mensaje_tema}
        </div>
      )}
        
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
                
                {/* Capa de fondo propio del hero (detrás de todo, z-index -5).
                   Mientras no hay ninguna foto, se ve este panel oscuro elegante
                   en vez de gris. Va como capa negativa porque el <section> es
                   position:relative con z-index:auto: un background en el section
                   taparía las fotos (que tienen z-index negativo). */}
                <div aria-hidden="true" style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  backgroundColor: branding.tema_activo ? branding.color_secundario : '#1c1917',
                  backgroundImage: branding.tema_activo && branding.imagen_fondo
                    ? `url("${branding.imagen_fondo}")`
                    : branding.tema_activo 
                      ? `linear-gradient(135deg, ${branding.color_primario}33, ${branding.color_secundario})`
                      : 'linear-gradient(135deg, #1c1917 0%, #292524 55%, #1c1917 100%)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  zIndex: -5
                }} />

                {/* Imagen fija del hero: se muestra de inmediato al cargar, sin
                    esperar a Supabase (es local, liviana y precargada). La galería
                    de fondo entra encima con difuminado cuando arranca. */}
                <img
                  src={IMAGEN_FIJA_HERO}
                  alt=""
                  aria-hidden="true"
                  fetchPriority="high"
                  decoding="async"
                  className="hero-fondo"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center',
                    zIndex: -4
                  }}
                />

                {/* Carrusel de Imágenes de Fondo.
                    Solo se montan la imagen activa y la que se va: cargar todas
                    juntas saturaba el ancho de banda. Al montar dos capas una
                    sobre otra se logra el desvanecido con difuminado. */}
                {portadaResuelta && galeriaIniciada && imagenesHeroFinales[imagenFondoPrevia ?? 0] && imagenFondoPrevia !== null && (
                  <img
                    key={`previa-${imagenFondoPrevia}-${imagenFondoIndex}`}
                    src={imagenesHeroFinales[imagenFondoPrevia]}
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    className="hero-fondo hero-fondo-saliente"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: 'center',
                      zIndex: -3
                    }}
                  />
                )}

                {portadaResuelta && galeriaIniciada && imagenesHeroFinales[imagenFondoIndex] && (
                <img
                  key={`activa-${imagenFondoIndex}`}
                  src={imagenesHeroFinales[imagenFondoIndex]}
                  alt="Distribuidora India"
                  fetchPriority="high"
                  decoding="async"
                  className="hero-fondo hero-fondo-activo"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center',
                    zIndex: -2
                  }}
                />
                )}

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

              {/* CARRUSEL GRANDE DE CATEGORÍAS CON FOTOS DE PRODUCTOS */}
              <CarruselCategorias
                categorias={categoriasCarrusel}
                onClickCategoria={abrirCategoria}
                colorPrincipal={colorPrincipal}
              />

              {/* ACORDEÓN DE PRODUCTOS DESTACADOS / OFERTAS (React Bits) - a todo el
                  ancho en escritorio. Va fuera del contenedor de 1200px para ocupar
                  de lado a lado. Muestra pocos productos al azar (ofertas y
                  destacados) que van cambiando cada cierto tiempo; al pasar el
                  cursor se expande el panel y al hacer clic se abre el producto. */}
              {accordionItems.length > 0 && (
                <section style={{ width: '100%', padding: '0 clamp(16px, 1.6vw, 24px) 80px' }}>
                  <div style={{ marginBottom: '22px' }}>
                    <span style={{ color: '#b45309', fontSize: '0.75rem', fontWeight: '900', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                      Destacados y ofertas
                    </span>
                    <h2 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.4rem)', color: '#111827', fontWeight: '900', margin: '8px 0 0' }}>
                      Imperdibles de la semana
                    </h2>
                  </div>
                  <AccordionGallery
                    items={accordionItems.map((p) => ({ image: p.img, label: p.nombre, alt: p.nombre }))}
                    defaultIndex={0}
                    accentColor="#fbbf24"
                    overlayColor="#0a0713"
                    textColor="#ffffff"
                    grayscale={true}
                    trigger="hover"
                    orientation="horizontal"
                    height={440}
                    gap={10}
                    radius={18}
                    expandRatio={0.42}
                    onItemClick={(_index: number, item: any) => abrirProductoAcordeon(item.label)}
                  />
                </section>
              )}

              {/* CATEGORÍAS PRINCIPALES - GRANDE 2x2 CON ICONOS */}
              <PortadaCategorias
                categorias={categoriasPrincipales}
                onClickCategoria={abrirCategoria}
              />

              {/* ÚLTIMOS INGRESOS - CARRUSEL AUTOMÁTICO */}
              {novedadesFinales.length > 0 && (
                <CarruselNovedades
                  items={novedadesFinales}
                  onAgregar={agregarAlCarrito}
                  onVerProducto={(p) => {
                    if (p === null) { abrirCategoria('todos'); return; }
                    abrirProductoDesdePortada(p);
                  }}
                  colorPrincipal={colorPrincipal}
                />
              )}

              {/* OFERTAS IMPERDIBLES */}
              {ofertasFinales.length > 0 && (
                <CarruselNovedades
                  items={ofertasFinales}
                  onAgregar={agregarAlCarrito}
                  onVerProducto={(p) => {
                    if (p === null) { abrirCategoria('todos'); return; }
                    abrirProductoDesdePortada(p);
                  }}
                  colorPrincipal="#ef4444"
                  titulo="Ofertas"
                  subtitulo="¡Ofertas imperdibles!"
                  descripcion="Productos con precio especial por tiempo limitado."
                  badgeTexto="Oferta"
                />
              )}

              {categoriasAdicionales.length > 0 && (
                <section style={{ padding: '0 clamp(16px, 1.6vw, 24px) 85px', margin: '0 auto' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '20px', flexWrap: 'wrap', marginBottom: '28px' }}>
                    <div>
                      <span style={{ color: '#b45309', fontSize: '0.75rem', fontWeight: '900', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                        Catálogo completo
                      </span>
                      <h2 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.4rem)', color: '#111827', fontWeight: '900', margin: '8px 0 6px' }}>
                        Demás categorías
                      </h2>
                      <p style={{ color: '#6b7280', fontSize: '0.95rem', margin: 0 }}>
                        Elegí una categoría y encontrá todo lo que estás buscando.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => abrirCategoria('todos')}
                      style={{ backgroundColor: '#000000', color: '#ffffff', border: 'none', borderRadius: '999px', padding: '13px 20px', fontSize: '0.85rem', fontWeight: '800', cursor: 'pointer' }}
                    >
                      Ver todo el catálogo →
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                    {categoriasAdicionales.map((categoria) => (
                      <button
                        key={categoria.id}
                        type="button"
                        className="portada-card-categoria"
                        aria-label={`Ver categoría ${categoria.label}`}
                        onClick={() => abrirCategoria(categoria.id)}
                        style={{ backgroundImage: `url("${categoria.imagen}")` }}
                      >
                        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '16px', color: '#ffffff', background: 'linear-gradient(180deg, transparent 25%, rgba(0,0,0,0.82) 100%)' }}>
                          <span style={{ color: '#fbbf24', fontSize: '0.72rem', fontWeight: '900' }}>
                            {categoria.count} {categoria.count === 1 ? 'producto' : 'productos'}
                          </span>
                          <h3 style={{ margin: '5px 0 4px', fontSize: '1rem', fontWeight: '900', lineHeight: 1.2 }}>
                            {categoria.label}
                          </h3>
                          <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.75rem', fontWeight: '700' }}>
                            Explorar →
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <section style={{ padding: '70px clamp(16px, 1.6vw, 24px)', margin: '0 auto' }}>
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
              destinoCatalogo={destinoCatalogo}
              onConsumidoDestino={() => setDestinoCatalogo(null)}
            />
          )}

          {vista === 'nosotros' && (
            <NosotrosView azulModerno={colorPrincipal} />
          )}

          {vista === 'contacto' && (
            <ContactoView azulModerno={colorPrincipal} />
          )}

          <section style={{ padding: '40px clamp(16px, 1.6vw, 24px)', margin: '0 auto', marginBottom: '60px' }}>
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