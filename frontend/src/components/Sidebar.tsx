/**
 * @file Sidebar.tsx
 * @description Barra lateral principal de navegación y anclaje de sesión de usuario en Marcom.
 * 
 * Principios y Responsabilidades:
 * 1. Control de Acceso Basado en Roles (RBAC):
 *    Segmenta dinámicamente las rutas visibles según el rol del usuario autenticado:
 *    - ADMIN / JEFE_BODEGA: Acceso integral (Dashboard, Convenios, Cotizaciones, Inventario, OTs, Usuarios).
 *    - TECNICO_TERRENO: Enfoque en trabajo de campo (Inventario/Hardware asignado y Órdenes de Trabajo).
 *    - CLIENTE_CONVENIO / CLIENTE_ESTANDAR: Portal de cliente (Cotizaciones OC y Locales de su red).
 * 2. Anclaje de Sesión Único (Single User Session Anchor):
 *    Es la ubicación canónica exclusiva donde se despliega la identidad del usuario logeado
 *    (`nombre`, `apellido` y `rol`), evitando duplicidades en el encabezado superior.
 * 3. Gestión de Perfil y Cierre de Sesión:
 *    - Al hacer clic en la tarjeta del usuario se despliega `ProfileModal` para editar datos o gestionar 2FA.
 *    - El botón de cierre de sesión purga los tokens JWT de `localStorage` y redirige al flujo de login.
 */

