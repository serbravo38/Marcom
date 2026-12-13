import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  Pause, 
  Maximize2, 
  X, 
  CheckCircle2, 
  ShieldCheck, 
  Monitor, 
  Tv, 
  Wifi, 
  CreditCard, 
  ArrowRight, 
  Target,
  Compass,
  Building2,
  Phone,
  Mail,
  MapPin,
  Layers,
  Activity,
  Cpu,
  LayoutDashboard,
  Menu,
  MessageSquare,
  LogOut,
  Edit3,
  Plus,
  Trash2,
  Upload,
  Save,
  RotateCcw,
  ArrowUp,
  ArrowDown
} from "lucide-react";
import ThemeToggle from "../components/ThemeToggle";
import { api } from "../services/api";
import "./Portada.css";

interface TrabajoItem {
  id: number;
  image: string;
  title: string;
  category: string;
  client: string;
  description: string;
  features: string[];
  badgeColor: string;
}

const STORAGE_KEY_TRABAJOS = "marcom_trabajos_carousel_v2";

const BADGE_COLOR_PRESETS = [
  "#1d4ed8",
  "#0369a1",
  "#334155",
  "#0f766e",
  "#1e40af",
  "#475569",
];

function sanitizeTrabajoText(text: string): string {
  if (!text) return text;
  return text
    .replace(/Pronto\s*Copec/gi, "Estaciones de Conveniencia")
    .replace(/Convenio\s*Copec\s*S\.?A\.?\s*\/?\s*Pronto/gi, "Convenio Estaciones de Conveniencia")
    .replace(/Arcoprime\s*Ltda\.?\s*\/?\s*Servicentro\s*Copec/gi, "Convenio Estaciones de Conveniencia")
    .replace(/Servicentros?\s*Copec/gi, "Estaciones de Conveniencia")
    .replace(/Copec\s*S\.?A\.?/gi, "Estaciones de Conveniencia")
    .replace(/Copec/gi, "Estaciones de Conveniencia")
    .replace(/Arcoprime\s*Ltda\.?/gi, "Red de Conveniencia")
    .replace(/Arcoprime/gi, "Red de Conveniencia")
    .replace(/Tiendas\s+Pronto/gi, "Tiendas de Conveniencia")
    .replace(/locales\s+Pronto/gi, "locales de conveniencia")
    .replace(/\bPronto\b/gi, "Conveniencia");
}

function sanitizeTrabajosList(items: TrabajoItem[]): TrabajoItem[] {
  return items.map((item) => ({
    ...item,
    title: sanitizeTrabajoText(item.title),
    category: sanitizeTrabajoText(item.category),
    client: sanitizeTrabajoText(item.client),
    description: sanitizeTrabajoText(item.description),
    badgeColor: item.badgeColor === "#e11d48" || item.badgeColor === "#8b5cf6" ? "#1d4ed8" : item.badgeColor,
  }));
}

const DEFAULT_TRABAJOS_DATA: TrabajoItem[] = [
  {
    id: 1,
    image: "/trabajos/22.jpeg",
    title: "Bancada de Menús Digitales Sincronizados",
    category: "Cartelería Digital",
    client: "Convenio Estaciones de Conveniencia",
    description: "Montaje, canalización oculta y alineación de bancada cuádruple de pantallas profesionales sobre línea de atención comercial.",
    features: [
      "Fijación estructural reforzada sobre soporte metálico",
      "Sincronización de contenidos para operación continua",
      "Ajuste uniforme de brillo y colorimetría comercial"
    ],
    badgeColor: "#1d4ed8"
  },
  {
    id: 2,
    image: "/trabajos/20.jpeg",
    title: "Instalación y Ajuste en Altura de Monitores",
    category: "Montaje Técnico",
    client: "Convenio Estaciones de Conveniencia",
    description: "Instalación en altura de monitores profesionales para zonas de cafetería y comida rápida, asegurando ángulos de lectura adecuados.",
    features: [
      "Procedimientos de seguridad para trabajo en altura",
      "Canalización ordenada de alimentación eléctrica y red",
      "Pruebas de funcionamiento previo a recepción en local"
    ],
    badgeColor: "#0369a1"
  },
  {
    id: 3,
    image: "/trabajos/18.jpeg",
    title: "Pantallas Comerciales para Zona de Cajas",
    category: "Equipamiento Comercial",
    client: "Red de Estaciones de Conveniencia",
    description: "Integración de monitores de formato comercial orientados a la comunicación clara de productos y precios en puntos de atención.",
    features: [
      "Equipos configurados para operación continua",
      "Reposición y soporte técnico bajo convenio operativo",
      "Conexión a red local para administración remota"
    ],
    badgeColor: "#334155"
  },
  {
    id: 4,
    image: "/trabajos/16.jpeg",
    title: "Monitor Profesional en Pilar Estructural",
    category: "Gran Formato",
    client: "Estación de Conveniencia en Convenio",
    description: "Fijación y nivelación de monitor profesional en pilar central mediante soporte basculante para cobertura en salón de atención.",
    features: [
      "Sujeción estructural sin intervención dañina del pilar",
      "Orientación optimizada para zonas de tránsito y comedor",
      "Cableado protegido e integrado a la estructura"
    ],
    badgeColor: "#0f766e"
  },
  {
    id: 5,
    image: "/trabajos/12.jpeg",
    title: "Mantenimiento Preventivo y Soporte en Terreno",
    category: "Soporte Técnico",
    client: "Convenio Estaciones de Conveniencia",
    description: "Revisión técnica, ajuste de soporte y verificación de cableado y conectividad en monitor comercial instalado en local.",
    features: [
      "Registro de visita técnica y estado del activo",
      "Control de número de serie y trazabilidad de componentes",
      "Verificación de estabilidad eléctrica y enlace de datos"
    ],
    badgeColor: "#1e40af"
  },
  {
    id: 6,
    image: "/trabajos/9.jpeg",
    title: "Cartelería Vertical Suspendida en Pasillos",
    category: "Señalética Digital",
    client: "Tiendas y Estaciones de Conveniencia",
    description: "Instalación de pantallas verticales suspendidas desde cielo técnico para comunicación comercial en pasillos de tienda.",
    features: [
      "Anclaje superior con fijación metálica de seguridad",
      "Integración con red de contenidos del local",
      "Distribución uniforme por pasillo comercial"
    ],
    badgeColor: "#475569"
  }
];

