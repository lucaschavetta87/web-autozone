"use client";

import React, { useEffect, useState } from 'react';
import { FaTimes, FaUserCircle, FaCheckCircle } from 'react-icons/fa';
import type { ClienteWeb } from '../lib/precios';

interface Props {
  cliente: ClienteWeb;
  obligatorio?: boolean;
  onGuardado: (cliente: ClienteWeb) => void;
  onCerrar: () => void;
}

export default function PerfilClienteModal({
  cliente,
  obligatorio = false,
  onGuardado,
  onCerrar,
}: Props) {
  const [nombre, setNombre] = useState(cliente.nombre || '');
  const [apellido, setApellido] = useState(cliente.apellido || '');
  const [telefono, setTelefono] = useState(cliente.telefono || '');
  const [domicilio, setDomicilio] = useState(cliente.domicilio || '');
  const [localidad, setLocalidad] = useState(cliente.localidad || '');
  const [codigoPostal, setCodigoPostal] = useState(cliente.codigo_postal || '');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    setNombre(cliente.nombre || '');
    setApellido(cliente.apellido || '');
    setTelefono(cliente.telefono || '');
    setDomicilio(cliente.domicilio || '');
    setLocalidad(cliente.localidad || '');
    setCodigoPostal(cliente.codigo_postal || '');
  }, [cliente]);

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '12px 14px',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#f8fafc',
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box',
    fontSize: '0.95rem',
    marginTop: '6px',
  };

  const guardar = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!nombre.trim() || !apellido.trim() || !telefono.trim()) {
      setError('Nombre, apellido y teléfono son obligatorios.');
      return;
    }

    setGuardando(true);
    try {
      const respuesta = await fetch('/api/clientes/perfil', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          apellido,
          telefono,
          domicilio,
          localidad,
          codigo_postal: codigoPostal,
        }),
      });

      const datos = await respuesta.json();
      if (!respuesta.ok || !datos?.cliente) {
        setError(datos?.error || 'No se pudo guardar el perfil.');
        return;
      }

      setGuardado(true);
      onGuardado(datos.cliente as ClienteWeb);
      setTimeout(() => onCerrar(), 700);
    } catch (err) {
      console.error(err);
      setError('Error de conexión. Intentá nuevamente.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 7000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(2, 6, 23, 0.72)',
        backdropFilter: 'blur(5px)',
        padding: '18px',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Mi perfil"
    >
      <div
        style={{
          width: '100%',
          maxWidth: '560px',
          maxHeight: '92vh',
          overflowY: 'auto',
          backgroundColor: '#ffffff',
          borderRadius: '22px',
          boxShadow: '0 30px 70px -20px rgba(0,0,0,0.5)',
          border: '1px solid #e2e8f0',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '22px 24px',
            borderBottom: '1px solid #e2e8f0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {cliente.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cliente.avatar_url}
                alt={cliente.nombre || 'Cliente'}
                style={{ width: '46px', height: '46px', borderRadius: '50%', objectFit: 'cover' }}
              />
            ) : (
              <FaUserCircle size={42} color="#94a3b8" />
            )}
            <div>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, color: '#0f172a' }}>
                Mis datos
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '0.85rem', color: '#64748b' }}>
                {cliente.email || 'Cuenta de Google'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              border: 'none',
              backgroundColor: '#f1f5f9',
              color: '#64748b',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FaTimes />
          </button>
        </div>

        <form onSubmit={guardar} style={{ padding: '22px 24px 26px' }}>
          {obligatorio && (
            <div
              style={{
                backgroundColor: '#fff7ed',
                border: '1px solid #fed7aa',
                color: '#9a3412',
                borderRadius: '12px',
                padding: '12px 14px',
                fontSize: '0.88rem',
                fontWeight: 700,
                marginBottom: '18px',
              }}
            >
              Completá tu perfil para poder confirmar pedidos con precio mayorista.
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '14px',
            }}
          >
            <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#475569' }}>
              NOMBRE *
              <input style={inputStyle} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Juan" />
            </label>
            <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#475569' }}>
              APELLIDO *
              <input style={inputStyle} value={apellido} onChange={(e) => setApellido(e.target.value)} placeholder="Ej: Pérez" />
            </label>
          </div>

          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginTop: '14px' }}>
            TELÉFONO (WHATSAPP) *
            <input style={inputStyle} value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="Ej: 261 555 5555" />
          </label>

          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginTop: '14px' }}>
            DOMICILIO (OPCIONAL)
            <input style={inputStyle} value={domicilio} onChange={(e) => setDomicilio(e.target.value)} placeholder="Calle y número" />
          </label>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '14px',
              marginTop: '14px',
            }}
          >
            <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#475569' }}>
              LOCALIDAD (OPCIONAL)
              <input style={inputStyle} value={localidad} onChange={(e) => setLocalidad(e.target.value)} placeholder="Ej: Las Heras" />
            </label>
            <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#475569' }}>
              CÓDIGO POSTAL (OPCIONAL)
              <input style={inputStyle} value={codigoPostal} onChange={(e) => setCodigoPostal(e.target.value)} placeholder="Ej: 5539" />
            </label>
          </div>

          {error && (
            <p style={{ color: '#dc2626', fontWeight: 700, fontSize: '0.88rem', marginTop: '16px' }}>
              {error}
            </p>
          )}

          {guardado && (
            <p style={{ color: '#16a34a', fontWeight: 800, fontSize: '0.9rem', marginTop: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FaCheckCircle /> Datos guardados.
            </p>
          )}

          <button
            type="submit"
            disabled={guardando}
            style={{
              width: '100%',
              marginTop: '20px',
              padding: '15px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: guardando ? '#94a3b8' : '#DC2626',
              color: '#ffffff',
              fontWeight: 900,
              fontSize: '0.98rem',
              cursor: guardando ? 'not-allowed' : 'pointer',
            }}
          >
            {guardando ? 'Guardando...' : 'Guardar mis datos'}
          </button>
        </form>
      </div>
    </div>
  );
}