import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import { 
  LayoutDashboard, 
  FileText, 
  Boxes, 
  Briefcase, 
  Calculator,
  User,
  Settings,
  Globe,
  FileSpreadsheet,
  ShieldCheck,
  X
} from "lucide-react";
import { ProfileModal } from "./ProfileModal";
import { authService, type Usuario, type Convenio } from "../services/auth";
import { useGlobalFilter } from "../utils/globalFilter";

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen = false, onClose }) => {
  // Estado de visibilidad del modal de perfil de usuario
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [agreements, setAgreements] = useState<Convenio[]>([]);
  const [isSidebarClientOpen, setIsSidebarClientOpen] = useState(false);
  const { selectedConvenioId, selectedConvenioName, setSelectedConvenio } = useGlobalFilter();

  React.useEffect(() => {
    authService.getAgreements().then((res) => setAgreements(res || [])).catch(() => {});
  }, []);
  // Estado del usuario activo recuperado de la sesión local
  const [currentUser, setCurrentUser] = useState<Usuario | null>(() => {
    const userJson = localStorage.getItem("marcom_user");
    return userJson ? JSON.parse(userJson) : null;
  });

  return (
    <aside className={`sidebar glass-panel ${isOpen ? "mobile-open" : ""}`}>
      {/* Logotipo e Identidad de Marca con Alto Contraste Corporativo */}
      <div className="sidebar-brand" style={{ justifyContent: "space-between" }}>
        <div className="sidebar-brand-identity">
          <div className="sidebar-logo-box">
            <img 
              src="/logo_icon.png" 
              alt="MARCOM" 
              className="sidebar-logo-img"
            />
          </div>
          <div className="sidebar-brand-text">
            <h2 className="sidebar-brand-title">
              MARCOM
            </h2>
            <span className="sidebar-brand-subtitle">
              Soluciones Digitales
            </span>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            className="sidebar-mobile-close-btn"
            onClick={onClose}
            aria-label="Cerrar menú lateral"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* Menú de Navegación con Filtrado RBAC Estricto */}
      <nav className="sidebar-menu">
        {/* Dashboard - Exclusivo para usuarios con privilegios de Administrador (ADMIN) */}
        {currentUser?.rol === "ADMIN" && (
          <NavLink 
            to="/dashboard" 
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </NavLink>
        )}

        {/* Convenios - ADMIN, JEFE_BODEGA, CLIENTE_CONVENIO */}
        {currentUser && ["ADMIN", "JEFE_BODEGA", "CLIENTE_CONVENIO"].includes(currentUser.rol) && (
          <NavLink 
            to="/agreements" 
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <FileText size={20} />
            <span>{currentUser.rol === "CLIENTE_CONVENIO" ? "Mi Convenio" : "Convenios"}</span>
          </NavLink>
        )}

        {/* Cotizaciones - ADMIN, JEFE_BODEGA, CLIENTE_CONVENIO, CLIENTE_ESTANDAR */}
        {currentUser && ["ADMIN", "JEFE_BODEGA", "CLIENTE_CONVENIO", "CLIENTE_ESTANDAR"].includes(currentUser.rol) && (
          <NavLink 
            to="/quotations" 
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <Calculator size={20} />
            <span>{currentUser.rol === "CLIENTE_CONVENIO" ? "Mis Cotizaciones (OC)" : "Cotizaciones"}</span>
          </NavLink>
        )}

        {/* Inventario / Locales - ADMIN, JEFE_BODEGA, TECNICO_TERRENO, CLIENTE_CONVENIO */}
        {currentUser && ["ADMIN", "JEFE_BODEGA", "TECNICO_TERRENO", "CLIENTE_CONVENIO"].includes(currentUser.rol) && (
          <NavLink 
            to="/inventory" 
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <Boxes size={20} />
            <span>
              {currentUser.rol === "CLIENTE_CONVENIO" 
                ? "Mis Locales y Pantallas" 
                : currentUser.rol === "TECNICO_TERRENO"
                ? "Activos y Hardware"
                : "Inventario"}
            </span>
          </NavLink>
        )}

        {/* Órdenes de Trabajo - ADMIN, JEFE_BODEGA, TECNICO_TERRENO, CLIENTE_CONVENIO */}
        {currentUser && ["ADMIN", "JEFE_BODEGA", "TECNICO_TERRENO", "CLIENTE_CONVENIO"].includes(currentUser.rol) && (
          <NavLink 
            to="/work-orders" 
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <Briefcase size={20} />
            <span>
              {currentUser.rol === "TECNICO_TERRENO" 
                ? "Mis Órdenes de Trabajo" 
                : currentUser.rol === "CLIENTE_CONVENIO"
                ? "Solicitudes de Soporte" 
                : "Órdenes de Trabajo"}
            </span>
          </NavLink>
        )}

        {/* Gestión de Usuarios y Permisos - Exclusivo Administradores */}
        {currentUser && currentUser.rol === "ADMIN" && (
          <NavLink 
            to="/users" 
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <User size={20} />
            <span>Usuarios y Roles</span>
          </NavLink>
        )}

        {/* Auditoría y Bitácora de Usuarios - Exclusivo Administradores */}
        {currentUser && currentUser.rol === "ADMIN" && (
          <NavLink 
            to="/auditoria" 
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            title="Bitácora de inicios de sesión y movimientos de usuarios"
          >
            <ShieldCheck size={20} />
            <span>Auditoría Usuarios</span>
          </NavLink>
        )}

        {/* Control de Facturación - Exclusivo ADMIN */}
        {currentUser && currentUser.rol === "ADMIN" && (
          <NavLink 
            to="/facturacion" 
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            title="Control general de facturación y exportación contable CSV"
          >
            <FileSpreadsheet size={20} />
            <span>Facturación</span>
          </NavLink>
        )}

        {/* Portada Corporativa Pública */}
        <NavLink 
          to="/" 
          className="sidebar-link"
          style={{ opacity: 0.85, marginTop: "4px" }}
          title="Ver sitio web y presentación corporativa de Marcom"
        >
          <Globe size={20} />
          <span>Sitio Corporativo</span>
        </NavLink>
      </nav>

      {/* Pie de la Barra Lateral: Tarjeta Canónica de Usuario y Acciones */}
      <div className="sidebar-footer">
        {/* Selector de Ámbito de Cliente - Solo visible para Administradores y Jefatura */}
        {currentUser && ["ADMIN", "JEFE_BODEGA"].includes(currentUser.rol) && (
          <div style={{ position: "relative" }}>
            {isSidebarClientOpen && (
              <div
                className="header-floating-dropdown animate-fade-in"
                style={{
                  position: "absolute",
                  bottom: "calc(100% + 8px)",
                  left: 0,
                  right: 0,
                  borderRadius: "12px",
                  padding: "6px",
                  zIndex: 1300,
                  maxHeight: "220px",
                  overflowY: "auto",
                }}
              >
                <button
                  type="button"
                  className="header-dropdown-item"
                  onClick={() => {
                    setSelectedConvenio("", "");
                    setIsSidebarClientOpen(false);
                  }}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "none",
                    background: !selectedConvenioId ? "rgba(2, 132, 199, 0.16)" : "transparent",
                    color: "inherit",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Todos los Clientes
                </button>
                {agreements.map((agr) => (
                  <button
                    key={agr.convenio_id}
                    type="button"
                    className="header-dropdown-item"
                    onClick={() => {
                      setSelectedConvenio(String(agr.convenio_id), agr.nombre_empresa);
                      setIsSidebarClientOpen(false);
                    }}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "none",
                      background: String(selectedConvenioId) === String(agr.convenio_id) ? "rgba(2, 132, 199, 0.16)" : "transparent",
                      color: "inherit",
                      fontSize: "0.79rem",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>{agr.nombre_empresa}</div>
                    <div style={{ fontSize: "0.69rem", opacity: 0.7 }}>RUT: {agr.rut}</div>
                  </button>
                ))}
              </div>
            )}
            <div
              className="sidebar-client-dropdown"
              title="Cambiar filtro de cliente"
              onClick={() => setIsSidebarClientOpen((prev) => !prev)}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
                <Boxes size={16} style={{ color: "#38bdf8", flexShrink: 0 }} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {selectedConvenioName || "Todos los Clientes"}
                </span>
              </div>
              <span style={{ fontSize: "0.7rem", color: "#64748b" }}>{isSidebarClientOpen ? "▲" : "▼"}</span>
            </div>
          </div>
        )}

        {/* Tarjeta Canónica del Usuario Logeado (Acceso a Perfil y 2FA) */}
        {currentUser && (
          <div 
            className="user-badge" 
            onClick={() => setIsProfileOpen(true)}
            style={{ cursor: "pointer", transition: "all 0.2s ease", marginTop: "4px" }}
            title="Haz clic para ver y editar tu perfil"
          >
            <div className="user-avatar">
              <User size={16} />
            </div>
            <div className="user-info" style={{ flex: 1 }}>
              <p className="user-name">{currentUser.nombre} {currentUser.apellido}</p>
              <p className="user-role">{currentUser.rol.replace("_", " ")}</p>
            </div>
            <Settings size={14} style={{ opacity: 0.6, color: "var(--accent-color, #38bdf8)" }} />
          </div>
        )}
      </div>

      {/* Modal de Configuración de Perfil y Doble Factor (2FA) */}
      <ProfileModal 
        isOpen={isProfileOpen} 
        onClose={() => setIsProfileOpen(false)}
        onProfileUpdated={(updated) => setCurrentUser(updated)}
      />
    </aside>
  );
};

export default Sidebar;