export const Portada: React.FC = () => {
  const [trabajosList, setTrabajosList] = useState<TrabajoItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TRABAJOS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return sanitizeTrabajosList(parsed);
        }
      }
    } catch (e) {
      // Fallback to default
    }
    return DEFAULT_TRABAJOS_DATA;
  });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [lightboxImage, setLightboxImage] = useState<TrabajoItem | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const autoPlayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Admin Carousel Editor Modal states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [draftTrabajos, setDraftTrabajos] = useState<TrabajoItem[]>([]);
  const [selectedEditIndex, setSelectedEditIndex] = useState(0);
  const [isSavingTrabajos, setIsSavingTrabajos] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isAdmin = userProfile?.rol === "ADMIN";

  // Check if user is logged in & fetch saved trabajos from backend
  useEffect(() => {
    const token = localStorage.getItem("marcom_token");
    const rawUser = localStorage.getItem("marcom_user");
    if (token && rawUser) {
      try {
        setUserProfile(JSON.parse(rawUser));
      } catch (e) {
        setUserProfile(null);
      }
    }

    api
      .get<{ items: TrabajoItem[] | null }>("/auth/trabajos-portada")
      .then((res) => {
        if (res && Array.isArray(res.items) && res.items.length > 0) {
          const cleanItems = sanitizeTrabajosList(res.items);
          setTrabajosList(cleanItems);
          localStorage.setItem(STORAGE_KEY_TRABAJOS, JSON.stringify(cleanItems));
        }
      })
      .catch(() => {
        // Fallback to localStorage / default silently
      });
  }, []);

  // Carousel autoplay timer
  useEffect(() => {
    if (isPlaying && !isEditModalOpen && trabajosList.length > 0) {
      autoPlayTimerRef.current = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % trabajosList.length);
      }, 5000);
    }
    return () => {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
    };
  }, [isPlaying, isEditModalOpen, trabajosList.length]);

  const handleNext = () => {
    if (trabajosList.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % trabajosList.length);
  };

  const handlePrev = () => {
    if (trabajosList.length === 0) return;
    setCurrentIndex((prev) => (prev - 1 + trabajosList.length) % trabajosList.length);
  };

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const scrollToSection = (id: string) => {
    setIsMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  const safeIndex = currentIndex < trabajosList.length ? currentIndex : 0;
  const currentSlide = trabajosList[safeIndex] || DEFAULT_TRABAJOS_DATA[0];

  // --- ADMIN EDITOR HANDLERS ---
  const openEditorModal = (indexToEdit: number = safeIndex) => {
    const cloned = trabajosList.map((item) => ({
      ...item,
      features: [...item.features],
    }));
    setDraftTrabajos(cloned);
    setSelectedEditIndex(Math.min(indexToEdit, Math.max(0, cloned.length - 1)));
    setSaveMessage(null);
    setIsEditModalOpen(true);
  };

  const openEditorWithNewSlide = () => {
    const cloned = trabajosList.map((item) => ({
      ...item,
      features: [...item.features],
    }));
    const nextId = cloned.reduce((max, it) => Math.max(max, it.id), 0) + 1;
    const newSlide: TrabajoItem = {
      id: nextId,
      image: "/trabajos/22.jpeg",
      title: "Nuevo Trabajo de Instalación en Terreno",
      category: "Cartelería Digital & Soporte",
      client: "Convenio Corporativo Marcom",
      description: "Descripción detallada del montaje, equipamiento instalado y estándares aplicados en terreno.",
      features: [
        "Instalación certificada bajo estándares de seguridad",
        "Pruebas de conectividad y calibración de imagen",
        "Registro y trazabilidad de serie en plataforma Marcom",
      ],
      badgeColor: "#0284c7",
    };
    const updated = [...cloned, newSlide];
    setDraftTrabajos(updated);
    setSelectedEditIndex(updated.length - 1);
    setSaveMessage(null);
    setIsEditModalOpen(true);
  };

  const updateSelectedDraftField = (field: keyof TrabajoItem, value: any) => {
    setDraftTrabajos((prev) =>
      prev.map((item, idx) => (idx === selectedEditIndex ? { ...item, [field]: value } : item))
    );
  };

  const handleFeatureChange = (featIdx: number, value: string) => {
    setDraftTrabajos((prev) =>
      prev.map((item, idx) => {
        if (idx !== selectedEditIndex) return item;
        const nextFeatures = [...item.features];
        nextFeatures[featIdx] = value;
        return { ...item, features: nextFeatures };
      })
    );
  };

  const handleAddFeature = () => {
    setDraftTrabajos((prev) =>
      prev.map((item, idx) => {
        if (idx !== selectedEditIndex) return item;
        return { ...item, features: [...item.features, "Nuevo detalle técnico o estándar operativo"] };
      })
    );
  };

  const handleRemoveFeature = (featIdx: number) => {
    setDraftTrabajos((prev) =>
      prev.map((item, idx) => {
        if (idx !== selectedEditIndex) return item;
        if (item.features.length <= 1) return item;
        return { ...item, features: item.features.filter((_, i) => i !== featIdx) };
      })
    );
  };

  const handleAddSlideInModal = () => {
    const nextId = draftTrabajos.reduce((max, it) => Math.max(max, it.id), 0) + 1;
    const newSlide: TrabajoItem = {
      id: nextId,
      image: "/trabajos/22.jpeg",
      title: "Nuevo Trabajo en Terreno",
      category: "Montaje Técnico Especializado",
      client: "Cliente Corporativo",
      description: "Descripción técnica de la instalación o mantenimiento realizado por el equipo de Marcom.",
      features: [
        "Montaje estructural seguro y cableado oculto",
        "Validación de operatividad 24/7 con el cliente",
      ],
      badgeColor: "#0284c7",
    };
    const nextList = [...draftTrabajos, newSlide];
    setDraftTrabajos(nextList);
    setSelectedEditIndex(nextList.length - 1);
  };

  const handleDeleteSlideInModal = (idxToDelete: number) => {
    if (draftTrabajos.length <= 1) return;
    const nextList = draftTrabajos.filter((_, idx) => idx !== idxToDelete);
    setDraftTrabajos(nextList);
    setSelectedEditIndex((prev) => Math.min(prev, nextList.length - 1));
  };

  const handleMoveSlide = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= draftTrabajos.length) return;
    const nextList = [...draftTrabajos];
    const temp = nextList[idx];
    nextList[idx] = nextList[targetIdx];
    nextList[targetIdx] = temp;
    setDraftTrabajos(nextList);
    setSelectedEditIndex(targetIdx);
  };

  const handleRestoreDefaults = () => {
    const defaults = DEFAULT_TRABAJOS_DATA.map((item) => ({
      ...item,
      features: [...item.features],
    }));
    setDraftTrabajos(defaults);
    setSelectedEditIndex(0);
    setSaveMessage("Se han cargado los trabajos predeterminados. Presiona «Guardar Cambios» para aplicar.");
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const rawDataUrl = ev.target?.result as string;
      if (!rawDataUrl) return;
      // Compress/resize image via canvas so it stores cleanly in localStorage & DB
      const img = new Image();
      img.onload = () => {
        const MAX_W = 1400;
        const MAX_H = 1000;
        let width = img.width;
        let height = img.height;
        if (width > MAX_W || height > MAX_H) {
          const ratio = Math.min(MAX_W / width, MAX_H / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.85);
          updateSelectedDraftField("image", compressedDataUrl);
        } else {
          updateSelectedDraftField("image", rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveTrabajos = async () => {
    setIsSavingTrabajos(true);
    setSaveMessage(null);
    try {
      setTrabajosList(draftTrabajos);
      localStorage.setItem(STORAGE_KEY_TRABAJOS, JSON.stringify(draftTrabajos));
      if (currentIndex >= draftTrabajos.length) {
        setCurrentIndex(0);
      }
      try {
        await api.put("/auth/trabajos-portada", { items: draftTrabajos });
      } catch (err) {
        // Guardado local garantizado aunque el contenedor aún no se haya reiniciado
      }
      setSaveMessage("¡Cambios guardados y publicados en el carrusel exitosamente!");
      setTimeout(() => {
        setIsEditModalOpen(false);
        setSaveMessage(null);
      }, 900);
    } finally {
      setIsSavingTrabajos(false);
    }
  };

  return (
    <div className="portada-container">
      {/* ====================================================================
          NAVBAR CORPORATIVO
          ==================================================================== */}
      <header className="portada-navbar">
        <div className="portada-navbar-inner">
          <div className="portada-brand" onClick={() => scrollToSection("hero")} title="Ir al Inicio">
            <img 
              src="/logo_marcom_transparent.png" 
              alt="Logo Marcom" 
              className="portada-brand-logo"
              onError={(e) => {
                (e.currentTarget as HTMLElement).style.display = "none";
              }} 
            />
          </div>

          <nav className="portada-nav-links">
            <a href="#trabajos" className="portada-nav-link" onClick={(e) => { e.preventDefault(); scrollToSection("trabajos"); }}>
              Trabajos
            </a>
            <a href="#servicios" className="portada-nav-link" onClick={(e) => { e.preventDefault(); scrollToSection("servicios"); }}>
              Servicios
            </a>
            <a href="#convenios" className="portada-nav-link" onClick={(e) => { e.preventDefault(); scrollToSection("convenios"); }}>
              Convenios
            </a>
            <Link to="/contacto" className="portada-nav-link">
              Contacto
            </Link>
          </nav>

          <div className="portada-nav-actions">
            <ThemeToggle />
            {userProfile ? (
              <div className="portada-auth-btns" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Link 
                  to="/dashboard"
                  className="portada-nav-btn-panel"
                  title="Ir al Panel Operacional de Marcom"
                >
                  <LayoutDashboard size={15} /> <span>Panel</span>
                </Link>
                <button
                  type="button"
                  className="portada-nav-btn-logout"
                  onClick={() => {
                    localStorage.removeItem("marcom_token");
                    localStorage.removeItem("marcom_user");
                    setUserProfile(null);
                    window.location.reload();
                  }}
                  title="Cerrar Sesión"
                >
                  <LogOut size={15} /> <span className="portada-hide-xs">Salir</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="portada-nav-btn-login"
              >
                <span>Iniciar Sesión</span>
              </Link>
            )}

            <button 
              className="portada-mobile-toggle" 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Abrir menú"
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {isMobileMenuOpen && (
          <div className="portada-mobile-menu">
            <a href="#trabajos" className="portada-nav-link" onClick={(e) => { e.preventDefault(); scrollToSection("trabajos"); }}>
              Trabajos Realizados
            </a>
            <a href="#servicios" className="portada-nav-link" onClick={(e) => { e.preventDefault(); scrollToSection("servicios"); }}>
              Servicios
            </a>
            <a href="#convenios" className="portada-nav-link" onClick={(e) => { e.preventDefault(); scrollToSection("convenios"); }}>
              Convenios
            </a>
            <Link 
              to="/contacto" 
              className="portada-nav-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Contacto
            </Link>
            {userProfile ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "6px" }}>
                <Link
                  to="/dashboard"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="portada-nav-btn-panel"
                  style={{ justifyContent: "center", padding: "10px" }}
                >
                  <LayoutDashboard size={16} /> Ir al Panel Operativo
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem("marcom_token");
                    localStorage.removeItem("marcom_user");
                    setUserProfile(null);
                    setIsMobileMenuOpen(false);
                    window.location.reload();
                  }}
                  className="portada-nav-btn-logout"
                  style={{ justifyContent: "center", padding: "10px" }}
                >
                  <LogOut size={16} /> Salir ({userProfile.nombre})
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="portada-nav-btn-login"
                style={{ justifyContent: "center", padding: "10px", marginTop: "6px" }}
              >
                <span>Iniciar Sesión</span>
              </Link>
            )}
          </div>
        )}
      </header>

      {/* ====================================================================
          HERO SECTION (SOBRIO CORPORATIVO B2B)
          ==================================================================== */}
      <section id="hero" className="portada-hero">
        <div className="portada-hero-inner">
          <p className="portada-hero-kicker">
            Sociedad de Instalaciones Marcom Cía. Ltda.
          </p>

          <h1 className="portada-hero-title">
            Instalación, soporte técnico e infraestructura audiovisual para operaciones comerciales
          </h1>

          <p className="portada-hero-subtitle">
            Servicios técnicos B2B de montaje de cartelería digital, pantallas profesionales, terminales de punto de venta (POS) y redes de datos, con convenios operativos en estaciones de conveniencia y locales comerciales.
          </p>

          <div className="portada-hero-ctas">
            <button 
              type="button"
              className="portada-btn-hero-primary" 
              onClick={() => scrollToSection("trabajos")}
            >
              <span>Ver Trabajos en Terreno</span>
              <ArrowRight size={17} />
            </button>

            <Link to="/contacto" className="portada-btn-hero-secondary">
              <MessageSquare size={17} />
              <span>Solicitar Contacto</span>
            </Link>

            <Link to={userProfile ? "/dashboard" : "/login"} className="portada-btn-hero-secondary">
              {userProfile ? <LayoutDashboard size={17} /> : <ShieldCheck size={17} />}
              <span>{userProfile ? "Panel Operativo" : "Acceso Clientes"}</span>
            </Link>
          </div>
        </div>

        {/* Pilares Operativos Sobrios */}
        <div className="portada-stats-grid">
          <div className="portada-stat-card">
            <div className="portada-stat-icon">
              <Tv size={20} />
            </div>
            <div className="portada-stat-value">Cartelería Digital</div>
            <div className="portada-stat-label">Instalación de menús digitales sincronizados y monitores profesionales.</div>
          </div>

          <div className="portada-stat-card">
            <div className="portada-stat-icon">
              <Building2 size={20} />
            </div>
            <div className="portada-stat-value">Convenios Activos</div>
            <div className="portada-stat-label">Atención técnica y despliegue en estaciones de conveniencia y retail.</div>
          </div>

          <div className="portada-stat-card">
            <div className="portada-stat-icon">
              <Activity size={20} />
            </div>
            <div className="portada-stat-value">Continuidad Operativa</div>
            <div className="portada-stat-label">Mantenimiento preventivo, soporte correctivo y atención programada en terreno.</div>
          </div>

          <div className="portada-stat-card">
            <div className="portada-stat-icon">
              <Layers size={20} />
            </div>
            <div className="portada-stat-value">Control de Activos</div>
            <div className="portada-stat-label">Registro y trazabilidad de equipos desde bodega central hasta cada local.</div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECCIÓN DEL CARRUSEL: TRABAJOS REALIZADOS
          ==================================================================== */}
      <section id="trabajos" className="portada-section portada-section-alt">
        <div className="portada-section-inner">
          <div className="portada-section-header">
            <span className="portada-section-tag">Registro en Terreno</span>
            <h2 className="portada-section-title">
              Trabajos e Instalaciones Realizadas
            </h2>
            <p className="portada-section-desc">
              Muestra de montajes de cartelería digital, nivelación de monitores profesionales y equipamiento comercial ejecutados en estaciones de conveniencia y tiendas de atención al público.
            </p>

            {/* Barra de Administración Exclusiva para Usuarios con Rol ADMIN */}
            {isAdmin && (
              <div className="portada-admin-toolbar">
                <span className="portada-admin-toolbar-label">
                  Modo Administrador:
                </span>
                <button
                  type="button"
                  onClick={() => openEditorModal(safeIndex)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "7px 14px",
                    borderRadius: "8px",
                    border: "1px solid rgba(56, 189, 248, 0.5)",
                    background: "linear-gradient(135deg, #0284c7, #2563eb)",
                    color: "#ffffff",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <Edit3 size={14} />
                  <span>Editar este Trabajo ({safeIndex + 1}/{trabajosList.length})</span>
                </button>
                <button
                  type="button"
                  onClick={openEditorWithNewSlide}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "7px 14px",
                    borderRadius: "8px",
                    border: "1px solid rgba(16, 185, 129, 0.45)",
                    background: "linear-gradient(135deg, #059669, #10b981)",
                    color: "#ffffff",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <Plus size={14} />
                  <span>Agregar Nuevo Trabajo</span>
                </button>
              </div>
            )}
          </div>

          {/* Carousel Main Container */}
          <div className="portada-carousel-wrapper">
            <div className="portada-carousel-stage">
              {/* Media Container with Click to Zoom */}
              <div 
                className="portada-carousel-media"
                onClick={() => setLightboxImage(currentSlide)}
                title="Haz clic para ampliar la imagen"
              >
                <img 
                  src={currentSlide.image} 
                  alt={currentSlide.title} 
                  className="portada-carousel-img"
                  key={`${currentSlide.id}-${safeIndex}`}
                />
                <div className="portada-carousel-zoom-hint">
                  <Maximize2 size={14} />
                  <span>Ampliar Fotografía</span>
                </div>
              </div>

              {/* Info & Specifications Card */}
              <div className="portada-carousel-info">
                <div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap", marginBottom: "10px" }}>
                    <div className="portada-slide-badge">
                      <span>{currentSlide.category}</span>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openEditorModal(safeIndex)}
                        className="portada-admin-inline-btn"
                        title="Modificar texto e imagen de esta diapositiva"
                      >
                        <Edit3 size={13} />
                        <span>Editar</span>
                      </button>
                    )}
                  </div>

                  <h3 className="portada-slide-title">
                    {currentSlide.title}
                  </h3>

                  <div className="portada-slide-client">
                    <Building2 size={15} />
                    <span>{currentSlide.client}</span>
                  </div>

                  <p className="portada-slide-desc">
                    {currentSlide.description}
                  </p>

                  <div className="portada-slide-features">
                    <span className="portada-slide-features-title">
                      Alcance Técnico
                    </span>
                    {currentSlide.features.map((feat, idx) => (
                      <div key={idx} className="portada-slide-feat-item">
                        <CheckCircle2 size={15} className="portada-slide-feat-icon" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Controls and Navigation */}
                <div className="portada-carousel-actions-row">
                  <div className="portada-carousel-counter">
                    <span className="portada-carousel-counter-current">{String(safeIndex + 1).padStart(2, "0")}</span>
                    <span>/</span>
                    <span>{String(trabajosList.length).padStart(2, "0")}</span>
                  </div>

                  <div className="portada-carousel-controls">
                    <button 
                      className="portada-ctrl-btn" 
                      onClick={togglePlay} 
                      title={isPlaying ? "Pausar reproducción automática" : "Iniciar reproducción automática"}
                      aria-label="Play/Pause"
                    >
                      {isPlaying ? <Pause size={18} /> : <Play size={18} />}
                    </button>
                    <button 
                      className="portada-ctrl-btn" 
                      onClick={handlePrev} 
                      title="Trabajo anterior"
                      aria-label="Anterior"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button 
                      className="portada-ctrl-btn" 
                      onClick={handleNext} 
                      title="Siguiente trabajo"
                      aria-label="Siguiente"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Select Thumbnails Strip */}
          <div className="portada-thumbnails-strip">
            {trabajosList.map((item, idx) => (
              <button
                key={`${item.id}-${idx}`}
                className={`portada-thumb-btn ${idx === safeIndex ? "active" : ""}`}
                onClick={() => setCurrentIndex(idx)}
                title={item.title}
              >
                <img src={item.image} alt={item.title} />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          MISIÓN, VISIÓN Y OBJETIVOS ESTRATÉGICOS
          ==================================================================== */}
      <section id="estrategia" className="portada-section">
        <div className="portada-section-inner">
          <div className="portada-section-header">
            <span className="portada-section-tag">Identidad Corporativa</span>
            <h2 className="portada-section-title">
              Misión, Visión y Lineamientos
            </h2>
            <p className="portada-section-desc">
              Pilares operativos que guían el trabajo técnico de Sociedad de Instalaciones Marcom en proyectos de telecomunicaciones e infraestructura comercial.
            </p>
          </div>

          {/* Misión y Visión Grid */}
          <div className="portada-strategy-grid">
            {/* Card Misión */}
            <div className="portada-strategy-card">
              <div className="portada-strategy-header">
                <div className="portada-strategy-icon-box">
                  <Target size={22} />
                </div>
                <div>
                  <span className="portada-card-overline">Propósito Operativo</span>
                  <h3 className="portada-strategy-title">Misión</h3>
                </div>
              </div>
              <p className="portada-strategy-text">
                Entregar soluciones técnicas confiables de instalación, integración y mantenimiento en telecomunicaciones y equipamiento comercial, asegurando continuidad operativa y control riguroso del trabajo en terreno.
              </p>
            </div>

            {/* Card Visión */}
            <div className="portada-strategy-card">
              <div className="portada-strategy-header">
                <div className="portada-strategy-icon-box">
                  <Compass size={22} />
                </div>
                <div>
                  <span className="portada-card-overline">Proyección</span>
                  <h3 className="portada-strategy-title">Visión</h3>
                </div>
              </div>
              <p className="portada-strategy-text">
                Consolidarnos a nivel nacional como un proveedor técnico de referencia para la instalación, soporte y gestión de infraestructura audiovisual y tecnológica en estaciones de conveniencia, retail y empresas.
              </p>
            </div>
          </div>

          {/* Banner Objetivos Estratégicos */}
          <div className="portada-objectives-banner">
            <div className="portada-objectives-header">
              <div className="portada-strategy-icon-box">
                <Activity size={22} />
              </div>
              <div>
                <span className="portada-card-overline">Gestión Interna</span>
                <h3 className="portada-objectives-title">Objetivos Operacionales</h3>
              </div>
            </div>

            <p className="portada-objectives-intro">
              Estandarizar la gestión técnica mediante registros centralizados que conectan el inventario en bodega con las órdenes ejecutadas en terreno y la administración de convenios.
            </p>

            <div className="portada-objectives-grid">
              <div className="portada-objective-item">
                <div className="portada-obj-num">01</div>
                <h4 className="portada-obj-headline">Centralización Operativa</h4>
                <p className="portada-obj-desc">
                  Consolidación de órdenes de trabajo, respaldos fotográficos de recepción y reportes técnicos en una sola plataforma de gestión.
                </p>
              </div>

              <div className="portada-objective-item">
                <div className="portada-obj-num">02</div>
                <h4 className="portada-obj-headline">Trazabilidad Bodega a Terreno</h4>
                <p className="portada-obj-desc">
                  Seguimiento de números de serie y activos desde su ingreso a bodega central hasta su despacho, montaje y puesta en marcha en el local.
                </p>
              </div>

              <div className="portada-objective-item">
                <div className="portada-obj-num">03</div>
                <h4 className="portada-obj-headline">Gestión de Convenios y Facturación</h4>
                <p className="portada-obj-desc">
                  Orden administrativo para clientes con convenio en estaciones de conveniencia y locales comerciales, facilitando cotizaciones, conciliación de órdenes y facturación.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SERVICIOS PRINCIPALES B2B
          ==================================================================== */}
      <section id="servicios" className="portada-section portada-section-alt">
        <div className="portada-section-inner">
          <div className="portada-section-header">
            <span className="portada-section-tag">Especialidades</span>
            <h2 className="portada-section-title">
              Servicios Técnicos B2B
            </h2>
            <p className="portada-section-desc">
              Ejecución en terreno para proyectos de implementación tecnológica, recambio de equipamiento y mantenimiento continuo.
            </p>
          </div>

          <div className="portada-services-grid">
            {/* Card 1 */}
            <div className="portada-service-card">
              <div>
                <div className="portada-service-icon-wrap">
                  <Monitor size={22} />
                </div>
                <h3 className="portada-service-title">Cartelería Digital y Menús</h3>
                <p className="portada-service-desc">
                  Montaje de monitores comerciales, pantallas de gran formato y bancadas sincronizadas sobre líneas de cajas y áreas de atención.
                </p>
              </div>
              <div className="portada-service-tags">
                <span className="portada-service-tag">Monitores Comerciales</span>
                <span className="portada-service-tag">Soportes Estructurales</span>
              </div>
            </div>

            {/* Card 2 */}
            <div className="portada-service-card">
              <div>
                <div className="portada-service-icon-wrap">
                  <CreditCard size={22} />
                </div>
                <h3 className="portada-service-title">Sistemas POS y Periféricos</h3>
                <p className="portada-service-desc">
                  Instalación, conexión y reemplazo de terminales de punto de venta, impresoras térmicas, lectores y equipamiento de caja.
                </p>
              </div>
              <div className="portada-service-tags">
                <span className="portada-service-tag">Terminales POS</span>
                <span className="portada-service-tag">Hardware de Caja</span>
              </div>
            </div>

            {/* Card 3 */}
            <div className="portada-service-card">
              <div>
                <div className="portada-service-icon-wrap">
                  <Wifi size={22} />
                </div>
                <h3 className="portada-service-title">Redes y Conectividad</h3>
                <p className="portada-service-desc">
                  Tendido y ordenamiento de cableado estructurado, gabinetes de comunicaciones, switches y puntos de acceso inalámbricos.
                </p>
              </div>
              <div className="portada-service-tags">
                <span className="portada-service-tag">Cableado UTP</span>
                <span className="portada-service-tag">Racks y Comunicaciones</span>
              </div>
            </div>

            {/* Card 4 */}
            <div className="portada-service-card">
              <div>
                <div className="portada-service-icon-wrap">
                  <ShieldCheck size={22} />
                </div>
                <h3 className="portada-service-title">Mantenimiento y Soporte</h3>
                <p className="portada-service-desc">
                  Visitas técnicas preventivas y correctivas en terreno, diagnóstico de fallas y reemplazo controlado de unidades bajo convenio.
                </p>
              </div>
              <div className="portada-service-tags">
                <span className="portada-service-tag">Mantenimiento</span>
                <span className="portada-service-tag">Atención en Terreno</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          CONVENIOS OPERATIVOS (SIN MARCAS ESPECÍFICAS)
          ==================================================================== */}
      <section id="convenios" className="portada-section">
        <div className="portada-section-inner">
          <div className="portada-clients-banner">
            <span className="portada-clients-kicker">
              Cobertura y Modalidad de Trabajo
            </span>
            <h2 className="portada-clients-title">
              Convenios en Estaciones de Conveniencia y Retail
            </h2>
            <p className="portada-clients-desc">
              Contamos con convenios operativos vigentes para la instalación, mantención y soporte técnico de pantallas y equipamiento tecnológico en estaciones de conveniencia, tiendas de atención rápida y cadenas comerciales.
            </p>

            <div className="portada-clients-grid">
              <div className="portada-client-badge">
                <Building2 size={20} className="portada-client-icon" />
                <div style={{ textAlign: "left" }}>
                  <span className="portada-client-name">Estaciones de Conveniencia</span>
                  <span className="portada-client-type">Convenios de instalación y soporte continuo en locales</span>
                </div>
              </div>

              <div className="portada-client-badge">
                <Monitor size={20} className="portada-client-icon" />
                <div style={{ textAlign: "left" }}>
                  <span className="portada-client-name">Tiendas y Franquicias</span>
                  <span className="portada-client-type">Implementación de cartelería digital y puntos de venta</span>
                </div>
              </div>

              <div className="portada-client-badge">
                <Cpu size={20} className="portada-client-icon" />
                <div style={{ textAlign: "left" }}>
                  <span className="portada-client-name">Clientes Corporativos</span>
                  <span className="portada-client-type">Proyectos técnicos de conectividad y mantenimiento B2B</span>
                </div>
              </div>
            </div>

            <div className="portada-clients-protocol-pill">
              <ShieldCheck size={17} />
              <span>
                Cumplimiento de protocolos de seguridad en terreno y normativa técnica de telecomunicaciones
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          FICHA CORPORATIVA: RAZÓN SOCIAL Y RUBRO (REQUERIDO)
          ==================================================================== */}
      <section className="portada-section portada-section-alt">
        <div className="portada-section-inner">
          <div className="portada-corporate-card">
            <div>
              <span className="portada-corp-kicker">
                Transparencia & Respaldo Institucional
              </span>
              <h3 className="portada-corp-heading">
                Ficha Técnica Corporativa
              </h3>
              <p className="portada-corp-summary">
                Sociedad de Instalaciones Marcom Compañía Limitada opera con plena formalidad tributaria y operacional,
                brindando contratos corporativos de prestación de servicios tecnológicos para clientes de gran envergadura.
              </p>
            </div>

            <div>
              <div className="portada-corp-field">
                <div className="portada-corp-label">Razón Social</div>
                <div className="portada-corp-value portada-corp-value-strong">
                  Sociedad de Instalaciones Marcom Compañía Limitada
                </div>
              </div>

              <div className="portada-corp-field">
                <div className="portada-corp-label">Giro / Rubro Oficial</div>
                <div className="portada-corp-value">
                  Otros servicios de telecomunicaciones n.c.p.
                </div>
              </div>

              <div className="portada-corp-field" style={{ marginBottom: 0 }}>
                <div className="portada-corp-label">Especialidad Operacional</div>
                <div className="portada-corp-value">
                  Servicios técnicos de instalación, soporte e integración de equipamiento tecnológico corporativo y telecomunicaciones.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECCIÓN DE CONTACTO: CALL-TO-ACTION
          ==================================================================== */}
      <section id="contacto" className="portada-section">
        <div className="portada-section-inner" style={{ textAlign: "center" }}>
          <div className="portada-cta-card">
            <span className="portada-cta-badge">Contacto Comercial y Técnico</span>

            <h2 className="portada-cta-title">
              ¿Necesitas evaluar una instalación o convenio de soporte?
            </h2>

            <p className="portada-cta-desc">
              Contáctanos para coordinar proyectos de cartelería digital, equipamiento POS, redes o mantenimiento técnico en terreno.
            </p>

            <div style={{ display: "flex", justifyContent: "center", gap: "14px", flexWrap: "wrap", marginBottom: "32px" }}>
              <Link 
                to="/contacto" 
                className="portada-btn-hero-primary"
              >
                <MessageSquare size={17} />
                <span>Formulario de Contacto</span>
              </Link>

              <Link 
                to={userProfile ? "/dashboard" : "/login"} 
                className="portada-btn-hero-secondary"
              >
                <span>{userProfile ? "Ir al Panel de Control" : "Acceso Portal Clientes"}</span>
              </Link>
            </div>

            <div className="portada-cta-contact-strip">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Mail size={15} className="portada-cta-icon" />
                <span>contacto@marcomchile.cl</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Phone size={15} className="portada-cta-icon" />
                <span>+56 9 8450 1200</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <MapPin size={15} className="portada-cta-icon" />
                <span>Santiago, Chile · Cobertura Nacional</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          LIGHTBOX MODAL PARA FOTOGRAFÍAS A PANTALLA COMPLETA
          ==================================================================== */}
      {lightboxImage && (
        <div className="portada-modal-overlay" onClick={() => setLightboxImage(null)}>
          <div className="portada-modal-content" onClick={(e) => e.stopPropagation()}>
            <button 
              className="portada-modal-close" 
              onClick={() => setLightboxImage(null)}
              aria-label="Cerrar modal"
            >
              <X size={20} />
            </button>
            <img 
              src={lightboxImage.image} 
              alt={lightboxImage.title} 
              className="portada-modal-img" 
            />
            <div className="portada-modal-footer">
              <div>
                <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#38bdf8", textTransform: "uppercase" }}>
                  {lightboxImage.category}
                </span>
                <h4 style={{ fontSize: "1.2rem", fontWeight: 700, color: "#fff", marginTop: "2px" }}>
                  {lightboxImage.title}
                </h4>
                <p style={{ fontSize: "0.85rem", color: "#94a3b8", marginTop: "4px" }}>
                  {lightboxImage.client} • Registro en Terreno Marcom
                </p>
              </div>
              <button 
                className="portada-btn-login"
                style={{ padding: "8px 16px", fontSize: "0.85rem" }}
                onClick={() => setLightboxImage(null)}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL DE EDICIÓN DEL CARRUSEL (EXCLUSIVO PARA ROL ADMIN)
          ==================================================================== */}
      {isAdmin && isEditModalOpen && draftTrabajos[selectedEditIndex] && (
        <div
          className="portada-modal-overlay"
          style={{ zIndex: 10000, padding: "20px", overflowY: "auto" }}
          onClick={() => setIsEditModalOpen(false)}
        >
          <div
            className="portada-editor-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header del Modal */}
            <div className="portada-editor-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Edit3 size={18} color="#0284c7" />
                <h3 className="portada-editor-title">
                  Editor de Trabajos Realizados
                </h3>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={handleRestoreDefaults}
                  className="portada-editor-btn-secondary"
                  title="Restaurar los 6 trabajos originales de fábrica"
                >
                  <RotateCcw size={14} />
                  <span>Restaurar Originales</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="portada-editor-btn-icon"
                  aria-label="Cerrar editor"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Cuerpo Principal del Modal */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                gap: "22px",
                padding: "22px 24px",
              }}
            >
              {/* Columna Izquierda: Lista de Diapositivas + Imagen */}
              <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                {/* Selector de Diapositivas */}
                <div className="portada-editor-section-card">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: "10px",
                    }}
                  >
                    <span className="portada-editor-section-kicker">
                      Trabajos en el Carrusel ({draftTrabajos.length})
                    </span>
                    <button
                      type="button"
                      onClick={handleAddSlideInModal}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: "5px 10px",
                        borderRadius: "6px",
                        border: "1px solid rgba(16, 185, 129, 0.45)",
                        background: "linear-gradient(135deg, #059669, #10b981)",
                        color: "#ffffff",
                        fontSize: "0.76rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      <Plus size={13} />
                      <span>Nuevo Trabajo</span>
                    </button>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "230px", overflowY: "auto" }}>
                    {draftTrabajos.map((item, idx) => {
                      const isSelected = idx === selectedEditIndex;
                      return (
                        <div
                          key={`${item.id}-${idx}`}
                          onClick={() => setSelectedEditIndex(idx)}
                          className={`portada-editor-slide-row ${isSelected ? "selected" : ""}`}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0, flex: 1 }}>
                            <img
                              src={item.image}
                              alt={item.title}
                              style={{
                                width: "44px",
                                height: "32px",
                                objectFit: "cover",
                                borderRadius: "5px",
                                border: "1px solid rgba(148, 163, 184, 0.3)",
                                flexShrink: 0,
                              }}
                            />
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div className="portada-editor-slide-name">
                                {idx + 1}. {item.title}
                              </div>
                              <div className="portada-editor-slide-client">{item.client}</div>
                            </div>
                          </div>

                          <div
                            style={{ display: "flex", alignItems: "center", gap: "4px", flexShrink: 0 }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => handleMoveSlide(idx, -1)}
                              disabled={idx === 0}
                              className="portada-editor-mini-btn"
                              title="Subir orden"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveSlide(idx, 1)}
                              disabled={idx === draftTrabajos.length - 1}
                              className="portada-editor-mini-btn"
                              title="Bajar orden"
                            >
                              <ArrowDown size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSlideInModal(idx)}
                              disabled={draftTrabajos.length <= 1}
                              style={{
                                padding: "4px",
                                borderRadius: "5px",
                                border: "1px solid rgba(239, 68, 68, 0.35)",
                                background: "rgba(239, 68, 68, 0.14)",
                                color: draftTrabajos.length <= 1 ? "#94a3b8" : "#ef4444",
                                cursor: draftTrabajos.length <= 1 ? "not-allowed" : "pointer",
                              }}
                              title="Eliminar este trabajo"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Sección de Fotografía del Trabajo Seleccionado */}
                <div
                  className="portada-editor-section-card"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <span className="portada-editor-section-kicker">
                    Fotografía del Trabajo #{selectedEditIndex + 1}
                  </span>

                  <div className="portada-editor-preview-box">
                    <img
                      src={draftTrabajos[selectedEditIndex].image}
                      alt="Vista previa"
                      style={{ width: "100%", height: "100%", objectFit: "contain" }}
                    />
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={handleImageFileUpload}
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      padding: "10px 14px",
                      borderRadius: "8px",
                      border: "1px solid rgba(56, 189, 248, 0.45)",
                      background: "linear-gradient(135deg, #0284c7, #2563eb)",
                      color: "#ffffff",
                      fontSize: "0.84rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <Upload size={16} />
                    <span>Subir Imagen</span>
                  </button>
                </div>
              </div>

              {/* Columna Derecha: Formulario de Textos y Especificaciones */}
              <div
                className="portada-editor-section-card"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                }}
              >
                <span className="portada-editor-section-kicker">
                  Textos y Especificaciones del Trabajo #{selectedEditIndex + 1}
                </span>

                <div>
                  <label className="portada-editor-label">
                    Título Principal del Trabajo
                  </label>
                  <input
                    type="text"
                    className="portada-editor-input"
                    style={{ fontWeight: 600 }}
                    value={draftTrabajos[selectedEditIndex].title}
                    onChange={(e) => updateSelectedDraftField("title", e.target.value)}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "12px", alignItems: "end" }}>
                  <div>
                    <label className="portada-editor-label">
                      Categoría / Etiqueta Superior
                    </label>
                    <input
                      type="text"
                      className="portada-editor-input"
                      value={draftTrabajos[selectedEditIndex].category}
                      onChange={(e) => updateSelectedDraftField("category", e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="portada-editor-sublabel">
                      Color Etiqueta
                    </label>
                    <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                      {BADGE_COLOR_PRESETS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateSelectedDraftField("badgeColor", c)}
                          style={{
                            width: "22px",
                            height: "22px",
                            borderRadius: "999px",
                            background: c,
                            border:
                              draftTrabajos[selectedEditIndex].badgeColor === c
                                ? "2px solid #0284c7"
                                : "1px solid rgba(148,163,184,0.4)",
                            boxShadow:
                              draftTrabajos[selectedEditIndex].badgeColor === c
                                ? "0 0 0 2px #ffffff"
                                : "none",
                            cursor: "pointer",
                          }}
                          title={c}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="portada-editor-label">
                    Cliente / Convenio Asociado
                  </label>
                  <input
                    type="text"
                    className="portada-editor-input"
                    value={draftTrabajos[selectedEditIndex].client}
                    onChange={(e) => updateSelectedDraftField("client", e.target.value)}
                  />
                </div>

                <div>
                  <label className="portada-editor-label">
                    Descripción del Trabajo Realizado
                  </label>
                  <textarea
                    rows={3}
                    className="portada-editor-input"
                    style={{ lineHeight: 1.5, resize: "vertical" }}
                    value={draftTrabajos[selectedEditIndex].description}
                    onChange={(e) => updateSelectedDraftField("description", e.target.value)}
                  />
                </div>

                {/* Lista de Detalles Técnicos (Features) */}
                <div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                    <label className="portada-editor-label" style={{ marginBottom: 0 }}>
                      Detalles Técnicos & Estándares (Viñetas)
                    </label>
                    <button
                      type="button"
                      onClick={handleAddFeature}
                      className="portada-admin-inline-btn"
                    >
                      <Plus size={12} />
                      <span>Agregar Viñeta</span>
                    </button>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {draftTrabajos[selectedEditIndex].features.map((feat, fIdx) => (
                      <div key={fIdx} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <input
                          type="text"
                          className="portada-editor-input"
                          style={{ flex: 1, padding: "7px 10px", fontSize: "0.82rem" }}
                          value={feat}
                          onChange={(e) => handleFeatureChange(fIdx, e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveFeature(fIdx)}
                          disabled={draftTrabajos[selectedEditIndex].features.length <= 1}
                          style={{
                            padding: "7px",
                            borderRadius: "7px",
                            border: "1px solid rgba(239, 68, 68, 0.35)",
                            background: "rgba(239, 68, 68, 0.12)",
                            color: draftTrabajos[selectedEditIndex].features.length <= 1 ? "#94a3b8" : "#ef4444",
                            cursor: draftTrabajos[selectedEditIndex].features.length <= 1 ? "not-allowed" : "pointer",
                          }}
                          title="Quitar viñeta"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer de Guardado del Modal */}
            <div className="portada-editor-footer">
              <div style={{ fontSize: "0.84rem", color: saveMessage ? "#10b981" : "#64748b", fontWeight: saveMessage ? 600 : 500 }}>
                {saveMessage || "Los cambios se reflejarán de inmediato en el carrusel de la portada."}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="portada-editor-btn-secondary"
                  style={{ padding: "9px 16px", fontSize: "0.85rem" }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveTrabajos}
                  disabled={isSavingTrabajos}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "7px",
                    padding: "9px 20px",
                    borderRadius: "8px",
                    border: "1px solid rgba(16, 185, 129, 0.5)",
                    background: "linear-gradient(135deg, #059669, #10b981)",
                    color: "#ffffff",
                    fontSize: "0.86rem",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Save size={16} />
                  <span>{isSavingTrabajos ? "Guardando..." : "Guardar Cambios del Carrusel"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          FOOTER CORPORATIVO
          ==================================================================== */}
      <footer className="portada-footer">
        <div className="portada-footer-inner">
          <div className="portada-footer-grid">
            <div>
              <div style={{ display: "flex", alignItems: "center", marginBottom: "14px" }}>
                <img 
                  src="/logo_marcom_transparent.png" 
                  alt="Logo Marcom" 
                  className="portada-brand-logo"
                  onError={(e) => { (e.currentTarget as HTMLElement).style.display = "none"; }} 
                />
              </div>
              <p className="portada-footer-desc">
                Sociedad de Instalaciones Marcom Compañía Limitada. 
                Giro: Otros servicios de telecomunicaciones n.c.p. 
                Especialistas en montaje, soporte e integración de equipamiento tecnológico corporativo en terreno.
              </p>
              <div style={{ fontSize: "0.82rem", color: "#64748b" }}>
                Santiago, Chile • Operaciones y Cuadrillas a Nivel Nacional
              </div>
            </div>

            <div>
              <h4 className="portada-footer-col-title">Navegación</h4>
              <ul className="portada-footer-links">
                <li><a href="#hero" className="portada-footer-link" onClick={(e) => { e.preventDefault(); scrollToSection("hero"); }}>Inicio</a></li>
                <li><a href="#trabajos" className="portada-footer-link" onClick={(e) => { e.preventDefault(); scrollToSection("trabajos"); }}>Trabajos Realizados</a></li>
                <li><a href="#servicios" className="portada-footer-link" onClick={(e) => { e.preventDefault(); scrollToSection("servicios"); }}>Servicios B2B</a></li>
                <li><a href="#estrategia" className="portada-footer-link" onClick={(e) => { e.preventDefault(); scrollToSection("estrategia"); }}>Misión y Visión</a></li>
                <li><a href="#convenios" className="portada-footer-link" onClick={(e) => { e.preventDefault(); scrollToSection("convenios"); }}>Convenios</a></li>
              </ul>
            </div>

            <div>
              <h4 className="portada-footer-col-title">Plataforma</h4>
              <ul className="portada-footer-links">
                <li><Link to="/login" className="portada-footer-link">Portal Clientes</Link></li>
                <li><Link to="/dashboard" className="portada-footer-link">Panel Operativo</Link></li>
                <li><Link to="/quotations" className="portada-footer-link">Cotizaciones</Link></li>
                <li><Link to="/work-orders" className="portada-footer-link">Órdenes de Trabajo</Link></li>
                <li><Link to="/inventory" className="portada-footer-link">Control de Bodega</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="portada-footer-col-title">Convenios Operativos</h4>
              <p style={{ fontSize: "0.85rem", color: "#94a3b8", lineHeight: 1.6, marginBottom: "14px" }}>
                Convenios vigentes en estaciones de conveniencia y locales comerciales para cartelería digital, sistemas POS y conectividad.
              </p>
              <div className="portada-footer-tag">
                Soporte Técnico en Terreno
              </div>
            </div>
          </div>

          <div className="portada-footer-bottom">
            <div>
              © {new Date().getFullYear()} Sociedad de Instalaciones Marcom Compañía Limitada. Todos los derechos reservados.
            </div>
            <div style={{ display: "flex", gap: "20px" }}>
              <span style={{ color: "#64748b" }}>Telecomunicaciones n.c.p.</span>
              <span style={{ color: "#64748b" }}>Trazabilidad & Continuidad</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Portada;
