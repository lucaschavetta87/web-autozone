"use client";
import React, { useState } from 'react';
import { FaShoppingCart, FaSearch } from 'react-icons/fa';
import BuscarCatalogo from './BuscarCatalogo';
import CardNav from './CardNav.jsx';
import { Dancing_Script } from 'next/font/google';

// Dancing Script: la caligráfica que más se parece al lettering del favicon.
const marcaFuente = Dancing_Script({ subsets: ['latin'], weight: ['400', '700'], display: 'swap' });

// CardNav viene en JS plano (código original de React Bits): TypeScript infiere
// mal sus props opcionales, así que lo usamos sin tipar.
const CardNavUI = CardNav as any;

type Vista = 'inicio' | 'catalogo' | 'nosotros' | 'contacto';

interface NavbarProps {
  vista: string;
  setVista: (vista: Vista) => void;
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
  // Las tarjetas del menú: una por sección. `id` es a dónde lleva cada enlace.
  const items = [
    {
      label: 'Inicio',
      description: 'Volvé a la portada y mirá lo nuevo.',
      links: [{ label: 'Ir al inicio', id: 'inicio' }],
    },
    {
      label: 'Tienda',
      description: 'Todos los productos, por marca y variedad.',
      links: [
        { label: 'Ver catálogo', id: 'catalogo' },
        { label: 'Novedades', id: 'catalogo' },
      ],
    },
    {
      label: 'Nosotros',
      description: 'Quiénes somos y cómo trabajamos.',
      links: [{ label: 'Conocé Distribuidora India', id: 'nosotros' }],
    },
    {
      label: 'Contacto',
      description: 'Escribinos y te asesoramos al toque.',
      links: [{ label: 'Ver contacto', id: 'contacto' }],
    },
  ];

  // Búsqueda en móvil: la lupa abre el cuadro del buscador (que en pantallas
  // chicas está oculto). `senalApertura` avisa a BuscarCatalogo para que
  // enfoque su input; `buscando` guarda el estado para ocultar lupa+logo.
  const [senalApertura, setSenalApertura] = useState(0);
  const [buscando, setBuscando] = useState(false);

  const abrirBusquedaMovil = () => {
    setSenalApertura((n) => n + 1);
    setBuscando(true);
  };

