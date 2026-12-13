/**
 * @file Header.tsx
 * @description Encabezado superior unificado del panel de administración y operaciones de Marcom.
 * Incluye selector interactivo Multi-Cliente (Convenios) y Buscador Global en tiempo real.
 */

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Bell,
  ChevronDown,
  Building2,
  LogOut,
  Menu,
  Check,
  X,
  MapPin,
  Tv,
  ClipboardList,
  Handshake,
  ChevronRight,
  QrCode,
  Sparkles
} from "lucide-react";
import { NotificationsDropdown } from "./NotificationsDropdown";
import ThemeToggle from "./ThemeToggle";
import { authService, type Convenio } from "../services/auth";
import { inventoryService, type Ubicacion, type Activo } from "../services/inventory";
import { workOrdersService, type OrdenTrabajo } from "../services/workOrders";
import { useGlobalFilter } from "../utils/globalFilter";

interface HeaderProps {
  /** Título principal de la sección activa (ej. 'Panel Principal', 'Gestión de Inventario') */
  title: string;
  onToggleMobileSidebar?: () => void;
}

const SYSTEM_MODULES = [
  { label: "Panel Principal (Dashboard)", path: "/dashboard", keywords: "dashboard panel principal kpi mapa inicio" },
  { label: "Convenios de Clientes", path: "/agreements", keywords: "convenios clientes empresas rut credito contratos" },
  { label: "Cotizaciones (OC)", path: "/quotations", keywords: "cotizaciones orden compra oc presupuesto uf" },
  { label: "Inventario, Locales y Equipos", path: "/inventory", keywords: "inventario activos monitores pantallas locales bodegas eds qr" },
  { label: "Órdenes de Trabajo (OT)", path: "/work-orders", keywords: "ordenes trabajo ot terreno soporte tecnico firma" },
  { label: "Usuarios y Roles", path: "/users", keywords: "usuarios roles cuentas permisos 2fa mfa" },
  { label: "Auditoría y Bitácora Forense", path: "/auditoria", keywords: "auditoria bitacora logs seguridad sesiones" },
  { label: "Control de Facturación", path: "/facturacion", keywords: "facturacion facturas libro contable csv" },
];

