"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FaSearch, FaArrowRight } from 'react-icons/fa';

interface ProductoBuscable {
  id: number | string;
  nombre: string;
  precio?: number;
  img?: string;
  categoria?: string;
  variedades?: unknown[];
  sin_stock?: boolean;
}

interface BuscarCatalogoProps {
  productos: ProductoBuscable[];
  onElegirProducto: (producto: ProductoBuscable) => void;
  onVerTodos: (termino: string) => void;
  senalApertura?: number;
  onEstadoCambio?: (abierto: boolean) => void;
}

const MAX_RESULTADOS = 8;
const normalizar = (texto: string) =>
  String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export default function BuscarCatalogo({
  productos,
  onElegirProducto,
  onVerTodos,
  senalApertura,
  onEstadoCambio
}: BuscarCatalogoProps) {
  const [abierto, setAbierto] = useState(false);
  const [termino, setTermino] = useState('');
  const [resaltado, setResaltado] = useState(0);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const onEstadoCambioRef = useRef(onEstadoCambio);
  onEstadoCambioRef.current = onEstadoCambio;

  const coincidencias = useMemo(() => {
    const q = normalizar(termino.trim());
    if (q.length < 2) return [];
    return (productos || [])
      .filter((p) => {
        const nombre = normalizar(p.nombre);
        if (nombre.includes(q)) return true;
        return normalizar(p.categoria || '').includes(q);
      })
      .sort((a, b) =>
        String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es', {
          sensitivity: 'base'
        })
      );
  }, [termino, productos]);

  const resultados = useMemo(() => {
    if (termino.trim().length < 2) return [];
    if (coincidencias.length === 0) return [];
    return coincidencias.slice(0, MAX_RESULTADOS);
  }, [coincidencias, termino]);

  useEffect(() => {
    setResaltado(0);
  }, [termino]);

  useEffect(() => {
    if (!senalApertura) return;
    inputRef.current?.focus();
    setAbierto(true);
  }, [senalApertura]);

  useEffect(() => {
    onEstadoCambioRef.current?.(abierto);
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return;
    const alClicarFuera = (e: MouseEvent) => {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        setAbierto(false);
      }
    };
    document.addEventListener('mousedown', alClicarFuera);
    return () => document.removeEventListener('mousedown', alClicarFuera);
  }, [abierto]);

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      const esCampo = ['INPUT', 'TEXTAREA', 'SELECT'].includes(
        (e.target as HTMLElement)?.tagName || ''
      );
      if (e.key === '/' && !esCampo) {
        e.preventDefault();
        inputRef.current?.focus();
        setAbierto(true);
      }
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, []);

  const elegir = (producto: ProductoBuscable) => {
    onElegirProducto(producto);
    setAbierto(false);
    setTermino('');
    inputRef.current?.blur();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setAbierto(false);
      inputRef.current?.blur();
      return;
    }
    if (resultados.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setResaltado((i) => Math.min(i + 1, resultados.length - 1));
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setResaltado((i) => Math.max(i - 1, 0));
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (resultados[resaltado]) elegir(resultados[resaltado]);
      else if (termino.trim().length >= 2) {
        onVerTodos(termino.trim());
        setAbierto(false);
      }
    }
  };

  const hayConsulta = termino.trim().length >= 2;
  const mostrarPanel = abierto && hayConsulta;

  return (
    <div
      ref={contenedorRef}
      className="buscador-nav"
      style={{ position: 'relative', width: '100%' }}
    >
      <style>{`
        .buscador-nav {
          display: block;
          width: 100%;
        }

        .busc-campo {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          height: 42px;
          padding: 0 14px;
          background: #18181B;
          border: 1px solid #27272A;
          border-radius: 6px;
          transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
        }

        .busc-campo:focus-within {
          background: #1F1F23;
          border-color: #DC2626;
          box-shadow: 0 0 0 2px rgba(220, 38, 38, 0.22);
        }

        .busc-campo input {
          flex: 1;
          min-width: 0;
          background: transparent;
          border: none;
          outline: none;
          color: #FFFFFF;
          font-size: 0.9rem;
          font-family: inherit;
        }

        .busc-campo input::placeholder {
          color: #9CA3AF;
          opacity: 1;
        }

        .busc-panel {
          position: absolute;
          top: calc(100% + 8px);
          left: 0;
          right: 0;
          background: #121215;
          border-radius: 8px;
          box-shadow: 0 24px 50px rgba(0, 0, 0, 0.75);
          border: 1px solid #27272A;
          overflow: hidden;
          z-index: 1200;
        }

        .busc-item {
          display: flex;
          align-items: center;
          gap: 11px;
          width: 100%;
          text-align: left;
          padding: 10px 12px;
          border: none;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
          background: transparent;
          cursor: pointer;
          transition: background-color 0.15s ease;
        }

        .busc-item:last-child {
          border-bottom: none;
        }

        .busc-item:hover,
        .busc-item.activo {
          background: #1F1F23;
        }

        .busc-item img {
          width: 42px;
          height: 42px;
          border-radius: 6px;
          object-fit: cover;
          flex-shrink: 0;
          background: #18181B;
          border: 1px solid #27272A;
        }
      `}</style>

      <div className="busc-campo">
        <FaSearch size={14} color="#9CA3AF" style={{ flexShrink: 0 }} />
        <input
          ref={inputRef}
          type="text"
          value={termino}
          placeholder="¿Qué buscas hoy?"
          aria-label="¿Qué buscas hoy?"
          onChange={(e) => {
            setTermino(e.target.value);
            setAbierto(true);
          }}
          onFocus={() => setAbierto(true)}
          onKeyDown={onKeyDown}
        />
      </div>

      {mostrarPanel && (
        <div className="busc-panel">
          {resultados.length === 0 ? (
            <div
              style={{
                padding: '20px 16px',
                textAlign: 'center',
                color: '#9CA3AF',
                fontSize: '0.85rem'
              }}
            >
              No encontramos “{termino.trim()}”
            </div>
          ) : (
            <>
              <div
                style={{
                  maxHeight: '52vh',
                  overflowY: 'auto'
                }}
              >
                {resultados.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`busc-item ${i === resaltado ? 'activo' : ''}`}
                    onClick={() => elegir(p)}
                    onMouseEnter={() => setResaltado(i)}
                  >
                    {p.img ? (
                      <img src={p.img} alt="" loading="lazy" />
                    ) : (
                      <span
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 6,
                          background: '#18181B',
                          border: '1px solid #27272A',
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.05rem'
                        }}
                      >
                        📦
                      </span>
                    )}

                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span
                        style={{
                          display: 'block',
                          fontSize: '0.86rem',
                          fontWeight: 700,
                          color: '#F4F4F5',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {p.nombre}
                      </span>
                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 7,
                          fontSize: '0.74rem',
                          color: '#9CA3AF',
                          marginTop: 2
                        }}
                      >
                        {p.sin_stock ? (
                          <span style={{ color: '#EF4444', fontWeight: 700 }}>Sin stock</span>
                        ) : (
                          <span style={{ fontWeight: 800, color: '#EF4444' }}>
                            ${Number(p.precio || 0).toLocaleString('es-AR')}
                          </span>
                        )}
                        {(p.variedades?.length || 0) > 0 && (
                          <span>· {p.variedades!.length} variedades</span>
                        )}
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              {coincidencias.length > resultados.length && (
                <button
                  type="button"
                  onClick={() => {
                    onVerTodos(termino.trim());
                    setAbierto(false);
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    padding: '12px',
                    border: 'none',
                    borderTop: '1px solid #27272A',
                    background: '#18181B',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '0.83rem',
                    cursor: 'pointer',
                    fontFamily: 'inherit'
                  }}
                >
                  Ver todos los resultados ({coincidencias.length})
                  <FaArrowRight size={12} color="#EF4444" />
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}