  // El logo siempre vuelve a la portada Y arriba del todo. Si ya estábamos en
  // inicio el scroll es suave; si veníamos de otra vista va instantáneo, porque
  // GSAP/ScrollTrigger puede "cancelar" el scroll suave al repintar el DOM.
  const irAlInicio = (e: React.MouseEvent) => {
    e.preventDefault();
    const yaEnInicio = vista === 'inicio';
    setVista('inicio');
    if (yaEnInicio) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
      setTimeout(() => window.scrollTo({ top: 0, behavior: 'auto' }), 250);
    }
  };

  // El menú se abre con el botón de la barra; el clic fuera o Escape lo cierra
  // (eso ya lo resuelve CardNav). Solo guardamos el estado para el buscador.
  return (
    <div className="barra-india" data-buscando={buscando ? '' : undefined}>
      <style>{`
        /* Barra superior: la barra de CardNav ocupa todo el ancho de la pantalla y
           dentro va [menú] [logo + título + buscador] [carrito]. */
        .barra-india {
          position: fixed;
          top: 14px;
          left: 0;
          right: 0;
          z-index: 100;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0 14px;
          pointer-events: none;
        }
        .barra-india > * { pointer-events: auto; }
        /* Ancho con vw (no con %) para que no dependa del contenedor. */
        .barra-india > .card-nav { width: calc(100vw - 28px); max-width: none; }

        /* El buscador va en la columna del medio, o sea CENTRADO en la barra. El
           logo+título queda a su izquierda, centrado en el espacio entre el
           botón de menú y el buscador. En pantallas chicas no entra: se usa
           el atajo "/" (ver BuscarCatalogo). */
        .barra-india__buscador {
          grid-column: 2;
          justify-self: center;
          display: none;
          width: clamp(180px, 22vw, 380px);
        }
        @media (min-width: 901px) {
          .barra-india__buscador { display: block; }
        }

        /* Lupa de búsqueda: solo en móvil/tablet (hasta 900px), al lado del
           botón de menú. En escritorio no existe: el cuadro ya está siempre
           visible, así que la lupa nace oculta. */
        .barra-india__lupa {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          display: none;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border: 0;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.08);
          color: #fdfdff;
          cursor: pointer;
          z-index: 30;
          transition: background 0.15s ease;
        }
        @media (max-width: 900px) {
          .barra-india__lupa { display: inline-flex; }
          .barra-india__lupa:hover { background: rgba(255, 255, 255, 0.16); }

          /* El menú, en angosto, queda a la derecha (CardNav usa data-narrow):
             la lupa se posa a su izquierda. En tablet (588–900px) el menú está
             a la izquierda y la lupa, a su derecha. */
          .card-nav[data-narrow] .barra-india__lupa { right: 56px; left: auto; }
          .card-nav:not([data-narrow]) .barra-india__lupa { left: 56px; right: auto; }

          /* En tablet (588–900px) la lupa queda a la derecha del menú, pero el
             logo venía centrado en su columna y se le montaba encima. Se corre
             a la derecha para dejarle aire a la lupa. */
          .card-nav:not([data-narrow]) .card-nav__logo {
            justify-self: start;
            padding-left: 48px;
          }

          /* Con el buscador abierto en móvil: se ocultan lupa y logo+nombre, y
             el cuadro reemplaza al logo ocupando el centro de la barra. Que
             todo esto viva SOLO en el media query es clave: en escritorio el
             estado "buscando" también cambia (al enfocar el input) y no debe
             mover nada.
             Se oculta el .card-nav__logo entero (el ancla de la grilla), no solo
             la marca: si el ancla quedara como ítem de grilla en la columna 1,
             el buscador de "grid-column: 1 / -1" caería a una SEGUNDA fila y
             quedaba colgando por debajo de la barra. */
          .barra-india[data-buscando] .barra-india__lupa { display: none; }
          .barra-india[data-buscando] .card-nav__logo { display: none; }
          .barra-india[data-buscando] .barra-india__buscador {
            display: block;
            grid-column: 1 / -1;
            justify-self: stretch;
            width: auto;
            margin: 0 14px;
          }
          /* display:block pisa el "display:none" de abajo de 901px; margin
             auto centra la píldora (que tiene max-width 360px) en el ancho
             disponible. */
          .barra-india[data-buscando] .buscador-nav {
            display: block;
            margin: 0 auto;
          }
        }

        /* Botón del carrito: más chico que el slot cta por defecto de
           CardNav (que usa toda la altura de la barra y 16px de padding).
           En pantallas angostas el botón va abajo del menú y sí ocupa todo
           el ancho, así que ahí se deja el tamaño original. */
        .barra-india .card-nav__cta {
          height: 40px;
          padding: 0 13px;
          font-size: 0.8rem;
          gap: 6px;
        }
        .barra-india .card-nav__cta--wide {
          height: 44px;
          padding: 0 13px;
          font-size: 0.85rem;
        }
        .barra-india .card-nav__cta--carrito {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .barra-india .card-nav__carrito-badge {
          min-width: 17px;
          height: 17px;
          padding: 0 4px;
          font-size: 0.62rem;
        }

        /* Deja aire arriba del contenido para que nada quede bajo la barra. */
        @media (min-width: 901px) {
          .barra-india + * { padding-top: 104px !important; }
        }
      `}</style>

      <CardNavUI
        theme="dark"
        surface="glass"
        openOn="click"
        cardEffect="rise"
        maxWidth={1680}
        cardHeight={150}
        menuLabel={false}
        intro
        ariaLabel="Navegación principal"
        logoAlt="Distribuidora India — ir al inicio"
        logoHref="#"
        logo={
          <span
            className="card-nav__marca"
            onClick={irAlInicio}
            style={{ cursor: 'pointer' }}
          >
            <img src="/PUEBLOSDELMUNDO.jpeg" alt="Pueblos del Mundo" />
            <span
              className="card-nav__marca-titulo"
              style={{ fontFamily: marcaFuente.style.fontFamily }}
            >
              Distribuidora India
            </span>
          </span>
        }
        centerExtra={
          onElegirProducto && onVerTodos && (
            <>
              <button
                type="button"
                className="barra-india__lupa"
                aria-label="Buscar productos"
                onClick={abrirBusquedaMovil}
              >
                <FaSearch size={16} />
              </button>
              <div className="barra-india__buscador">
                <BuscarCatalogo
                  productos={productos}
                  onElegirProducto={onElegirProducto}
                  onVerTodos={onVerTodos}
                  senalApertura={senalApertura}
                  onEstadoCambio={setBuscando}
                />
              </div>
            </>
          )
        }
        onLinkClick={(link: any) => {
          const destino = link?.id;
          if (destino) setVista(destino as Vista);
        }}
        cta={{
          label: (
            <span className="card-nav__cta--carrito">
              <FaShoppingCart size={14} />
              <span>Carrito</span>
              {cantidadTotal > 0 && <span className="card-nav__carrito-badge">{cantidadTotal}</span>}
            </span>
          ),
          onClick: () => setMostrarCarrito(true),
        }}
        items={items as any}
      />
    </div>
  );
}