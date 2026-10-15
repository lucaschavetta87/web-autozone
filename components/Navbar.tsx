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
        /* Barra superior flotante. Es un grid de 3 columnas (buscador /
           píldora / hueco) para que la píldora quede SIEMPRE centrada en la
           página: el buscador ocupa la columna izquierda sin empujarla. */
        .barra-india {
          position: fixed;
          top: 14px;
          left: 0;
          right: 0;
          z-index: 100;
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          padding: 0 14px;
          pointer-events: none;
        }
        .barra-india > * { pointer-events: auto; }
        .barra-india > .card-nav { grid-column: 2; width: min(780px, 100%); min-width: 0; }

        /* El buscador vive fuera de la barra: en pantallas chicas no entra y
           se usa el atajo "/" (ver BuscarCatalogo). Cuando aparece se
           alinea a la derecha de su columna, pegado a la píldora. */
        .barra-india__buscador {
          grid-column: 1;
          display: none;
          width: 300px;
          justify-self: end;
          margin-right: 12px;
        }
        @media (min-width: 1140px) {
          .barra-india__buscador { display: block; }
        }

        /* Deja aire arriba del contenido para que nada quede bajo la barra. */
        @media (min-width: 901px) {
          .barra-india + * { padding-top: 104px !important; }
        }
      `}</style>

      {onElegirProducto && onVerTodos && (
        <div className="barra-india__buscador">
          <BuscarCatalogo
            productos={productos}
            onElegirProducto={onElegirProducto}
            onVerTodos={onVerTodos}
          />
        </div>
      )}

      <CardNavUI
        theme="dark"
        surface="glass"
        openOn="click"
        cardEffect="rise"
        maxWidth={780}
        cardHeight={150}
        menuLabel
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
        onLinkClick={(link: any) => {
          const destino = link?.id;
          if (destino) setVista(destino as Vista);
        }}
        cta={{
          label: (
            <span className="card-nav__cta--carrito">
              <FaShoppingCart size={16} />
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