export const Header: React.FC<HeaderProps> = ({ title, onToggleMobileSidebar }) => {
  const navigate = useNavigate();

  // Filtro global compartido entre vistas
  const {
    selectedConvenioId,
    selectedConvenioName,
    globalSearchQuery,
    setSelectedConvenio,
    setSearchQuery,
  } = useGlobalFilter();

  // Estado de apertura de paneles flotantes
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState<number>(3);
  const [isClientMenuOpen, setIsClientMenuOpen] = useState(false);
  const [clientFilterInput, setClientFilterInput] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Datos operacionales para el selector de clientes y búsqueda global
  const [agreements, setAgreements] = useState<Convenio[]>([]);
  const [locations, setLocations] = useState<Ubicacion[]>([]);
  const [assets, setAssets] = useState<Activo[]>([]);
  const [workOrders, setWorkOrders] = useState<OrdenTrabajo[]>([]);
  const [dataLoaded, setDataLoaded] = useState(false);

  const clientMenuRef = useRef<HTMLDivElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const currentUser = useMemo(() => {
    try {
      const u = localStorage.getItem("marcom_user");
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  }, []);

  // Carga de entidades para alimentar el selector "Todos los Clientes" y el buscador global
  const loadSearchAndClientData = async () => {
    try {
      const [agrs, locs, asts, wos] = await Promise.all([
        authService.getAgreements().catch(() => [] as Convenio[]),
        inventoryService.getLocations().catch(() => [] as Ubicacion[]),
        inventoryService.getAssets().catch(() => [] as Activo[]),
        workOrdersService.getWorkOrders().catch(() => [] as OrdenTrabajo[]),
      ]);
      setAgreements(agrs || []);
      setLocations(locs || []);
      setAssets(asts || []);
      setWorkOrders(wos || []);
      setDataLoaded(true);
    } catch {
      setDataLoaded(true);
    }
  };

  useEffect(() => {
    loadSearchAndClientData();
  }, []);

  // Cierre automático de menús al hacer clic fuera o presionar Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (clientMenuRef.current && !clientMenuRef.current.contains(e.target as Node)) {
        setIsClientMenuOpen(false);
      }
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsClientMenuOpen(false);
        setIsSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Filtrado de convenios dentro del dropdown "Todos los Clientes"
  const filteredDropdownAgreements = useMemo(() => {
    const q = clientFilterInput.trim().toLowerCase();
    if (!q) return agreements;
    return agreements.filter(
      (a) =>
        a.nombre_empresa.toLowerCase().includes(q) ||
        a.rut.toLowerCase().includes(q)
    );
  }, [agreements, clientFilterInput]);

  // Resultados categorizados para el Buscador Global
  const searchResults = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();

    // Si no hay texto escrito, mostrar resultados sugeridos / recientes para que al pinchar siempre muestre información útil
    if (!q) {
      return {
        isDefaultView: true,
        agreements: agreements.slice(0, 4),
        locations: locations.slice(0, 4),
        assets: assets.slice(0, 4),
        workOrders: workOrders.slice(0, 4),
        modules: SYSTEM_MODULES.slice(0, 5),
        totalMatches:
          agreements.length + locations.length + assets.length + workOrders.length,
      };
    }

    const matchedAgreements = agreements
      .filter(
        (a) =>
          a.nombre_empresa.toLowerCase().includes(q) ||
          a.rut.toLowerCase().includes(q)
      )
      .slice(0, 5);

    const matchedLocations = locations
      .filter(
        (l) =>
          l.nombre?.toLowerCase().includes(q) ||
          l.codigo_local?.toLowerCase().includes(q) ||
          l.comuna?.toLowerCase().includes(q) ||
          l.region?.toLowerCase().includes(q) ||
          l.direccion?.toLowerCase().includes(q) ||
          l.nombre_encargado?.toLowerCase().includes(q)
      )
      .slice(0, 6);

    const matchedAssets = assets
      .filter(
        (a) =>
          a.numero_serie?.toLowerCase().includes(q) ||
          a.codigo_qr?.toLowerCase().includes(q) ||
          a.estado_actual?.toLowerCase().includes(q) ||
          a.producto?.nombre?.toLowerCase().includes(q) ||
          a.producto?.sku?.toLowerCase().includes(q) ||
          a.ubicacion_actual?.nombre?.toLowerCase().includes(q)
      )
      .slice(0, 6);

    const matchedWorkOrders = workOrders
      .filter(
        (w) =>
          w.numero_orden?.toLowerCase().includes(q) ||
          w.estado?.toLowerCase().includes(q) ||
          w.notas?.toLowerCase().includes(q)
      )
      .slice(0, 5);

    const matchedModules = SYSTEM_MODULES.filter(
      (m) =>
        m.label.toLowerCase().includes(q) ||
        m.keywords.toLowerCase().includes(q)
    ).slice(0, 4);

    return {
      isDefaultView: false,
      agreements: matchedAgreements,
      locations: matchedLocations,
      assets: matchedAssets,
      workOrders: matchedWorkOrders,
      modules: matchedModules,
      totalMatches:
        matchedAgreements.length +
        matchedLocations.length +
        matchedAssets.length +
        matchedWorkOrders.length +
        matchedModules.length,
    };
  }, [globalSearchQuery, agreements, locations, assets, workOrders]);

  const handleLogout = async () => {
    try {
      if (currentUser) {
        await authService.registerAuditEvent({
          usuario_id: currentUser.id || currentUser.usuario_id,
          nombre_usuario: `${currentUser.nombre} ${currentUser.apellido}`.trim(),
          correo_usuario: currentUser.correo_electronico || currentUser.correo,
          rol_usuario: currentUser.rol,
          modulo: "SESION_AUTH",
          accion: "CIERRE_SESION",
          descripcion: "Cierre de sesión voluntario desde el encabezado de la plataforma",
          ruta_endpoint: "/logout",
          metodo_http: "POST",
          codigo_respuesta: 200,
        });
      }
    } catch {
      // No bloquear cierre de sesión si falla registro de auditoría
    }
    localStorage.removeItem("marcom_token");
    localStorage.removeItem("marcom_user");
    navigate("/login");
  };

  const handleSelectConvenio = (convenioId: string, convenioName: string) => {
    setSelectedConvenio(convenioId, convenioName);
    setIsClientMenuOpen(false);
  };

  return (
    <header className="top-app-header">
      {/* Título de la vista y bajada descriptiva */}
      <div className="header-title-box" style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        {onToggleMobileSidebar && (
          <button
            type="button"
            className="mobile-sidebar-toggle-btn"
            onClick={onToggleMobileSidebar}
            aria-label="Abrir menú de navegación"
            title="Menú"
          >
            <Menu size={22} />
          </button>
        )}
        <div>
          <h1>{title}</h1>
          <p>
            {selectedConvenioName
              ? `Filtrando operación para: ${selectedConvenioName}`
              : "Monitoreo y gestión de infraestructura audiovisual"}
          </p>
        </div>
      </div>

      <div className="header-controls-group">
        {/* Selector de ámbito de cliente (Multi-tenant filter, visible para administradores y jefatura) */}
        {currentUser && ["ADMIN", "JEFE_BODEGA"].includes(currentUser.rol) && (
          <div ref={clientMenuRef} style={{ position: "relative" }}>
            <button
              type="button"
              className="header-pill-btn"
              title="Filtrar por cliente o convenio"
              onClick={() => {
                if (!dataLoaded || agreements.length === 0) {
                  loadSearchAndClientData();
                }
                setIsClientMenuOpen((prev) => !prev);
                setIsSearchOpen(false);
              }}
              style={
                selectedConvenioId
                  ? {
                      borderColor: "#38bdf8",
                      background: "rgba(2, 132, 199, 0.16)",
                      fontWeight: 600,
                    }
                  : undefined
              }
            >
              <Building2 size={15} style={{ color: "#38bdf8" }} />
              <span style={{ maxWidth: "170px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {selectedConvenioName || "Todos los Clientes"}
              </span>
              {selectedConvenioId ? (
                <span
                  role="button"
                  tabIndex={0}
                  title="Quitar filtro de cliente"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectConvenio("", "");
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "16px",
                    height: "16px",
                    borderRadius: "50%",
                    background: "rgba(56, 189, 248, 0.25)",
                    color: "#38bdf8",
                    marginLeft: "2px",
                  }}
                >
                  <X size={11} />
                </span>
              ) : (
                <ChevronDown
                  size={14}
                  style={{
                    color: "#64748b",
                    transform: isClientMenuOpen ? "rotate(180deg)" : "none",
                    transition: "transform 0.2s ease",
                  }}
                />
              )}
            </button>

            {/* Menú Desplegable de Clientes / Convenios */}
            {isClientMenuOpen && (
              <div
                className="header-floating-dropdown animate-fade-in"
                style={{
                  position: "absolute",
                  top: "calc(100% + 10px)",
                  left: 0,
                  width: "340px",
                  maxWidth: "92vw",
                  borderRadius: "14px",
                  zIndex: 1200,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    padding: "12px 14px",
                    borderBottom: "1px solid rgba(148, 163, 184, 0.16)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "0.86rem" }}>
                    <Building2 size={15} style={{ color: "#0284c7" }} />
                    <span>Filtrar por Cliente / Convenio</span>
                  </div>
                  <span
                    style={{
                      fontSize: "0.72rem",
                      padding: "2px 8px",
                      borderRadius: "999px",
                      background: "rgba(2, 132, 199, 0.15)",
                      color: "#0284c7",
                      fontWeight: 700,
                    }}
                  >
                    {agreements.length} activos
                  </span>
                </div>

                {/* Buscador interno de clientes */}
                <div style={{ padding: "8px 12px", borderBottom: "1px solid rgba(148, 163, 184, 0.12)" }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "6px 10px",
                      borderRadius: "8px",
                      background: "rgba(148, 163, 184, 0.1)",
                      border: "1px solid rgba(148, 163, 184, 0.2)",
                    }}
                  >
                    <Search size={13} style={{ color: "#64748b" }} />
                    <input
                      type="text"
                      value={clientFilterInput}
                      onChange={(e) => setClientFilterInput(e.target.value)}
                      placeholder="Filtrar empresa o RUT..."
                      style={{
                        border: "none",
                        outline: "none",
                        background: "transparent",
                        fontSize: "0.8rem",
                        width: "100%",
                        color: "inherit",
                      }}
                    />
                    {clientFilterInput && (
                      <button
                        type="button"
                        onClick={() => setClientFilterInput("")}
                        style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", padding: 0 }}
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Lista de opciones */}
                <div style={{ maxHeight: "300px", overflowY: "auto", padding: "6px" }}>
                  {/* Opción Todos los Clientes */}
                  <button
                    type="button"
                    onClick={() => handleSelectConvenio("", "")}
                    className={`header-dropdown-item ${!selectedConvenioId ? "selected" : ""}`}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: "none",
                      background: !selectedConvenioId ? "rgba(2, 132, 199, 0.14)" : "transparent",
                      color: "inherit",
                      cursor: "pointer",
                      textAlign: "left",
                      marginBottom: "4px",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>Todos los Clientes</div>
                      <div style={{ fontSize: "0.73rem", opacity: 0.72 }}>
                        Vista consolidada ({locations.length} locales · {assets.length} equipos)
                      </div>
                    </div>
                    {!selectedConvenioId && <Check size={16} style={{ color: "#0284c7", flexShrink: 0 }} />}
                  </button>

                  {filteredDropdownAgreements.length === 0 ? (
                    <div style={{ padding: "18px 12px", textAlign: "center", fontSize: "0.8rem", opacity: 0.7 }}>
                      No se encontraron clientes con "{clientFilterInput}".
                    </div>
                  ) : (
                    filteredDropdownAgreements.map((agr) => {
                      const isSelected = String(selectedConvenioId) === String(agr.convenio_id);
                      const locCount = locations.filter((l) => String(l.convenio_id) === String(agr.convenio_id)).length;
                      const woCount = workOrders.filter((w) => String(w.convenio_cliente_id) === String(agr.convenio_id)).length;
                      return (
                        <button
                          key={agr.convenio_id}
                          type="button"
                          onClick={() => handleSelectConvenio(String(agr.convenio_id), agr.nombre_empresa)}
                          className={`header-dropdown-item ${isSelected ? "selected" : ""}`}
                          style={{
                            width: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "10px 12px",
                            borderRadius: "10px",
                            border: "none",
                            background: isSelected ? "rgba(2, 132, 199, 0.14)" : "transparent",
                            color: "inherit",
                            cursor: "pointer",
                            textAlign: "left",
                            marginBottom: "2px",
                          }}
                        >
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              <span style={{ fontWeight: 600, fontSize: "0.84rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {agr.nombre_empresa}
                              </span>
                              <span
                                style={{
                                  fontSize: "0.66rem",
                                  padding: "1px 6px",
                                  borderRadius: "999px",
                                  background: agr.activo ? "rgba(16, 185, 129, 0.16)" : "rgba(239, 68, 68, 0.16)",
                                  color: agr.activo ? "#10b981" : "#ef4444",
                                  fontWeight: 700,
                                }}
                              >
                                {agr.activo ? "Activo" : "Inactivo"}
                              </span>
                            </div>
                            <div style={{ fontSize: "0.73rem", opacity: 0.72, marginTop: "2px" }}>
                              RUT: {agr.rut} · {locCount} locales · {woCount} OTs
                            </div>
                          </div>
                          {isSelected && <Check size={16} style={{ color: "#0284c7", flexShrink: 0 }} />}
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Pie del selector con acceso a gestión de convenios */}
                <div
                  style={{
                    padding: "10px 14px",
                    borderTop: "1px solid rgba(148, 163, 184, 0.16)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "0.76rem",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsClientMenuOpen(false);
                      navigate("/agreements");
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#0284c7",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: 0,
                    }}
                  >
                    <span>Ver todos los convenios</span>
                    <ChevronRight size={13} />
                  </button>
                  {selectedConvenioId && (
                    <button
                      type="button"
                      onClick={() => handleSelectConvenio("", "")}
                      style={{
                        background: "none",
                        border: "none",
                        color: "#ef4444",
                        fontWeight: 600,
                        cursor: "pointer",
                        padding: 0,
                      }}
                    >
                      Restablecer
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Campo de búsqueda rápida global con panel de resultados en vivo */}
        <div ref={searchBoxRef} style={{ position: "relative" }}>
          <div
            className="header-search-box"
            onClick={() => {
              if (!dataLoaded) loadSearchAndClientData();
              setIsSearchOpen(true);
              setIsClientMenuOpen(false);
              searchInputRef.current?.focus();
            }}
            style={{ cursor: "text" }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (!dataLoaded) loadSearchAndClientData();
                setIsSearchOpen((prev) => !prev);
                setIsClientMenuOpen(false);
                searchInputRef.current?.focus();
              }}
              title="Buscar en toda la plataforma"
              aria-label="Ejecutar búsqueda"
              style={{
                background: "none",
                border: "none",
                padding: 0,
                display: "inline-flex",
                alignItems: "center",
                color: "inherit",
                cursor: "pointer",
              }}
            >
              <Search size={15} />
            </button>
            <input
              ref={searchInputRef}
              type="text"
              value={globalSearchQuery}
              onFocus={() => {
                if (!dataLoaded) loadSearchAndClientData();
                setIsSearchOpen(true);
                setIsClientMenuOpen(false);
              }}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!isSearchOpen) setIsSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setIsSearchOpen(true);
                }
              }}
              placeholder="Buscar cliente, local, serie, OT..."
              aria-label="Buscar activos o locales"
            />
            {globalSearchQuery && (
              <button
                type="button"
                title="Limpiar búsqueda"
                onClick={(e) => {
                  e.stopPropagation();
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  display: "inline-flex",
                  alignItems: "center",
                  color: "#64748b",
                  cursor: "pointer",
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Panel flotante de Resultados de Búsqueda Global */}
          {isSearchOpen && (
            <div
              className="header-floating-dropdown animate-fade-in"
              style={{
                position: "absolute",
                top: "calc(100% + 10px)",
                right: 0,
                width: "420px",
                maxWidth: "94vw",
                borderRadius: "14px",
                zIndex: 1200,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: "11px 14px",
                  borderBottom: "1px solid rgba(148, 163, 184, 0.16)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "7px", fontWeight: 700, fontSize: "0.84rem" }}>
                  <Sparkles size={15} style={{ color: "#0284c7" }} />
                  <span>
                    {searchResults.isDefaultView
                      ? "Búsqueda Global Rápida"
                      : `Resultados para "${globalSearchQuery}"`}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      fontSize: "0.71rem",
                      padding: "2px 8px",
                      borderRadius: "999px",
                      background: "rgba(2, 132, 199, 0.14)",
                      color: "#0284c7",
                      fontWeight: 700,
                    }}
                  >
                    {searchResults.isDefaultView
                      ? "Sugerencias"
                      : `${searchResults.totalMatches} coincidencia${searchResults.totalMatches === 1 ? "" : "s"}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSearchOpen(false)}
                    style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", padding: 0 }}
                    title="Cerrar buscador"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

              <div style={{ maxHeight: "380px", overflowY: "auto", padding: "8px 10px" }}>
                {!searchResults.isDefaultView && searchResults.totalMatches === 0 ? (
                  <div style={{ padding: "24px 12px", textAlign: "center", fontSize: "0.83rem", opacity: 0.75 }}>
                    No se encontraron clientes, estaciones, equipos ni OTs que coincidan con{" "}
                    <strong>"{globalSearchQuery}"</strong>.
                  </div>
                ) : (
                  <>
                    {/* 1. Clientes / Convenios */}
                    {searchResults.agreements.length > 0 && (
                      <div style={{ marginBottom: "10px" }}>
                        <div style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", opacity: 0.6, padding: "4px 6px" }}>
                          Clientes en Convenio ({searchResults.agreements.length})
                        </div>
                        {searchResults.agreements.map((agr) => (
                          <div
                            key={agr.convenio_id}
                            className="header-dropdown-item"
                            onClick={() => {
                              handleSelectConvenio(String(agr.convenio_id), agr.nombre_empresa);
                              setIsSearchOpen(false);
                            }}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              padding: "8px 10px",
                              borderRadius: "8px",
                              cursor: "pointer",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "9px", minWidth: 0 }}>
                              <Handshake size={15} style={{ color: "#14b8a6", flexShrink: 0 }} />
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: 600, fontSize: "0.82rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {agr.nombre_empresa}
                                </div>
                                <div style={{ fontSize: "0.72rem", opacity: 0.7 }}>
                                  RUT: {agr.rut} · Filtrar red por este cliente
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsSearchOpen(false);
                                navigate("/agreements");
                              }}
                              style={{
                                fontSize: "0.72rem",
                                padding: "3px 8px",
                                borderRadius: "6px",
                                border: "1px solid rgba(2, 132, 199, 0.3)",
                                background: "rgba(2, 132, 199, 0.1)",
                                color: "#0284c7",
                                cursor: "pointer",
                                fontWeight: 600,
                              }}
                            >
                              Ver convenio
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 2. Locales / Ubicaciones */}
                    {searchResults.locations.length > 0 && (
                      <div style={{ marginBottom: "10px" }}>
                        <div style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", opacity: 0.6, padding: "4px 6px" }}>
                          Estaciones / Locales ({searchResults.locations.length})
                        </div>
                        {searchResults.locations.map((loc) => (
                          <div
                            key={loc.ubicacion_id}
                            className="header-dropdown-item"
                            onClick={() => {
                              setIsSearchOpen(false);
                              navigate("/inventory");
                            }}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              padding: "8px 10px",
                              borderRadius: "8px",
                              cursor: "pointer",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "9px", minWidth: 0 }}>
                              <MapPin size={15} style={{ color: "#0284c7", flexShrink: 0 }} />
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: 600, fontSize: "0.82rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {loc.codigo_local ? `[${loc.codigo_local}] ` : ""}
                                  {loc.nombre}
                                </div>
                                <div style={{ fontSize: "0.72rem", opacity: 0.7, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {loc.comuna ? `${loc.comuna}, ` : ""}
                                  {loc.region} · {loc.direccion}
                                </div>
                              </div>
                            </div>
                            <ChevronRight size={14} style={{ opacity: 0.5, flexShrink: 0 }} />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 3. Equipos / Activos */}
                    {searchResults.assets.length > 0 && (
                      <div style={{ marginBottom: "10px" }}>
                        <div style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", opacity: 0.6, padding: "4px 6px" }}>
                          Equipos y Activos ({searchResults.assets.length})
                        </div>
                        {searchResults.assets.map((ast) => (
                          <div
                            key={ast.activo_id}
                            className="header-dropdown-item"
                            onClick={() => {
                              setIsSearchOpen(false);
                              navigate("/inventory");
                            }}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              padding: "8px 10px",
                              borderRadius: "8px",
                              cursor: "pointer",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "9px", minWidth: 0 }}>
                              <Tv size={15} style={{ color: "#10b981", flexShrink: 0 }} />
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: 600, fontSize: "0.82rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  SN: {ast.numero_serie} {ast.codigo_qr ? `(${ast.codigo_qr})` : ""}
                                </div>
                                <div style={{ fontSize: "0.72rem", opacity: 0.7 }}>
                                  {ast.producto?.nombre || "Monitor Profesional"} · {ast.estado_actual.replace(/_/g, " ")}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              title="Abrir Ficha Técnica QR"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsSearchOpen(false);
                                navigate(`/ficha-equipo/${ast.activo_id}`);
                              }}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                fontSize: "0.72rem",
                                padding: "3px 8px",
                                borderRadius: "6px",
                                border: "1px solid rgba(16, 185, 129, 0.35)",
                                background: "rgba(16, 185, 129, 0.12)",
                                color: "#10b981",
                                cursor: "pointer",
                                fontWeight: 600,
                              }}
                            >
                              <QrCode size={12} />
                              <span>Ficha QR</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 4. Órdenes de Trabajo */}
                    {searchResults.workOrders.length > 0 && (
                      <div style={{ marginBottom: "10px" }}>
                        <div style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", opacity: 0.6, padding: "4px 6px" }}>
                          Órdenes de Trabajo ({searchResults.workOrders.length})
                        </div>
                        {searchResults.workOrders.map((wo) => (
                          <div
                            key={wo.orden_trabajo_id}
                            className="header-dropdown-item"
                            onClick={() => {
                              setIsSearchOpen(false);
                              navigate("/work-orders");
                            }}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              padding: "8px 10px",
                              borderRadius: "8px",
                              cursor: "pointer",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "9px", minWidth: 0 }}>
                              <ClipboardList size={15} style={{ color: "#3b82f6", flexShrink: 0 }} />
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: 600, fontSize: "0.82rem" }}>
                                  {wo.numero_orden} · <span style={{ fontSize: "0.74rem", opacity: 0.85 }}>{wo.estado}</span>
                                </div>
                                <div style={{ fontSize: "0.72rem", opacity: 0.7, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {wo.notas || "Orden de atención técnica en terreno"}
                                </div>
                              </div>
                            </div>
                            <ChevronRight size={14} style={{ opacity: 0.5, flexShrink: 0 }} />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 5. Módulos del Sistema */}
                    {searchResults.modules.length > 0 && (
                      <div>
                        <div style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", opacity: 0.6, padding: "4px 6px" }}>
                          Módulos de la Plataforma
                        </div>
                        {searchResults.modules.map((mod) => (
                          <div
                            key={mod.path}
                            className="header-dropdown-item"
                            onClick={() => {
                              setIsSearchOpen(false);
                              navigate(mod.path);
                            }}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              padding: "7px 10px",
                              borderRadius: "8px",
                              cursor: "pointer",
                            }}
                          >
                            <span style={{ fontSize: "0.81rem", fontWeight: 500 }}>{mod.label}</span>
                            <ChevronRight size={14} style={{ opacity: 0.5 }} />
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Selector de Tema Claro / Oscuro */}
        <ThemeToggle />

        {/* Campana de Notificaciones con Menú Desplegable */}
        <div className="header-notif-wrapper">
          <button 
            type="button"
            className={`header-icon-circle ${isNotifOpen ? "active" : ""}`} 
            title={unreadCount > 0 ? `${unreadCount} notificaciones del sistema` : "Notificaciones del sistema"}
            onClick={() => {
              setIsNotifOpen((prev) => !prev);
              setIsClientMenuOpen(false);
              setIsSearchOpen(false);
            }}
            aria-label="Notificaciones"
          >
            <Bell size={17} />
            {unreadCount > 0 && (
              <span className="header-notif-badge">{unreadCount}</span>
            )}
          </button>

          {/* Menú flotante de notificaciones */}
          <NotificationsDropdown
            isOpen={isNotifOpen}
            onClose={() => setIsNotifOpen(false)}
            onUnreadCountChange={setUnreadCount}
          />
        </div>

        {/* Identidad de Usuario y Botón Directo de Cerrar Sesión en Header */}
        {currentUser && (
          <div style={{ display: "flex", alignItems: "center", gap: "10px", borderLeft: "1px solid rgba(255, 255, 255, 0.1)", paddingLeft: "12px" }}>
            <div 
              style={{ display: "flex", alignItems: "center", gap: "8px" }}
              title={`Usuario: ${currentUser.nombre} ${currentUser.apellido} (${currentUser.rol})`}
            >
              <div style={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #0284c7, #38bdf8)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "0.82rem",
                boxShadow: "0 2px 8px rgba(56, 189, 248, 0.3)"
              }}>
                {currentUser.nombre ? currentUser.nombre.charAt(0).toUpperCase() : "U"}
              </div>
              <div style={{ display: "flex", flexDirection: "column", lineHeight: "1.2" }}>
                <span className="header-user-name" style={{ fontSize: "0.82rem", fontWeight: 600 }}>
                  {currentUser.nombre}
                </span>
                <span style={{ fontSize: "0.68rem", color: "#64748b" }}>
                  {currentUser.rol?.replace("_", " ")}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "rgba(239, 68, 68, 0.12)",
                border: "1px solid rgba(239, 68, 68, 0.3)",
                color: "#f87171",
                padding: "6px 12px",
                borderRadius: "8px",
                fontSize: "0.8rem",
                fontWeight: 600,
                cursor: "pointer",
                transition: "all 0.2s ease"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(239, 68, 68, 0.22)";
                e.currentTarget.style.color = "#ffffff";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(239, 68, 68, 0.12)";
                e.currentTarget.style.color = "#f87171";
              }}
              title="Cerrar Sesión de la Plataforma"
              aria-label="Cerrar Sesión"
            >
              <LogOut size={14} />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
