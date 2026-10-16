"use client";
import React from 'react';
import { FaShoppingCart } from 'react-icons/fa';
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

  // El menú se abre con el botón de la barra; el clic fuera o Escape lo cierra
  // (eso ya lo resuelve CardNav). Solo guardamos el estado para el buscador.
  return (
    <div className="barra-india">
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
            onClick={(e) => { e.preventDefault(); setVista('inicio'); }}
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
            <div className="barra-india__buscador">
              <BuscarCatalogo
                productos={productos}
                onElegirProducto={onElegirProducto}
                onVerTodos={onVerTodos}
              />
            </div>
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