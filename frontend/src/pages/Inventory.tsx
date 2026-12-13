import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { 
  Plus, 
  X, 
  Loader2, 
  Shuffle, 
  UploadCloud, 
  Store, 
  Warehouse, 
  MapPin, 
  User, 
  Briefcase,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  FileText,
  Trash2,
  Edit2,
  AlertTriangle,
  AlertCircle,
  QrCode,
  Printer,
  ExternalLink
} from "lucide-react";
import { inventoryService } from "../services/inventory";
import { authService, type Convenio } from "../services/auth";
import { LocationWeatherBadge } from "../components/LocationWeatherBadge";
import { generateQrMatrix } from "../utils/qrGenerator";
import { useGlobalFilter } from "../utils/globalFilter";

const REGIONES_MAP_JS: Record<number, string> = {
  1: "Región de Tarapacá",
  2: "Región de Antofagasta",
  3: "Región de Atacama",
  4: "Región de Coquimbo",
  5: "Región de Valparaíso",
  6: "Región del Libertador General Bernardo O'Higgins",
  7: "Región del Maule",
  8: "Región del Biobío",
  9: "Región de La Araucanía",
  10: "Región de Los Lagos",
  11: "Región de Aysén",
  12: "Región de Magallanes y de la Antártica Chilena",
  13: "Región Metropolitana",
  14: "Región de Los Ríos",
  15: "Región de Arica y Parinacota",
  16: "Región de Ñuble"
};

type Location = {
  ubicacion_id: string;
  codigo_local?: string | null;
  nombre: string;
  direccion: string;
  zona?: string | null;
  region: string;
  provincia?: string | null;
  comuna?: string | null;
  cantidad_pantallas?: number;
  precio_instalacion_uf?: number;
  precio_transporte_uf?: number;
  es_bodega: boolean;
  convenio_id?: string | null;
  nombre_encargado?: string | null;
  telefono_encargado?: string | null;
  correo_encargado?: string | null;
  activo?: boolean;
};

type ProductCatalog = {
  producto_id: string;
  sku: string;
  nombre: string;
  marca: string;
  categoria: string;
  pulgadas?: number | null;
  descripcion?: string | null;
};

type Asset = {
  activo_id: string;
  producto_id: string;
  numero_serie: string;
  codigo_qr?: string | null;
  estado_actual: string;
  ubicacion_actual_id: string;
  producto?: ProductCatalog | null;
  ubicacion_actual?: Location | null;
};

type StockMovement = {
  movimiento_id: string;
  activo_id: string;
  ubicacion_origen_id: string | null;
  ubicacion_destino_id: string;
  motivo: string;
  creado_en: string;
  activo?: Asset | null;
};

export const Inventory: React.FC = () => {
  const [currentUser] = useState<any>(() => {
    const userJson = localStorage.getItem("marcom_user");
    return userJson ? JSON.parse(userJson) : null;
  });

  const userRole = currentUser?.rol || "CLIENTE_ESTANDAR";
  const isClient = userRole === "CLIENTE_CONVENIO" || userRole === "CLIENTE_ESTANDAR";
  const isTech = userRole === "TECNICO_TERRENO";
  const isAdminOrJefe = userRole === "ADMIN" || userRole === "JEFE_BODEGA";

  const [activeTab, setActiveTab] = useState<"locations" | "products" | "assets" | "movements">(
    isClient ? "locations" : "assets"
  );

  // Data States
  const [locations, setLocations] = useState<Location[]>([]);
  const [agreements, setAgreements] = useState<Convenio[]>([]);
  const [products, setProducts] = useState<ProductCatalog[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals Open State
  const [modalOpen, setModalOpen] = useState<"location" | "bulk_locations" | "product" | "asset" | "movement" | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Edit & Delete States
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [locationToDelete, setLocationToDelete] = useState<Location | null>(null);
  const [deleteLocationLoading, setDeleteLocationLoading] = useState(false);
  const [deleteLocationError, setDeleteLocationError] = useState<string | null>(null);

  const [editingProduct, setEditingProduct] = useState<ProductCatalog | null>(null);
  const [productToDelete, setProductToDelete] = useState<ProductCatalog | null>(null);
  const [deleteProductLoading, setDeleteProductLoading] = useState(false);
  const [deleteProductError, setDeleteProductError] = useState<string | null>(null);

  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [assetToDelete, setAssetToDelete] = useState<Asset | null>(null);
  const [deleteAssetLoading, setDeleteAssetLoading] = useState(false);
  const [deleteAssetError, setDeleteAssetError] = useState<string | null>(null);
  const [qrPreviewAsset, setQrPreviewAsset] = useState<Asset | null>(null);
  const [qrPayloadMode, setQrPayloadMode] = useState<"url" | "text">("url");

  // Form Fields
  // Location Form
  const [locCode, setLocCode] = useState("");
  const [locName, setLocName] = useState("");
  const [locAddress, setLocAddress] = useState("");
  const [locZona, setLocZona] = useState("");
  const [locRegion, setLocRegion] = useState("");
  const [locProvincia, setLocProvincia] = useState("");
  const [locComuna, setLocComuna] = useState("");
  const [locPantallas, setLocPantallas] = useState<number>(3);
  const [locAgreementId, setLocAgreementId] = useState("");
  const [locManagerName, setLocManagerName] = useState("");
  const [locManagerPhone, setLocManagerPhone] = useState("");
  const [locManagerEmail, setLocManagerEmail] = useState("");
  const [locIsWarehouse, setLocIsWarehouse] = useState(false);

  // Bulk Locations Form
  const [bulkLocJson, setBulkLocJson] = useState("");
  const [bulkAgreementId, setBulkAgreementId] = useState("");
  const [bulkFileName, setBulkFileName] = useState("");
  const [bulkRowCount, setBulkRowCount] = useState<number | null>(null);
  const [bulkMode, setBulkMode] = useState<"file" | "text">("file");

  // Product Form
  const [prodSku, setProdSku] = useState("");
  const [prodName, setProdName] = useState("");
  const [prodBrand, setProdBrand] = useState("");
  const [prodCategory, setProdCategory] = useState("");
  const [prodSize, setProdSize] = useState<number>(0);
  const [prodDesc, setProdDesc] = useState("");

  // Asset Form
  const [assetProductId, setAssetProductId] = useState("");
  const [assetSerial, setAssetSerial] = useState("");
  const [assetQrCode, setAssetQrCode] = useState("");
  const [assetStatus, setAssetStatus] = useState("NUEVO");
  const [assetLocationId, setAssetLocationId] = useState("");

  // Movement Form
  const [moveAssetId, setMoveAssetId] = useState("");
  const [moveDestId, setMoveDestId] = useState("");
  const [moveReason, setMoveReason] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [locsData, prodsData, assetsData, movesData, agreementsData] = await Promise.all([
        inventoryService.getLocations(),
        inventoryService.getProducts(),
        inventoryService.getAssets(),
        inventoryService.getMovements(),
        authService.getAgreements().catch(() => [] as Convenio[])
      ]);

      setLocations(locsData);
      setProducts(prodsData);
      setAssets(assetsData);
      setAgreements(agreementsData);
      setMovements(movesData.map((movement) => ({
        ...movement,
        ubicacion_origen_id: movement.ubicacion_origen_id ?? null
      })));
    } catch (err: any) {
      setError(err?.message || "Ocurrió un error al cargar datos de inventario.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const closeModals = () => {
    setModalOpen(null);
    setModalError(null);
    setEditingLocation(null);
    setEditingProduct(null);
    setEditingAsset(null);
    // Clear forms
    setLocCode(""); setLocName(""); setLocAddress(""); setLocZona(""); setLocRegion(""); setLocProvincia(""); setLocComuna(""); 
    setLocPantallas(3); setLocAgreementId(""); setLocManagerName(""); setLocManagerPhone(""); setLocManagerEmail(""); 
    setLocIsWarehouse(false); 
    setBulkLocJson(""); setBulkAgreementId(""); setBulkFileName(""); setBulkRowCount(null); setBulkMode("file");
    setProdSku(""); setProdName(""); setProdBrand(""); setProdCategory(""); setProdSize(0); setProdDesc("");
    setAssetProductId(""); setAssetSerial(""); setAssetQrCode(""); setAssetStatus("NUEVO"); setAssetLocationId("");
    setMoveAssetId(""); setMoveDestId(""); setMoveReason("");
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBulkFileName(file.name);
    setModalError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = (event.target?.result as string) || "";
      setBulkLocJson(content);
      const lines = content.split(/\r?\n/).filter(l => l.trim().length > 0);
      setBulkRowCount(Math.max(0, lines.length - 1));
    };
    reader.onerror = () => {
      setModalError("No se pudo leer el archivo CSV seleccionado.");
    };
    reader.readAsText(file, "UTF-8");
  };

  const handleDownloadTemplate = () => {
    const template = `codigo_local,nombre,direccion,zona,region,provincia,comuna,cantidad_pantallas,precio_instalacion_uf,precio_transporte_uf\nEDS-10097,EDS 10097 - Alto Hospicio,AV. TENIENTE ARTURO MERINO CORREA N° 3945,OZN,Región de Tarapacá,Iquique,Alto Hospicio,3,0.0,0.0\nEDS-10004,EDS 10004 - Antofagasta,AV. ANTONIO RENDIC N° 3855,OZN,Región de Antofagasta,Antofagasta,Antofagasta,3,0.0,0.0\nEDS-60321,EDS 60321 - Doñihue,AV. CACHAPOAL N° 2,OS,Región del Libertador General Bernardo O'Higgins,Cachapoal,Doñihue,3,0.0,0.0`;
    const blob = new Blob([template], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plantilla_locales_marcom.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleEditLocation = (loc: Location) => {
    setEditingLocation(loc);
    setLocCode(loc.codigo_local || "");
    setLocName(loc.nombre);
    setLocAddress(loc.direccion);
    setLocZona(loc.zona || "");
    setLocRegion(loc.region);
    setLocProvincia(loc.provincia || "");
    setLocComuna(loc.comuna || "");
    setLocPantallas(loc.cantidad_pantallas || 0);
    setLocAgreementId(loc.convenio_id || "");
    setLocManagerName(loc.nombre_encargado || "");
    setLocManagerPhone(loc.telefono_encargado || "");
    setLocManagerEmail(loc.correo_encargado || "");
    setLocIsWarehouse(loc.es_bodega);
    setModalOpen("location");
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    setModalError(null);
    try {
      const locData = {
        codigo_local: locCode || null,
        nombre: locName,
        direccion: locAddress,
        zona: locZona || null,
        region: locRegion,
        provincia: locProvincia || null,
        comuna: locComuna || null,
        cantidad_pantallas: locPantallas ? Number(locPantallas) : 0,
        convenio_id: locAgreementId || null,
        nombre_encargado: locManagerName || null,
        telefono_encargado: locManagerPhone || null,
        correo_encargado: locManagerEmail || null,
        es_bodega: locIsWarehouse,
        activo: true
      };
      if (editingLocation) {
        await inventoryService.updateLocation(editingLocation.ubicacion_id, locData);
      } else {
        await inventoryService.createLocation(locData);
      }
      closeModals();
      fetchData();
    } catch (err: any) {
      setModalError(err?.message || `No se pudo ${editingLocation ? "actualizar" : "crear"} la ubicación.`);
    } finally {
      setModalLoading(false);
    }
  };

  const handleConfirmDeleteLocation = async () => {
    if (!locationToDelete) return;
    setDeleteLocationLoading(true);
    setDeleteLocationError(null);
    try {
      await inventoryService.deleteLocation(locationToDelete.ubicacion_id);
      setLocationToDelete(null);
      fetchData();
    } catch (err: any) {
      setDeleteLocationError(err?.message || "No se pudo eliminar la ubicación.");
    } finally {
      setDeleteLocationLoading(false);
    }
  };

  const handleBulkCreateLocations = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    setModalError(null);
    try {
      let parsedData: any[] = [];
      const trimmed = bulkLocJson.trim();
      if (!trimmed) {
        throw new Error("Por favor selecciona un archivo CSV o ingresa los datos a importar.");
      }
      
      if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
        try {
          const json = JSON.parse(trimmed);
          parsedData = Array.isArray(json) ? json : [json];
          // Asignar convenio seleccionado si no tiene
          parsedData = parsedData.map(item => ({
            ...item,
            convenio_id: item.convenio_id || (bulkAgreementId || null)
          }));
        } catch (parseErr: any) {
          throw new Error("Formato JSON inválido: " + parseErr.message);
        }
      } else {
        // Soporte de importación directa de CSV
        const lines = trimmed.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        if (lines.length < 2) {
          throw new Error("El archivo CSV debe contener cabecera y filas de datos.");
        }
        const delimiter = lines[0].includes(";") ? ";" : ",";
        const headers = lines[0].split(delimiter).map(h => h.trim().replace(/^["']|["']$/g, ""));
        
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(delimiter).map(c => c.trim().replace(/^["']|["']$/g, ""));
          const rowObj: any = {};
          headers.forEach((h, idx) => {
            rowObj[h] = cols[idx] !== undefined ? cols[idx] : "";
          });
          
          const rawEds = rowObj.codigo_local || rowObj.EDS || rowObj.eds;
          if (!rawEds || String(rawEds).toLowerCase().includes("total")) continue;
          const codigo = String(rawEds).startsWith("EDS-") ? String(rawEds) : `EDS-${rawEds}`;
          const comunaVal = rowObj.comuna || rowObj.Comuna || "";
          
          // Mapeo inteligente de región
          let regVal = rowObj.region || rowObj["Región"] || rowObj.Region || "Región Metropolitana";
          const numReg = Number(regVal);
          if (!isNaN(numReg) && REGIONES_MAP_JS[numReg]) {
            regVal = REGIONES_MAP_JS[numReg];
          }
          
          parsedData.push({
            codigo_local: codigo,
            nombre: rowObj.nombre || `EDS ${codigo.replace("EDS-", "")} - ${comunaVal || "Copec"}`,
            direccion: rowObj.direccion || rowObj["Dirección"] || rowObj.Direccion || "Sin dirección",
            zona: rowObj.zona || rowObj.Zona || null,
            region: regVal,
            provincia: rowObj.provincia || rowObj.Provincia || null,
            comuna: comunaVal || null,
            cantidad_pantallas: Number(rowObj.cantidad_pantallas || rowObj["#Pantallas"] || 3) || 3,
            precio_instalacion_uf: Number(rowObj.precio_instalacion_uf || rowObj["Precio Instalación [UF]"] || 0) || 0,
            precio_transporte_uf: Number(rowObj.precio_transporte_uf || rowObj["Precio Transporte [UF]"] || 0) || 0,
            convenio_id: rowObj.convenio_id || (bulkAgreementId || null),
            es_bodega: false
          });
        }
      }

      if (parsedData.length === 0) {
        throw new Error("No se detectaron registros válidos para importar en el archivo.");
      }

      await inventoryService.bulkCreateLocations(parsedData);
      closeModals();
      fetchData();
    } catch (err: any) {
      setModalError(err?.message || "No se pudieron cargar los locales de forma masiva.");
    } finally {
      setModalLoading(false);
    }
  };

  const handleEditProduct = (prod: ProductCatalog) => {
    setEditingProduct(prod);
    setProdSku(prod.sku);
    setProdName(prod.nombre);
    setProdBrand(prod.marca);
    setProdCategory(prod.categoria);
    setProdSize(prod.pulgadas || 0);
    setProdDesc(prod.descripcion || "");
    setModalOpen("product");
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    setModalError(null);
    try {
      const prodData = {
        sku: prodSku,
        nombre: prodName,
        marca: prodBrand,
        categoria: prodCategory,
        pulgadas: prodSize ? Number(prodSize) : null,
        descripcion: prodDesc || null
      };
      if (editingProduct) {
        await inventoryService.updateProduct(editingProduct.producto_id, prodData);
      } else {
        await inventoryService.createProduct(prodData);
      }
      closeModals();
      fetchData();
    } catch (err: any) {
      setModalError(err?.message || `No se pudo ${editingProduct ? "actualizar" : "registrar"} el producto.`);
    } finally {
      setModalLoading(false);
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!productToDelete) return;
    setDeleteProductLoading(true);
    setDeleteProductError(null);
    try {
      await inventoryService.deleteProduct(productToDelete.producto_id);
      setProductToDelete(null);
      fetchData();
    } catch (err: any) {
      setDeleteProductError(err?.message || "No se pudo eliminar el producto.");
    } finally {
      setDeleteProductLoading(false);
    }
  };

  const handleEditAsset = (asset: Asset) => {
    setEditingAsset(asset);
    setAssetProductId(asset.producto_id);
    setAssetSerial(asset.numero_serie);
    setAssetQrCode(asset.codigo_qr || "");
    setAssetStatus(asset.estado_actual);
    setAssetLocationId(asset.ubicacion_actual_id);
    setModalOpen("asset");
  };

  const handleSaveAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    setModalError(null);
    try {
      const normalizedSerial = assetSerial.trim();
      const autoQr = assetQrCode.trim() || `QR-MC-${normalizedSerial.toUpperCase()}`;
      const assetData = {
        producto_id: assetProductId,
        numero_serie: normalizedSerial,
        codigo_qr: autoQr,
        estado_actual: assetStatus,
        ubicacion_actual_id: assetLocationId
      };
      if (editingAsset) {
        await inventoryService.updateAsset(editingAsset.activo_id, assetData);
      } else {
        await inventoryService.createAsset(assetData);
      }
      closeModals();
      fetchData();
    } catch (err: any) {
      setModalError(err?.message || `No se pudo ${editingAsset ? "actualizar" : "registrar"} el activo.`);
    } finally {
      setModalLoading(false);
    }
  };

  const getAssetPublicUrl = (asset: Asset) => {
    const prod = asset.producto || products.find(p => p.producto_id === asset.producto_id);
    const loc = asset.ubicacion_actual || locations.find(l => l.ubicacion_id === asset.ubicacion_actual_id);
    const params = new URLSearchParams();
    if (prod?.nombre) params.set("m", prod.nombre);
    if (prod?.marca) params.set("br", prod.marca);
    if (prod?.sku) params.set("sku", prod.sku);
    if (prod?.pulgadas) params.set("in", String(prod.pulgadas));
    if (asset.numero_serie) params.set("sn", asset.numero_serie);
    if (asset.codigo_qr) params.set("qr", asset.codigo_qr);
    if (asset.estado_actual) params.set("est", asset.estado_actual);
    if (loc?.nombre) params.set("loc", loc.nombre);
    if (loc?.codigo_local) params.set("cod", loc.codigo_local);
    if (loc?.direccion) params.set("dir", loc.direccion);
    if (loc?.comuna) params.set("com", loc.comuna);
    if (loc?.region) params.set("reg", loc.region);
    if (loc?.nombre_encargado) params.set("resp", loc.nombre_encargado);
    if (loc?.telefono_encargado) params.set("tel", loc.telefono_encargado);
    if (loc?.correo_encargado) params.set("mail", loc.correo_encargado);
    return `${window.location.origin}/ficha-equipo/${asset.activo_id}?${params.toString()}`;
  };

  const getAssetDirectTextPayload = (asset: Asset) => {
    const prod = asset.producto || products.find(p => p.producto_id === asset.producto_id);
    const loc = asset.ubicacion_actual || locations.find(l => l.ubicacion_id === asset.ubicacion_actual_id);
    const lines = [
      "MARCOM CHILE - FICHA DE EQUIPO",
      `Modelo: ${prod?.nombre || "Monitor Profesional"} (${prod?.marca || "MARCOM"})`,
      `SKU: ${prod?.sku || "S/N"}`,
      `Serie: ${asset.numero_serie}`,
      `Ubicacion: ${loc?.codigo_local ? `[${loc.codigo_local}] ` : ""}${loc?.nombre || "Por asignar"}`,
      `Direccion: ${loc?.direccion || "-"}, ${loc?.comuna || ""}`,
      `Responsable: ${loc?.nombre_encargado || "Operaciones MARCOM"}${loc?.telefono_encargado ? ` (${loc.telefono_encargado})` : ""}`
    ];
    return lines.join("\n");
  };

  const handlePrintAssetQrLabel = (asset: Asset, mode: "url" | "text") => {
    const prod = asset.producto || products.find(p => p.producto_id === asset.producto_id);
    const loc = asset.ubicacion_actual || locations.find(l => l.ubicacion_id === asset.ubicacion_actual_id);
    const payload = mode === "url" ? getAssetPublicUrl(asset) : getAssetDirectTextPayload(asset);
    const matrix = generateQrMatrix(payload);
    const size = matrix.length;
    const quiet = 3;
    const total = size + quiet * 2;

    let rects = "";
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c]) {
          rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="#000000" />`;
        }
      }
    }

    const svgHtml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="210" height="210" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#ffffff"/>${rects}</svg>`;
    const printWin = window.open("", "_blank", "width=680,height=640");
    if (!printWin) return;
    printWin.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Etiqueta QR - ${asset.numero_serie}</title>
        <style>
          body { font-family: Arial, Helvetica, sans-serif; margin: 24px; color: #0f172a; background: #fff; }
          .sticker {
            width: 520px;
            border: 3px solid #0f172a;
            border-radius: 14px;
            padding: 18px 20px;
            display: grid;
            grid-template-columns: 215px 1fr;
            gap: 18px;
            align-items: center;
          }
          .header-bar {
            grid-column: 1 / -1;
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid #0f172a;
            padding-bottom: 8px;
            margin-bottom: 4px;
          }
          .brand { font-size: 18px; font-weight: 900; letter-spacing: 0.5px; }
          .qr-tag { font-family: monospace; font-size: 13px; font-weight: 700; background: #e2e8f0; padding: 3px 8px; border-radius: 6px; }
          .info-col { font-size: 12.5px; line-height: 1.5; }
          .info-col .model { font-size: 15px; font-weight: 800; margin-bottom: 6px; color: #000; }
          .field { margin-bottom: 5px; }
          .field strong { color: #000; }
          .mono { font-family: monospace; font-weight: 800; font-size: 13.5px; }
          @media print {
            .no-print { display: none; }
            body { margin: 0; }
          }
        </style>
      </head>
      <body>
        <div class="no-print" style="margin-bottom: 16px;">
          <button onclick="window.print()" style="padding: 10px 18px; font-weight: 700; background: #0284c7; color: #fff; border: none; border-radius: 8px; cursor: pointer;">
            🖨️ Imprimir Etiqueta Ahora
          </button>
        </div>
        <div class="sticker">
          <div class="header-bar">
            <span class="brand">MARCOM CHILE — IDENTIFICACIÓN DE EQUIPO</span>
            <span class="qr-tag">${asset.codigo_qr || `QR-MC-${asset.numero_serie}`}</span>
          </div>
          <div style="text-align: center;">
            ${svgHtml}
            <div style="font-size: 10px; font-weight: 700; margin-top: 4px;">ESCANEAR CON CÁMARA DEL CELULAR</div>
          </div>
          <div class="info-col">
            <div class="model">${prod?.nombre || "Monitor Profesional"} (${prod?.marca || "MARCOM"})</div>
            <div class="field"><strong>SKU:</strong> <span class="mono">${prod?.sku || "S/N"}</span></div>
            <div class="field"><strong>N° de Serie:</strong> <span class="mono">${asset.numero_serie}</span></div>
            <hr style="border: none; border-top: 1px dashed #94a3b8; margin: 8px 0;" />
            <div class="field"><strong>Ubicación / Sucursal:</strong><br/>${loc?.codigo_local ? `[${loc.codigo_local}] ` : ""}${loc?.nombre || "Por asignar"}</div>
            <div class="field"><strong>Dirección / Sala:</strong><br/>${loc?.direccion || "-"}${loc?.comuna ? `, ${loc.comuna}` : ""}</div>
            <div class="field"><strong>Responsable / Área:</strong><br/>${loc?.nombre_encargado || "Operaciones MARCOM"}${loc?.telefono_encargado ? ` · Tel: ${loc.telefono_encargado}` : ""}</div>
          </div>
        </div>
      </body>
      </html>
    `);
    printWin.document.close();
  };

  const handleConfirmDeleteAsset = async () => {
    if (!assetToDelete) return;
    setDeleteAssetLoading(true);
    setDeleteAssetError(null);
    try {
      await inventoryService.deleteAsset(assetToDelete.activo_id);
      setAssetToDelete(null);
      fetchData();
    } catch (err: any) {
      setDeleteAssetError(err?.message || "No se pudo eliminar el activo.");
    } finally {
      setDeleteAssetLoading(false);
    }
  };

  const handleCreateMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    setModalError(null);
    try {
      const selectedAsset = assets.find(a => a.activo_id === moveAssetId);
      await inventoryService.createMovement({
        activo_id: moveAssetId,
        ubicacion_origen_id: selectedAsset?.ubicacion_actual_id || null,
        ubicacion_destino_id: moveDestId,
        usuario_movimiento_id: "00000000-0000-0000-0000-000000000000", // Will be overwritten by backend using JWT user ID
        motivo: moveReason
      });
      closeModals();
      fetchData();
    } catch (err: any) {
      setModalError(err?.message || "No se pudo registrar el movimiento.");
    } finally {
      setModalLoading(false);
    }
  };

  const { selectedConvenioId, globalSearchQuery } = useGlobalFilter();
  const qInv = globalSearchQuery.trim().toLowerCase();

  const filteredLocations = locations.filter((l) => {
    if (selectedConvenioId && String(l.convenio_id) !== String(selectedConvenioId)) return false;
    if (
      qInv &&
      !l.nombre?.toLowerCase().includes(qInv) &&
      !l.codigo_local?.toLowerCase().includes(qInv) &&
      !l.comuna?.toLowerCase().includes(qInv) &&
      !l.region?.toLowerCase().includes(qInv) &&
      !l.direccion?.toLowerCase().includes(qInv) &&
      !l.nombre_encargado?.toLowerCase().includes(qInv)
    ) {
      return false;
    }
    return true;
  });

  const allowedLocIds = new Set(
    locations
      .filter((l) => !selectedConvenioId || String(l.convenio_id) === String(selectedConvenioId))
      .map((l) => l.ubicacion_id)
  );

  const filteredAssets = assets.filter((asset) => {
    if (selectedConvenioId && !allowedLocIds.has(asset.ubicacion_actual_id)) return false;
    if (qInv) {
      const prod = asset.producto || products.find((p) => p.producto_id === asset.producto_id);
      const loc = asset.ubicacion_actual || locations.find((l) => l.ubicacion_id === asset.ubicacion_actual_id);
      const match =
        asset.numero_serie?.toLowerCase().includes(qInv) ||
        asset.codigo_qr?.toLowerCase().includes(qInv) ||
        asset.estado_actual?.toLowerCase().includes(qInv) ||
        prod?.nombre?.toLowerCase().includes(qInv) ||
        prod?.sku?.toLowerCase().includes(qInv) ||
        loc?.nombre?.toLowerCase().includes(qInv) ||
        loc?.codigo_local?.toLowerCase().includes(qInv) ||
        loc?.comuna?.toLowerCase().includes(qInv);
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="inventory-view animate-fade-in">
      {error && (
        <div className="badge error" style={{ width: "100%", padding: "12px", marginBottom: "20px", borderRadius: "8px" }}>
          {error}
        </div>
      )}

      {/* Tabs Header */}
      <div className="tabs-header">
        {!isClient && (
          <button 
            className={`tab-btn ${activeTab === "assets" ? "active" : ""}`}
            onClick={() => setActiveTab("assets")}
          >
            <Warehouse size={16} />
            <span>Activos Seriados</span>
          </button>
        )}
        <button 
          className={`tab-btn ${activeTab === "locations" ? "active" : ""}`}
          onClick={() => setActiveTab("locations")}
        >
          <MapPin size={16} />
          <span>{isClient ? "Mis Locales y Pantallas" : "Bodegas y Locales"}</span>
        </button>
        {!isClient && (
          <button 
            className={`tab-btn ${activeTab === "products" ? "active" : ""}`}
            onClick={() => setActiveTab("products")}
          >
            <Store size={16} />
            <span>Catálogo</span>
          </button>
        )}
        {isAdminOrJefe && (
          <button 
            className={`tab-btn ${activeTab === "movements" ? "active" : ""}`}
            onClick={() => setActiveTab("movements")}
          >
            <Shuffle size={16} />
            <span>Movimientos de Stock</span>
          </button>
        )}
      </div>

      {/* Tab Contents */}
      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: "60px" }}>
          <Loader2 className="spin" style={{ animation: "spin 1s linear infinite" }} />
        </div>
      ) : (
        <div className="glass-panel card-container">
          
          {/* TAB 1: ASSETS */}
          {activeTab === "assets" && (
            <>
              <div className="panel-title">
                <span>Inventario de Activos Físicos</span>
                {(isAdminOrJefe || isTech) && (
                  <button className="btn-primary" onClick={() => setModalOpen("asset")}>
                    <Plus size={16} />
                    <span>Registrar Activo</span>
                  </button>
                )}
              </div>

              <div className="table-responsive">
                {filteredAssets.length === 0 ? (
                  <p style={{ color: "hsl(var(--text-muted))", textAlign: "center", padding: "20px" }}>
                    No se encontraron activos para el filtro o búsqueda actual.
                  </p>
                ) : (
                  <table className="premium-table">
                    <thead>
                      <tr>
                        <th>Modelo / SKU</th>
                        <th>N° Serie</th>
                        <th>Código QR (Impresión)</th>
                        <th>Ubicación Exacta</th>
                        <th>Responsable / Área</th>
                        <th>Estado Físico</th>
                        {!isClient && <th>Acciones</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAssets.map((asset) => {
                        const prod = asset.producto || products.find(p => p.producto_id === asset.producto_id);
                        const loc = asset.ubicacion_actual || locations.find(l => l.ubicacion_id === asset.ubicacion_actual_id);
                        return (
                          <tr key={asset.activo_id}>
                            <td>
                              <div style={{ fontWeight: 700 }}>{prod?.nombre || "Monitor Profesional"} ({prod?.marca || "MARCOM"})</div>
                              <div style={{ fontSize: "0.76rem", color: "hsl(var(--text-muted))" }}>
                                SKU: <code style={{ fontWeight: 700 }}>{prod?.sku || "S/N"}</code>
                              </div>
                            </td>
                            <td style={{ fontFamily: "monospace", fontWeight: 700 }}>{asset.numero_serie}</td>
                            <td>
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{
                                  padding: "6px 10px",
                                  fontSize: "0.78rem",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  background: "#0284c7",
                                  color: "#ffffff",
                                  border: "1px solid #0369a1",
                                  fontWeight: 700
                                }}
                                title="Generar e imprimir etiqueta QR para pegar en el televisor"
                                onClick={() => setQrPreviewAsset(asset)}
                              >
                                <QrCode size={14} />
                                <span>{asset.codigo_qr || `QR-MC-${asset.numero_serie}`}</span>
                              </button>
                            </td>
                            <td>
                              <div style={{ fontWeight: 600 }}>
                                {loc?.codigo_local ? `[${loc.codigo_local}] ` : ""}{loc?.nombre || "Por asignar"}
                              </div>
                              {loc?.direccion && (
                                <div style={{ fontSize: "0.75rem", color: "hsl(var(--text-muted))" }}>
                                  📍 {loc.direccion}{loc.comuna ? `, ${loc.comuna}` : ""}
                                </div>
                              )}
                            </td>
                            <td>
                              {loc?.nombre_encargado ? (
                                <div>
                                  <div style={{ fontWeight: 600 }}>{loc.nombre_encargado}</div>
                                  {loc.telefono_encargado && (
                                    <div style={{ fontSize: "0.75rem", color: "hsl(var(--text-muted))" }}>
                                      📞 {loc.telefono_encargado}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span style={{ fontSize: "0.78rem", color: "hsl(var(--text-muted))" }}>Operaciones MARCOM</span>
                              )}
                            </td>
                            <td>
                              <span className={`badge ${
                                asset.estado_actual === "NUEVO" ? "primary" : 
                                asset.estado_actual === "USADO_BUEN_ESTADO" ? "success" : 
                                asset.estado_actual === "DEFECTUOSO" ? "error" : "warning"
                              }`}>
                                {asset.estado_actual}
                              </span>
                            </td>
                            {!isClient && (
                              <td>
                                <div style={{ display: "flex", gap: "6px" }}>
                                  <button
                                    type="button"
                                    className="btn-secondary"
                                    style={{ padding: "6px 8px" }}
                                    title="Ver e Imprimir Código QR"
                                    onClick={() => setQrPreviewAsset(asset)}
                                  >
                                    <QrCode size={14} />
                                  </button>
                                  {(isAdminOrJefe || isTech) && (
                                    <button
                                      type="button"
                                      className="btn-secondary"
                                      style={{ padding: "6px 8px" }}
                                      title="Editar Activo"
                                      onClick={() => handleEditAsset(asset)}
                                    >
                                      <Edit2 size={14} />
                                    </button>
                                  )}
                                  {isAdminOrJefe && (
                                    <button
                                      type="button"
                                      className="btn-secondary"
                                      style={{ padding: "6px 8px", color: "#f87171" }}
                                      title="Eliminar Activo"
                                      onClick={() => setAssetToDelete(asset)}
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* TAB 2: LOCATIONS */}
          {activeTab === "locations" && (
            <>
              <div className="panel-title">
                <span>{isClient ? "Mis Locales y Pantallas Instaladas" : "Bodegas y Locales de Instalación (Convenios)"}</span>
                {isAdminOrJefe && (
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button className="btn-secondary" onClick={() => setModalOpen("bulk_locations")}>
                      <UploadCloud size={16} />
                      <span>Carga Masiva</span>
                    </button>
                    <button className="btn-primary" onClick={() => setModalOpen("location")}>
                      <Plus size={16} />
                      <span>Crear Local / Ubicación</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="table-responsive">
                {filteredLocations.length === 0 ? (
                  <p style={{ color: "hsl(var(--text-muted))", textAlign: "center", padding: "20px" }}>
                    No se encontraron ubicaciones o locales para el filtro o búsqueda actual.
                  </p>
                ) : (
                  <table className="premium-table">
                    <thead>
                      <tr>
                        <th>Código / EDS</th>
                        <th>Zona</th>
                        <th>Nombre / Local</th>
                        <th>Convenio Asociado</th>
                        <th>Provincia / Comuna</th>
                        <th>Región</th>
                        <th># Pantallas</th>
                        <th>Dirección</th>
                        <th>Encargado</th>
                        <th>Tipo</th>
                        {!isClient && <th>Acciones</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLocations.map((loc) => {
                        const agreement = agreements.find(a => a.convenio_id === loc.convenio_id);
                        return (
                          <tr key={loc.ubicacion_id}>
                            <td>
                              {loc.codigo_local ? (
                                <span className="badge secondary" style={{ fontWeight: 600 }}>{loc.codigo_local}</span>
                              ) : (
                                <span style={{ color: "hsl(var(--text-muted))", fontSize: "0.85rem" }}>S/C</span>
                              )}
                            </td>
                            <td>
                              {loc.zona ? (
                                <span className="badge warning" style={{ fontWeight: 600, fontSize: "0.75rem" }}>{loc.zona}</span>
                              ) : (
                                <span style={{ color: "hsl(var(--text-muted))" }}>-</span>
                              )}
                            </td>
                            <td style={{ fontWeight: 600 }}>{loc.nombre}</td>
                            <td>
                              {agreement ? (
                                <span style={{ color: "hsl(var(--accent-primary))", fontWeight: 500 }}>
                                  {agreement.nombre_empresa}
                                </span>
                              ) : (
                                <span style={{ color: "hsl(var(--text-muted))" }}>Sin convenio / Propio</span>
                              )}
                            </td>
                            <td>
                              <div>
                                {loc.comuna && <strong>{loc.comuna}</strong>}
                                {loc.provincia && (
                                  <div style={{ fontSize: "0.75rem", color: "hsl(var(--text-muted))" }}>
                                    {loc.provincia}
                                  </div>
                                )}
                                <LocationWeatherBadge
                                  comuna={loc.comuna}
                                  region={loc.region}
                                  ubicacionId={loc.ubicacion_id}
                                />
                              </div>
                            </td>
                            <td style={{ fontSize: "0.85rem" }}>{loc.region}</td>
                            <td style={{ textAlign: "center" }}>
                              {loc.cantidad_pantallas !== undefined && loc.cantidad_pantallas > 0 ? (
                                <span className="badge info" style={{ fontWeight: 600 }}>{loc.cantidad_pantallas}</span>
                              ) : (
                                <span style={{ color: "hsl(var(--text-muted))" }}>-</span>
                              )}
                            </td>
                            <td>{loc.direccion}</td>
                            <td>
                              {loc.nombre_encargado ? (
                                <div>
                                  <div>{loc.nombre_encargado}</div>
                                  {loc.telefono_encargado && (
                                    <small style={{ color: "hsl(var(--text-muted))" }}>{loc.telefono_encargado}</small>
                                  )}
                                </div>
                              ) : (
                                <span style={{ color: "hsl(var(--text-muted))" }}>-</span>
                              )}
                            </td>
                            <td>
                              <span className={`badge ${loc.es_bodega ? "success" : "primary"}`}>
                                {loc.es_bodega ? "Bodega" : "Punto de Venta / Local"}
                              </span>
                            </td>
                            {!isClient && (
                              <td>
                                <div style={{ display: "flex", gap: "6px" }}>
                                  {isAdminOrJefe && (
                                    <>
                                      <button
                                        type="button"
                                        className="btn-secondary"
                                        style={{ padding: "6px 8px" }}
                                        title="Editar Ubicación"
                                        onClick={() => handleEditLocation(loc)}
                                      >
                                        <Edit2 size={14} />
                                      </button>
                                      <button
                                        type="button"
                                        className="btn-secondary"
                                        style={{ padding: "6px 8px", color: "#f87171" }}
                                        title="Eliminar Ubicación"
                                        onClick={() => setLocationToDelete(loc)}
                                      >
                                        <Trash2 size={14} />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* TAB 3: PRODUCTS CATALOG */}
          {activeTab === "products" && (
            <>
              <div className="panel-title">
                <span>Catálogo de Equipamiento</span>
                <button className="btn-primary" onClick={() => setModalOpen("product")}>
                  <Plus size={16} />
                  <span>Nuevo Producto</span>
                </button>
              </div>

              <div className="table-responsive">
                {products.length === 0 ? (
                  <p style={{ color: "hsl(var(--text-muted))", textAlign: "center", padding: "20px" }}>
                    El catálogo está vacío.
                  </p>
                ) : (
                  <table className="premium-table">
                    <thead>
                      <tr>
                        <th>SKU</th>
                        <th>Nombre</th>
                        <th>Marca</th>
                        <th>Categoría</th>
                        <th>Tamaño (pulgadas)</th>
                        {!isClient && <th>Acciones</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((prod) => (
                        <tr key={prod.producto_id}>
                          <td><code>{prod.sku}</code></td>
                          <td style={{ fontWeight: 600 }}>{prod.nombre}</td>
                          <td>{prod.marca}</td>
                          <td>{prod.categoria}</td>
                          <td>{prod.pulgadas ? `${prod.pulgadas}"` : "N/A"}</td>
                          {!isClient && (
                            <td>
                              <div style={{ display: "flex", gap: "6px" }}>
                                {isAdminOrJefe && (
                                  <>
                                    <button
                                      type="button"
                                      className="btn-secondary"
                                      style={{ padding: "6px 8px" }}
                                      title="Editar Producto"
                                      onClick={() => handleEditProduct(prod)}
                                    >
                                      <Edit2 size={14} />
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-secondary"
                                      style={{ padding: "6px 8px", color: "#f87171" }}
                                      title="Eliminar Producto"
                                      onClick={() => setProductToDelete(prod)}
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* TAB 4: MOVEMENTS */}
          {activeTab === "movements" && (
            <>
              <div className="panel-title">
                <span>Bitácora de Movimientos de Stock</span>
                <button className="btn-primary" onClick={() => setModalOpen("movement")}>
                  <Shuffle size={16} />
                  <span>Trasladar Activo</span>
                </button>
              </div>

              <div className="table-responsive">
                {movements.length === 0 ? (
                  <p style={{ color: "hsl(var(--text-muted))", textAlign: "center", padding: "20px" }}>
                    No hay traslados de activos registrados.
                  </p>
                ) : (
                  <table className="premium-table">
                    <thead>
                      <tr>
                        <th>Activo (Modelo/Serie)</th>
                        <th>Ubicación Origen</th>
                        <th>Ubicación Destino</th>
                        <th>Motivo del Traslado</th>
                        <th>Fecha y Hora</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movements.map((move) => {
                        const originLoc = locations.find(l => l.ubicacion_id === move.ubicacion_origen_id);
                        const destLoc = locations.find(l => l.ubicacion_id === move.ubicacion_destino_id);
                        return (
                          <tr key={move.movimiento_id}>
                            <td style={{ fontWeight: 600 }}>
                              {move.activo?.producto?.nombre} ({move.activo?.numero_serie})
                            </td>
                            <td>{originLoc ? originLoc.nombre : "Inicial / Carga"}</td>
                            <td>{destLoc ? destLoc.nombre : "N/A"}</td>
                            <td>{move.motivo}</td>
                            <td>{new Date(move.creado_en).toLocaleString()}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

        </div>
      )}

      {/* --- FORM MODALS CON CREATEPORTAL DIRECTO AL BODY --- */}

      {/* Create Location Modal */}
      {modalOpen === "location" && createPortal(
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ 
            maxWidth: "1050px", 
            width: "92vw", 
            height: "88vh",
            minHeight: "640px",
            maxHeight: "92vh", 
            padding: 0, 
            display: "flex", 
            flexDirection: "column", 
            borderRadius: "16px", 
            overflow: "hidden" 
          }}>
            {/* Header Fijo */}
            <div style={{ 
              padding: "16px 28px", 
              borderBottom: "1px solid var(--glass-border)", 
              display: "flex", 
              alignItems: "center", 
              justifyContent: "space-between", 
              background: "rgba(56, 189, 248, 0.03)",
              flexShrink: 0 
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "10px",
                  background: "linear-gradient(135deg, hsla(var(--primary), 0.3) 0%, hsla(var(--secondary), 0.15) 100%)",
                  border: "1px solid hsla(var(--primary), 0.35)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "hsl(var(--primary))",
                  boxShadow: "0 0 15px hsla(var(--primary), 0.2)"
                }}>
                  {locIsWarehouse ? <Warehouse size={22} /> : <Store size={22} />}
                </div>
                <div>
                  <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0 }} className="accent-text-gradient">
                    {editingLocation
                      ? (locIsWarehouse ? "Editar Bodega Central" : "Editar Local / Punto de Venta")
                      : (locIsWarehouse ? "Registrar Nueva Bodega Central" : "Registrar Local / Punto de Venta")}
                  </h3>
                  <p style={{ fontSize: "0.8rem", color: "hsl(var(--text-muted))", margin: "2px 0 0 0" }}>
                    {locIsWarehouse 
                      ? "Centro de acopio, distribución y almacenamiento general de activos." 
                      : "Puntos de venta, tiendas y estaciones de servicio de convenio."}
                  </p>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                {/* Selector de Tipo Segmentado */}
                <div style={{ 
                  display: "flex", 
                  gap: "6px", 
                  background: "rgba(56, 189, 248, 0.06)",
                  padding: "3px",
                  borderRadius: "8px",
                  border: "1px solid var(--glass-border)"
                }}>
                  <button
                    type="button"
                    onClick={() => setLocIsWarehouse(false)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "6px 14px",
                      borderRadius: "6px",
                      border: !locIsWarehouse ? "1px solid hsl(var(--primary))" : "1px solid transparent",
                      background: !locIsWarehouse ? "hsl(var(--primary))" : "transparent",
                      color: !locIsWarehouse ? "#fff" : "hsl(var(--text-muted))",
                      cursor: "pointer",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      transition: "all 0.2s ease"
                    }}
                  >
                    <Store size={15} />
                    <span>Punto de Venta</span>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setLocIsWarehouse(true)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "6px 14px",
                      borderRadius: "6px",
                      border: locIsWarehouse ? "1px solid hsl(var(--primary))" : "1px solid transparent",
                      background: locIsWarehouse ? "hsl(var(--primary))" : "transparent",
                      color: locIsWarehouse ? "#fff" : "hsl(var(--text-muted))",
                      cursor: "pointer",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      transition: "all 0.2s ease"
                    }}
                  >
                    <Warehouse size={15} />
                    <span>Bodega Central</span>
                  </button>
                </div>

                <button 
                  className="modal-close" 
                  onClick={closeModals}
                  style={{ position: "static", padding: "6px", borderRadius: "6px" }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Formulario con Scroll Interno Suave si es necesario */}
            <form onSubmit={handleSaveLocation} style={{ display: "flex", flexDirection: "column", flexGrow: 1, overflow: "hidden" }}>
              <div style={{ padding: "20px 28px", overflowY: "auto", flexGrow: 1, display: "flex", flexDirection: "column", gap: "16px" }}>
                
                {modalError && (
                  <div className="badge error" style={{ width: "100%", padding: "10px 14px", borderRadius: "6px", fontSize: "0.85rem" }}>
                    {modalError}
                  </div>
                )}

                {/* Grid Principal Extendido */}
                <div style={{ display: "grid", gridTemplateColumns: "1.15fr 0.85fr", gap: "18px", flexGrow: 1 }}>
                  
                  {/* COLUMNA IZQUIERDA: Identificación y Ubicación */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    
                    {/* Tarjeta Identificación */}
                    <div style={{ background: "rgba(56, 189, 248, 0.03)", border: "1px solid var(--glass-border)", padding: "16px 20px", borderRadius: "10px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "12px", color: "hsl(var(--primary))", fontSize: "0.8rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                        <Briefcase size={15} />
                        <span>Identificación y Empresa</span>
                      </div>

                      <div className="form-row" style={{ marginBottom: "10px" }}>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label style={{ fontSize: "0.78rem", fontWeight: 500 }}>Código del Local (Opcional)</label>
                          <input 
                            type="text" 
                            className="glass-input" 
                            placeholder="ej: COP-042" 
                            value={locCode} 
                            onChange={e=>setLocCode(e.target.value)} 
                            style={{ padding: "8px 12px", fontSize: "0.85rem" }}
                          />
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label style={{ fontSize: "0.78rem", fontWeight: 500 }}>Convenio Cliente</label>
                          <select 
                            className="glass-input" 
                            style={{ padding: "8px 12px", fontSize: "0.85rem" }} 
                            value={locAgreementId} 
                            onChange={e=>setLocAgreementId(e.target.value)}
                          >
                            <option value="">Ninguno / Propio</option>
                            {agreements.map(a=><option key={a.convenio_id} value={a.convenio_id}>{a.nombre_empresa} ({a.rut})</option>)}
                          </select>
                        </div>
                      </div>

                      <div className="form-group" style={{ margin: 0 }}>
                        <label style={{ fontSize: "0.78rem", fontWeight: 500 }}>Nombre del Local o Bodega *</label>
                        <input 
                          type="text" 
                          className="glass-input" 
                          placeholder="ej: Tienda Pronto Copec Las Condes" 
                          value={locName} 
                          onChange={e=>setLocName(e.target.value)} 
                          required 
                          style={{ padding: "8px 12px", fontSize: "0.85rem" }}
                        />
                      </div>
                    </div>

                    {/* Tarjeta Ubicación Geográfica */}
                    <div style={{ background: "rgba(56, 189, 248, 0.03)", border: "1px solid var(--glass-border)", padding: "16px 20px", borderRadius: "10px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "12px", color: "hsl(var(--primary))", fontSize: "0.8rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                        <MapPin size={15} />
                        <span>Ubicación Geográfica</span>
                      </div>

                      <div className="form-group" style={{ marginBottom: "10px" }}>
                        <label style={{ fontSize: "0.78rem", fontWeight: 500 }}>Dirección Física Completa *</label>
                        <input 
                          type="text" 
                          className="glass-input" 
                          placeholder="ej: Av. Presidente Kennedy 5000" 
                          value={locAddress} 
                          onChange={e=>setLocAddress(e.target.value)} 
                          required 
                          style={{ padding: "8px 12px", fontSize: "0.85rem" }}
                        />
                      </div>

                      <div className="form-row" style={{ margin: 0, marginBottom: "10px" }}>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label style={{ fontSize: "0.78rem", fontWeight: 500 }}>Zona Operativa</label>
                          <input 
                            type="text" 
                            className="glass-input" 
                            placeholder="ej: OZN, OZC, OS, OZS" 
                            value={locZona} 
                            onChange={e=>setLocZona(e.target.value)} 
                            style={{ padding: "8px 12px", fontSize: "0.85rem" }}
                          />
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label style={{ fontSize: "0.78rem", fontWeight: 500 }}># Pantallas</label>
                          <input 
                            type="number" 
                            className="glass-input" 
                            placeholder="3" 
                            value={locPantallas} 
                            onChange={e=>setLocPantallas(Number(e.target.value))} 
                            style={{ padding: "8px 12px", fontSize: "0.85rem" }}
                          />
                        </div>
                      </div>

                      <div className="form-row" style={{ margin: 0 }}>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label style={{ fontSize: "0.78rem", fontWeight: 500 }}>Provincia</label>
                          <input 
                            type="text" 
                            className="glass-input" 
                            placeholder="ej: Santiago, Elqui" 
                            value={locProvincia} 
                            onChange={e=>setLocProvincia(e.target.value)} 
                            style={{ padding: "8px 12px", fontSize: "0.85rem" }}
                          />
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label style={{ fontSize: "0.78rem", fontWeight: 500 }}>Comuna</label>
                          <input 
                            type="text" 
                            className="glass-input" 
                            placeholder="ej: Las Condes" 
                            value={locComuna} 
                            onChange={e=>setLocComuna(e.target.value)} 
                            style={{ padding: "8px 12px", fontSize: "0.85rem" }}
                          />
                        </div>
                      </div>

                      <div className="form-group" style={{ marginTop: "10px", marginBottom: 0 }}>
                        <label style={{ fontSize: "0.78rem", fontWeight: 500 }}>Región *</label>
                        <input 
                          type="text" 
                          className="glass-input" 
                          placeholder="ej: Región Metropolitana" 
                          value={locRegion} 
                          onChange={e=>setLocRegion(e.target.value)} 
                          required 
                          style={{ padding: "8px 12px", fontSize: "0.85rem" }}
                        />
                      </div>
                    </div>

                  </div>

                  {/* COLUMNA DERECHA: Contacto y Tarjeta de Resumen */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    
                    {/* Tarjeta Contacto */}
                    <div style={{ background: "rgba(56, 189, 248, 0.03)", border: "1px solid var(--glass-border)", padding: "16px 20px", borderRadius: "10px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "12px", color: "hsl(var(--primary))", fontSize: "0.8rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                        <User size={15} />
                        <span>Contacto del Encargado en Terreno</span>
                      </div>

                      <div className="form-group" style={{ marginBottom: "10px" }}>
                        <label style={{ fontSize: "0.78rem", fontWeight: 500 }}>Nombre del Encargado</label>
                        <input 
                          type="text" 
                          className="glass-input" 
                          placeholder="ej: Carlos Soto" 
                          value={locManagerName} 
                          onChange={e=>setLocManagerName(e.target.value)} 
                          style={{ padding: "8px 12px", fontSize: "0.85rem" }}
                        />
                      </div>

                      <div className="form-row" style={{ margin: 0 }}>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label style={{ fontSize: "0.78rem", fontWeight: 500 }}>Teléfono</label>
                          <input 
                            type="text" 
                            className="glass-input" 
                            placeholder="ej: +56 9 8765 4321" 
                            value={locManagerPhone} 
                            onChange={e=>setLocManagerPhone(e.target.value)} 
                            style={{ padding: "8px 12px", fontSize: "0.85rem" }}
                          />
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label style={{ fontSize: "0.78rem", fontWeight: 500 }}>Correo Electrónico</label>
                          <input 
                            type="email" 
                            className="glass-input" 
                            placeholder="ej: csoto@copec.cl" 
                            value={locManagerEmail} 
                            onChange={e=>setLocManagerEmail(e.target.value)} 
                            style={{ padding: "8px 12px", fontSize: "0.85rem" }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Tarjeta de Resumen en Vivo */}
                    <div style={{ 
                      background: "linear-gradient(135deg, rgba(56, 189, 248, 0.06) 0%, rgba(37, 99, 235, 0.02) 100%)", 
                      border: "1px dashed var(--glass-border)", 
                      padding: "16px 18px", 
                      borderRadius: "10px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      flexGrow: 1
                    }}>
                      <div>
                        <div style={{ fontSize: "0.74rem", color: "hsl(var(--text-muted))", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span>Ficha de Vista Previa</span>
                          <span className={`badge ${locIsWarehouse ? "success" : "primary"}`} style={{ fontSize: "0.7rem", padding: "2px 7px" }}>
                            {locIsWarehouse ? "BODEGA CENTRAL" : "PUNTO DE VENTA"}
                          </span>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                          {locCode ? (
                            <span className="badge secondary" style={{ fontSize: "0.74rem", padding: "2px 6px" }}>{locCode}</span>
                          ) : null}
                          <span style={{ fontWeight: 600, fontSize: "0.95rem", color: "hsl(var(--text-primary))" }}>
                            {locName || "Nombre del Local / Bodega"}
                          </span>
                        </div>

                        <div style={{ fontSize: "0.8rem", color: "hsl(var(--primary))", marginBottom: "6px" }}>
                          {locAgreementId 
                            ? agreements.find(a => a.convenio_id === locAgreementId)?.nombre_empresa 
                            : "Instalación Propia / Sin Convenio"}
                        </div>

                        <div style={{ fontSize: "0.78rem", color: "hsl(var(--text-muted))", lineHeight: "1.4" }}>
                          📍 {locAddress || "Dirección no especificada"}{locComuna ? `, ${locComuna}` : ""}{locRegion ? ` (${locRegion})` : ""}
                        </div>

                        {locManagerName ? (
                          <div style={{ fontSize: "0.76rem", color: "hsl(var(--text-muted))", marginTop: "4px" }}>
                            👤 Encargado: <strong style={{ color: "hsl(var(--text-primary))" }}>{locManagerName}</strong> {locManagerPhone ? `(${locManagerPhone})` : ""}
                          </div>
                        ) : null}
                      </div>

                      <div style={{ fontSize: "0.72rem", color: "hsl(var(--text-muted))", marginTop: "8px", opacity: 0.7, textAlign: "right" }}>
                        ✔ Sincronización automática
                      </div>
                    </div>

                  </div>

                </div>

              </div>

              {/* Footer Fijo */}
              <div style={{ 
                padding: "14px 28px", 
                borderTop: "1px solid var(--glass-border)", 
                background: "rgba(56, 189, 248, 0.03)", 
                display: "flex", 
                justifyContent: "flex-end", 
                gap: "12px", 
                flexShrink: 0 
              }}>
                <button 
                  type="button" 
                  className="btn-secondary" 
                  onClick={closeModals}
                  style={{ padding: "8px 18px", fontSize: "0.85rem", fontWeight: 500 }}
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="btn-primary" 
                  disabled={modalLoading}
                  style={{ padding: "8px 22px", fontSize: "0.85rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "6px" }}
                >
                  {modalLoading ? (
                    <>
                      <Loader2 size={16} className="spin" style={{ animation: "spin 1s linear infinite" }} />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      <span>{editingLocation ? "Guardar Cambios" : (locIsWarehouse ? "Registrar Bodega" : "Registrar Local")}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Bulk Locations Modal */}
      {modalOpen === "bulk_locations" && createPortal(
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: "750px", width: "95vw", maxHeight: "90vh", display: "flex", flexDirection: "column", padding: 0, overflow: "hidden" }}>
            
            {/* Header */}
            <div style={{ padding: "20px 28px", borderBottom: "1px solid var(--glass-border)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(56, 189, 248, 0.03)" }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 600, display: "flex", alignItems: "center", gap: "8px" }} className="accent-text-gradient">
                  <FileSpreadsheet size={22} />
                  <span>Importación Masiva de Locales e Instalaciones</span>
                </h3>
                <p style={{ margin: "4px 0 0 0", fontSize: "0.82rem", color: "hsl(var(--text-muted))" }}>
                  Carga directamente un archivo <strong>.CSV</strong> o pega los datos para registrar y actualizar locales EDS en la base de datos.
                </p>
              </div>
              <button className="modal-close" onClick={closeModals} style={{ position: "static", padding: "6px", borderRadius: "6px" }}>
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleBulkCreateLocations} style={{ display: "flex", flexDirection: "column", flexGrow: 1, overflow: "hidden" }}>
              <div style={{ padding: "22px 28px", overflowY: "auto", flexGrow: 1, display: "flex", flexDirection: "column", gap: "16px" }}>
                
                {modalError && (
                  <div className="badge error" style={{ width: "100%", padding: "10px 14px", borderRadius: "6px", fontSize: "0.85rem" }}>
                    {modalError}
                  </div>
                )}

                {/* Convenio Selector & Mode Selector */}
                <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "16px", alignItems: "center" }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: "0.78rem", fontWeight: 500 }}>Convenio a Asociar (Opcional)</label>
                    <select 
                      className="glass-input" 
                      style={{ padding: "8px 12px", fontSize: "0.85rem" }}
                      value={bulkAgreementId}
                      onChange={e => setBulkAgreementId(e.target.value)}
                    >
                      <option value="">Seleccionar Convenio (ej: Copec S.A.)...</option>
                      {agreements.map(a => (
                        <option key={a.convenio_id} value={a.convenio_id}>
                          {a.nombre_empresa} ({a.rut})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "18px" }}>
                    <button 
                      type="button" 
                      className={bulkMode === "file" ? "btn-primary" : "btn-secondary"}
                      onClick={() => setBulkMode("file")}
                      style={{ fontSize: "0.8rem", padding: "6px 12px" }}
                    >
                      <UploadCloud size={14} style={{ marginRight: "4px" }} />
                      Subir Archivo CSV
                    </button>
                    <button 
                      type="button" 
                      className={bulkMode === "text" ? "btn-primary" : "btn-secondary"}
                      onClick={() => setBulkMode("text")}
                      style={{ fontSize: "0.8rem", padding: "6px 12px" }}
                    >
                      <FileText size={14} style={{ marginRight: "4px" }} />
                      Editor Texto / JSON
                    </button>
                  </div>
                </div>

                {/* MODE 1: DIRECT CSV FILE UPLOAD */}
                {bulkMode === "file" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                    
                    {/* Drag & Drop Zone */}
                    <div 
                      style={{ 
                        border: "2px dashed var(--glass-border)", 
                        borderRadius: "12px", 
                        padding: "30px 20px", 
                        textAlign: "center",
                        background: bulkFileName ? "rgba(46, 213, 115, 0.04)" : "rgba(56, 189, 248, 0.03)",
                        transition: "all 0.2s ease",
                        position: "relative",
                        cursor: "pointer"
                      }}
                      onClick={() => document.getElementById("csv-file-input")?.click()}
                    >
                      <input 
                        id="csv-file-input"
                        type="file" 
                        accept=".csv, text/csv, .txt" 
                        style={{ display: "none" }}
                        onChange={handleCsvFileChange}
                      />
                      
                      {bulkFileName ? (
                        <div>
                          <CheckCircle2 size={40} style={{ color: "#2ed573", margin: "0 auto 10px auto" }} />
                          <h4 style={{ margin: "0 0 6px 0", fontSize: "1rem", color: "hsl(var(--text-primary))" }}>
                            {bulkFileName}
                          </h4>
                          <span className="badge success" style={{ fontSize: "0.8rem", padding: "4px 10px" }}>
                            {bulkRowCount !== null ? `${bulkRowCount} locales detectados para importar` : "Archivo CSV cargado"}
                          </span>
                          <p style={{ margin: "10px 0 0 0", fontSize: "0.78rem", color: "hsl(var(--text-muted))" }}>
                            Haz clic para seleccionar otro archivo
                          </p>
                        </div>
                      ) : (
                        <div>
                          <UploadCloud size={40} style={{ color: "hsl(var(--accent-primary))", margin: "0 auto 10px auto" }} />
                          <h4 style={{ margin: "0 0 6px 0", fontSize: "0.95rem", color: "hsl(var(--text-primary))" }}>
                            Selecciona o arrastra tu archivo CSV aquí
                          </h4>
                          <p style={{ margin: 0, fontSize: "0.8rem", color: "hsl(var(--text-muted))" }}>
                            Formatos compatibles: .csv (separado por coma o punto y coma)
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Action Bar (Download Template & Reset) */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <button 
                        type="button" 
                        className="btn-secondary"
                        onClick={handleDownloadTemplate}
                        style={{ fontSize: "0.8rem", padding: "6px 14px", display: "flex", alignItems: "center", gap: "6px" }}
                      >
                        <Download size={14} />
                        <span>Descargar Plantilla CSV</span>
                      </button>

                      {bulkFileName && (
                        <button 
                          type="button" 
                          className="btn-secondary"
                          onClick={() => {
                            setBulkFileName("");
                            setBulkLocJson("");
                            setBulkRowCount(null);
                          }}
                          style={{ fontSize: "0.8rem", padding: "6px 12px", color: "#ff4757" }}
                        >
                          <Trash2 size={13} style={{ marginRight: "4px" }} />
                          Limpiar archivo
                        </button>
                      )}
                    </div>

                  </div>
                )}

                {/* MODE 2: TEXTAREA / JSON */}
                {bulkMode === "text" && (
                  <div className="form-group" style={{ margin: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <label style={{ fontSize: "0.78rem", fontWeight: 500 }}>Contenido CSV o JSON</label>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button 
                          type="button" 
                          className="btn-secondary"
                          style={{ fontSize: "0.75rem", padding: "3px 8px" }}
                          onClick={() => {
                            const sampleCsv = `codigo_local,nombre,direccion,zona,region,provincia,comuna,cantidad_pantallas\nEDS-10097,EDS 10097 - Alto Hospicio,AV. TENIENTE ARTURO MERINO CORREA N° 3945,OZN,Región de Tarapacá,Iquique,Alto Hospicio,3\nEDS-10004,EDS 10004 - Antofagasta,AV. ANTONIO RENDIC N° 3855,OZN,Región de Antofagasta,Antofagasta,Antofagasta,3\nEDS-60321,EDS 60321 - Doñihue,AV. CACHAPOAL N° 2,OS,Región del Libertador General Bernardo O'Higgins,Cachapoal,Doñihue,3`;
                            setBulkLocJson(sampleCsv);
                          }}
                        >
                          Ejemplo CSV
                        </button>
                        <button 
                          type="button" 
                          className="btn-secondary"
                          style={{ fontSize: "0.75rem", padding: "3px 8px" }}
                          onClick={() => {
                            const sampleJson = [
                              {
                                codigo_local: "EDS-10097",
                                nombre: "EDS 10097 - Alto Hospicio",
                                direccion: "AV. TENIENTE ARTURO MERINO CORREA N° 3945",
                                zona: "OZN",
                                region: "Región de Tarapacá",
                                provincia: "Iquique",
                                comuna: "Alto Hospicio",
                                cantidad_pantallas: 3,
                                es_bodega: false
                              }
                            ];
                            setBulkLocJson(JSON.stringify(sampleJson, null, 2));
                          }}
                        >
                          Ejemplo JSON
                        </button>
                      </div>
                    </div>
                    <textarea 
                      className="glass-input" 
                      style={{ minHeight: "180px", fontFamily: "monospace", fontSize: "0.82rem", lineHeight: "1.4" }}
                      placeholder={`codigo_local,nombre,direccion,zona,region,provincia,comuna,cantidad_pantallas\nEDS-10097,EDS 10097 - Alto Hospicio,AV. TENIENTE ARTURO MERINO CORREA N° 3945,OZN,Región de Tarapacá,Iquique,Alto Hospicio,3`}
                      value={bulkLocJson}
                      onChange={e => setBulkLocJson(e.target.value)}
                    />
                  </div>
                )}

              </div>

              {/* Footer Fijo */}
              <div style={{ 
                padding: "16px 28px", 
                borderTop: "1px solid var(--glass-border)", 
                background: "rgba(56, 189, 248, 0.03)", 
                display: "flex", 
                justifyContent: "flex-end", 
                gap: "12px",
                flexShrink: 0
              }}>
                <button type="button" className="btn-secondary" onClick={closeModals} style={{ padding: "8px 18px", fontSize: "0.85rem" }}>
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="btn-primary" 
                  disabled={modalLoading || !bulkLocJson.trim()}
                  style={{ padding: "8px 24px", fontSize: "0.85rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "6px" }}
                >
                  {modalLoading ? (
                    <>
                      <Loader2 size={16} className="spin" style={{ animation: "spin 1s linear infinite" }} />
                      <span>Importando locales...</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud size={16} />
                      <span>
                        {bulkRowCount !== null && bulkRowCount > 0
                          ? `Importar ${bulkRowCount} Locales`
                          : "Importar Locales a Base de Datos"}
                      </span>
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Create Product Modal */}
      {modalOpen === "product" && createPortal(
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ padding: "30px" }}>
            <button className="modal-close" onClick={closeModals}><X size={20} /></button>
            <h3 style={{ marginBottom: "25px", fontWeight: 600 }} className="accent-text-gradient">
              {editingProduct ? "Editar Producto del Catálogo" : "Registrar Producto en Catálogo"}
            </h3>
            {modalError && <p className="badge error" style={{ width: "100%", padding: "10px", marginBottom: "15px" }}>{modalError}</p>}
            <form onSubmit={handleSaveProduct}>
              <div className="form-row">
                <div className="form-group">
                  <label>Código SKU</label>
                  <input type="text" className="glass-input" placeholder="MON-SAM-65" value={prodSku} onChange={e=>setProdSku(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Marca</label>
                  <input type="text" className="glass-input" placeholder="Samsung" value={prodBrand} onChange={e=>setProdBrand(e.target.value)} required />
                </div>
              </div>
              <div className="form-group">
                <label>Nombre Comercial</label>
                <input type="text" className="glass-input" placeholder="Monitor Profesional 65 pulgadas" value={prodName} onChange={e=>setProdName(e.target.value)} required />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Categoría</label>
                  <input type="text" className="glass-input" placeholder="Monitores" value={prodCategory} onChange={e=>setProdCategory(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Tamaño (pulgadas)</label>
                  <input type="number" className="glass-input" placeholder="65" value={prodSize || ""} onChange={e=>setProdSize(Number(e.target.value))} />
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: "25px" }}>
                <label>Descripción del Equipo</label>
                <textarea className="glass-input" placeholder="Especificaciones adicionales..." value={prodDesc} onChange={e=>setProdDesc(e.target.value)} style={{ minHeight: "80px", resize: "none" }} />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button type="button" className="btn-secondary" onClick={closeModals}>Cancelar</button>
                <button type="submit" className="btn-primary" disabled={modalLoading}>
                  {modalLoading ? (
                    <>
                      <Loader2 size={16} className="spin" style={{ animation: "spin 1s linear infinite" }} />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <span>{editingProduct ? "Guardar Cambios" : "Registrar"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Create Asset Modal */}
      {modalOpen === "asset" && createPortal(
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ padding: "30px" }}>
            <button className="modal-close" onClick={closeModals}><X size={20} /></button>
            <h3 style={{ marginBottom: "25px", fontWeight: 600 }} className="accent-text-gradient">
              {editingAsset ? "Editar Activo Físico (Serie)" : "Registrar Activo Físico (Serie)"}
            </h3>
            {modalError && <p className="badge error" style={{ width: "100%", padding: "10px", marginBottom: "15px" }}>{modalError}</p>}
            <form onSubmit={handleSaveAsset}>
              <div className="form-group">
                <label>Producto en Catálogo</label>
                <select className="glass-input" value={assetProductId} onChange={e=>setAssetProductId(e.target.value)} required>
                  <option value="">Selecciona un modelo...</option>
                  {products.map(p=><option key={p.producto_id} value={p.producto_id}>{p.nombre} ({p.marca})</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Número de Serie</label>
                  <input type="text" className="glass-input" placeholder="SN-888999" value={assetSerial} onChange={e=>setAssetSerial(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Código QR / Etiqueta (Se autogenera si queda vacío)</label>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <input
                      type="text"
                      className="glass-input"
                      placeholder={assetSerial ? `QR-MC-${assetSerial.toUpperCase()}` : "QR-MC-SN888999"}
                      value={assetQrCode}
                      onChange={e => setAssetQrCode(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: "0 12px", fontSize: "0.78rem", whiteSpace: "nowrap" }}
                      onClick={() => setAssetQrCode(`QR-MC-${(assetSerial || Math.floor(100000 + Math.random() * 900000)).toString().trim().toUpperCase()}`)}
                    >
                      <QrCode size={14} />
                      <span>Generar</span>
                    </button>
                  </div>
                </div>
              </div>
              <div className="form-group">
                <label>{editingAsset ? "Ubicación Actual" : "Ubicación Inicial"}</label>
                <select className="glass-input" value={assetLocationId} onChange={e=>setAssetLocationId(e.target.value)} required>
                  <option value="">Selecciona ubicación...</option>
                  {locations.map(l=><option key={l.ubicacion_id} value={l.ubicacion_id}>{l.nombre}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: "25px" }}>
                <label>Estado del Activo</label>
                <select className="glass-input" value={assetStatus} onChange={e=>setAssetStatus(e.target.value)}>
                  <option value="NUEVO">NUEVO</option>
                  <option value="USADO_BUEN_ESTADO">USADO EN BUEN ESTADO</option>
                  <option value="DEFECTUOSO">DEFECTUOSO</option>
                  <option value="EN_TRANSITO">EN TRÁNSITO</option>
                  <option value="DADO_DE_BAJA">DADO DE BAJA</option>
                </select>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button type="button" className="btn-secondary" onClick={closeModals}>Cancelar</button>
                <button type="submit" className="btn-primary" disabled={modalLoading}>
                  {modalLoading ? (
                    <>
                      <Loader2 size={16} className="spin" style={{ animation: "spin 1s linear infinite" }} />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <span>{editingAsset ? "Guardar Cambios" : "Registrar"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Register Movement Modal */}
      {modalOpen === "movement" && createPortal(
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ padding: "30px" }}>
            <button className="modal-close" onClick={closeModals}><X size={20} /></button>
            <h3 style={{ marginBottom: "25px", fontWeight: 600 }} className="accent-text-gradient">Registrar Traslado de Stock</h3>
            {modalError && <p className="badge error" style={{ width: "100%", padding: "10px", marginBottom: "15px" }}>{modalError}</p>}
            <form onSubmit={handleCreateMovement}>
              <div className="form-group">
                <label>Activo a Trasladar</label>
                <select className="glass-input" value={moveAssetId} onChange={e=>setMoveAssetId(e.target.value)} required>
                  <option value="">Selecciona el activo (N° Serie)...</option>
                  {assets.map(a=><option key={a.activo_id} value={a.activo_id}>{a.producto?.nombre} - SN: {a.numero_serie} (en {a.ubicacion_actual?.nombre})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Bodega / Ubicación Destino</label>
                <select className="glass-input" value={moveDestId} onChange={e=>setMoveDestId(e.target.value)} required>
                  <option value="">Selecciona destino...</option>
                  {locations.map(l=><option key={l.ubicacion_id} value={l.ubicacion_id}>{l.nombre}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: "25px" }}>
                <label>Motivo del Traslado</label>
                <input type="text" className="glass-input" placeholder="Instalación local nuevo / Traslado por falla" value={moveReason} onChange={e=>setMoveReason(e.target.value)} required />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button type="button" className="btn-secondary" onClick={closeModals}>Cancelar</button>
                <button type="submit" className="btn-primary" disabled={modalLoading}>Registrar Movimiento</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Modal de Confirmación de Seguridad para Eliminar Activo */}
      {assetToDelete && createPortal(
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: "480px" }}>
            <button className="modal-close" onClick={() => setAssetToDelete(null)}>
              <X size={20} />
            </button>
            <div style={{ textAlign: "center", padding: "10px 0 20px" }}>
              <div style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "rgba(239, 68, 68, 0.15)",
                color: "#ef4444",
                marginBottom: "16px"
              }}>
                <AlertTriangle size={32} />
              </div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 700, color: "hsl(var(--text-primary))", marginBottom: "8px" }}>
                Confirmación de Seguridad
              </h3>
              <p style={{
                fontSize: "1.05rem",
                fontWeight: 600,
                color: "#f87171",
                marginBottom: "12px",
                lineHeight: 1.4
              }}>
                ¿Estás seguro que deseas eliminar este activo?
              </p>
              <div style={{
                background: "rgba(56, 189, 248, 0.04)",
                border: "1px solid var(--glass-border)",
                borderRadius: "8px",
                padding: "12px 16px",
                marginBottom: "16px",
                textAlign: "left",
                fontSize: "0.9rem"
              }}>
                <div style={{ color: "hsl(var(--text-primary))", fontWeight: 600 }}>
                  {assetToDelete.producto?.nombre} ({assetToDelete.producto?.marca})
                </div>
                <div style={{ color: "hsl(var(--text-muted))", fontSize: "0.82rem", marginTop: "4px" }}>
                  N° Serie: <strong style={{ color: "hsl(var(--text-primary))" }}>{assetToDelete.numero_serie}</strong>
                </div>
                <div style={{ color: "hsl(var(--text-muted))", fontSize: "0.82rem" }}>
                  Ubicación: {assetToDelete.ubicacion_actual?.nombre || "No asignada"}
                </div>
              </div>
              <p style={{ fontSize: "0.82rem", color: "hsl(var(--text-muted))", margin: 0 }}>
                Esta acción removerá permanentemente el activo del inventario y sus movimientos históricos.
              </p>
            </div>

            {deleteAssetError && (
              <div className="badge error" style={{ width: "100%", padding: "10px", marginBottom: "20px", borderRadius: "6px", display: "flex", alignItems: "center", gap: "8px" }}>
                <AlertCircle size={16} />
                <span>{deleteAssetError}</span>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setAssetToDelete(null)}
                disabled={deleteAssetLoading}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{
                  background: "#dc2626",
                  borderColor: "#b91c1c",
                  color: "#fff"
                }}
                onClick={handleConfirmDeleteAsset}
                disabled={deleteAssetLoading}
              >
                {deleteAssetLoading ? (
                  <>
                    <Loader2 size={16} className="spin" style={{ animation: "spin 1s linear infinite" }} />
                    <span>Eliminando...</span>
                  </>
                ) : (
                  <span>Sí, Eliminar Activo</span>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal de Confirmación de Seguridad para Eliminar Ubicación */}
      {locationToDelete && createPortal(
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: "480px" }}>
            <button className="modal-close" onClick={() => setLocationToDelete(null)}>
              <X size={20} />
            </button>
            <div style={{ textAlign: "center", padding: "10px 0 20px" }}>
              <div style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "rgba(239, 68, 68, 0.15)",
                color: "#ef4444",
                marginBottom: "16px"
              }}>
                <AlertTriangle size={32} />
              </div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 700, color: "hsl(var(--text-primary))", marginBottom: "8px" }}>
                Confirmación de Seguridad
              </h3>
              <p style={{
                fontSize: "1.05rem",
                fontWeight: 600,
                color: "#f87171",
                marginBottom: "12px",
                lineHeight: 1.4
              }}>
                ¿Estás seguro que deseas eliminar esta ubicación?
              </p>
              <div style={{
                background: "rgba(56, 189, 248, 0.04)",
                border: "1px solid var(--glass-border)",
                borderRadius: "8px",
                padding: "12px 16px",
                marginBottom: "16px",
                textAlign: "left",
                fontSize: "0.9rem"
              }}>
                <div style={{ color: "hsl(var(--text-primary))", fontWeight: 600 }}>{locationToDelete.nombre}</div>
                {locationToDelete.codigo_local && (
                  <div style={{ color: "hsl(var(--text-muted))", fontSize: "0.82rem" }}>
                    Código: {locationToDelete.codigo_local}
                  </div>
                )}
                <div style={{ color: "hsl(var(--text-muted))", fontSize: "0.82rem", marginTop: "2px" }}>
                  📍 {locationToDelete.direccion}
                </div>
              </div>
              <p style={{ fontSize: "0.82rem", color: "hsl(var(--text-muted))", margin: 0 }}>
                Esta acción removerá esta ubicación de la plataforma y reasignará sus activos vinculados.
              </p>
            </div>

            {deleteLocationError && (
              <div className="badge error" style={{ width: "100%", padding: "10px", marginBottom: "20px", borderRadius: "6px", display: "flex", alignItems: "center", gap: "8px" }}>
                <AlertCircle size={16} />
                <span>{deleteLocationError}</span>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setLocationToDelete(null)}
                disabled={deleteLocationLoading}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{
                  background: "#dc2626",
                  borderColor: "#b91c1c",
                  color: "#fff"
                }}
                onClick={handleConfirmDeleteLocation}
                disabled={deleteLocationLoading}
              >
                {deleteLocationLoading ? (
                  <>
                    <Loader2 size={16} className="spin" style={{ animation: "spin 1s linear infinite" }} />
                    <span>Eliminando...</span>
                  </>
                ) : (
                  <span>Sí, Eliminar Ubicación</span>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal de Confirmación de Seguridad para Eliminar Producto */}
      {productToDelete && createPortal(
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: "480px" }}>
            <button className="modal-close" onClick={() => setProductToDelete(null)}>
              <X size={20} />
            </button>
            <div style={{ textAlign: "center", padding: "10px 0 20px" }}>
              <div style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "rgba(239, 68, 68, 0.15)",
                color: "#ef4444",
                marginBottom: "16px"
              }}>
                <AlertTriangle size={32} />
              </div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 700, color: "hsl(var(--text-primary))", marginBottom: "8px" }}>
                Confirmación de Seguridad
              </h3>
              <p style={{
                fontSize: "1.05rem",
                fontWeight: 600,
                color: "#f87171",
                marginBottom: "12px",
                lineHeight: 1.4
              }}>
                ¿Estás seguro que deseas eliminar este producto del catálogo?
              </p>
              <div style={{
                background: "rgba(56, 189, 248, 0.04)",
                border: "1px solid var(--glass-border)",
                borderRadius: "8px",
                padding: "12px 16px",
                marginBottom: "16px",
                textAlign: "left",
                fontSize: "0.9rem"
              }}>
                <div style={{ color: "hsl(var(--text-primary))", fontWeight: 600 }}>{productToDelete.nombre}</div>
                <div style={{ color: "hsl(var(--text-muted))", fontSize: "0.82rem", marginTop: "2px" }}>
                  SKU: <strong style={{ color: "hsl(var(--text-primary))" }}>{productToDelete.sku}</strong>
                </div>
                <div style={{ color: "hsl(var(--text-muted))", fontSize: "0.82rem" }}>
                  {productToDelete.marca} — {productToDelete.categoria}
                </div>
              </div>
              <p style={{ fontSize: "0.82rem", color: "hsl(var(--text-muted))", margin: 0 }}>
                Esta acción removerá el producto del catálogo general.
              </p>
            </div>

            {deleteProductError && (
              <div className="badge error" style={{ width: "100%", padding: "10px", marginBottom: "20px", borderRadius: "6px", display: "flex", alignItems: "center", gap: "8px" }}>
                <AlertCircle size={16} />
                <span>{deleteProductError}</span>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setProductToDelete(null)}
                disabled={deleteProductLoading}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{
                  background: "#dc2626",
                  borderColor: "#b91c1c",
                  color: "#fff"
                }}
                onClick={handleConfirmDeleteProduct}
                disabled={deleteProductLoading}
              >
                {deleteProductLoading ? (
                  <>
                    <Loader2 size={16} className="spin" style={{ animation: "spin 1s linear infinite" }} />
                    <span>Eliminando...</span>
                  </>
                ) : (
                  <span>Sí, Eliminar Producto</span>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
      
      {/* Modal Generador e Impresión de Etiqueta QR para Televisor / Monitor */}
      {qrPreviewAsset && createPortal(
        (() => {
          const prod = qrPreviewAsset.producto || products.find(p => p.producto_id === qrPreviewAsset.producto_id);
          const loc = qrPreviewAsset.ubicacion_actual || locations.find(l => l.ubicacion_id === qrPreviewAsset.ubicacion_actual_id);
          const payload = qrPayloadMode === "url" ? getAssetPublicUrl(qrPreviewAsset) : getAssetDirectTextPayload(qrPreviewAsset);
          const matrix = generateQrMatrix(payload);
          const size = matrix.length;
          const quiet = 3;
          const total = size + quiet * 2;

          return (
            <div className="modal-overlay">
              <div className="modal-content glass-panel" style={{ maxWidth: "660px", width: "95vw", padding: "26px" }}>
                <button className="modal-close" onClick={() => setQrPreviewAsset(null)}>
                  <X size={20} />
                </button>

                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "10px",
                      background: "linear-gradient(135deg, #0284c7, #0ea5e9)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#fff"
                    }}
                  >
                    <QrCode size={20} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontWeight: 700, fontSize: "1.15rem" }} className="accent-text-gradient">
                      Generador de Etiqueta QR para Televisor / Monitor
                    </h3>
                    <p style={{ margin: "2px 0 0 0", fontSize: "0.8rem", color: "hsl(var(--text-muted))" }}>
                      Imprime y adhiere esta etiqueta al equipo para que cualquier celular consulte su ficha al instante.
                    </p>
                  </div>
                </div>

                {/* Selector de Modo de Escaneo */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "8px",
                    margin: "14px 0",
                    background: "rgba(56, 189, 248, 0.06)",
                    padding: "6px",
                    borderRadius: "10px",
                    border: "1px solid var(--glass-border)"
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setQrPayloadMode("url")}
                    style={{
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: qrPayloadMode === "url" ? "1px solid #0ea5e9" : "1px solid transparent",
                      background: qrPayloadMode === "url" ? "#0284c7" : "transparent",
                      color: qrPayloadMode === "url" ? "#ffffff" : "hsl(var(--text-muted))",
                      fontWeight: 700,
                      fontSize: "0.78rem",
                      cursor: "pointer"
                    }}
                  >
                    📱 Modo Ficha Web Móvil (URL Interactiva)
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrPayloadMode("text")}
                    style={{
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: qrPayloadMode === "text" ? "1px solid #0ea5e9" : "1px solid transparent",
                      background: qrPayloadMode === "text" ? "#0284c7" : "transparent",
                      color: qrPayloadMode === "text" ? "#ffffff" : "hsl(var(--text-muted))",
                      fontWeight: 700,
                      fontSize: "0.78rem",
                      cursor: "pointer"
                    }}
                  >
                    📋 Modo Lectura Directa en Cámara (Sin Internet)
                  </button>
                </div>

                {/* Vista previa de la Etiqueta Adhesiva */}
                <div
                  style={{
                    background: "#ffffff",
                    color: "#0f172a",
                    borderRadius: "14px",
                    border: "3px solid #0284c7",
                    padding: "18px",
                    display: "grid",
                    gridTemplateColumns: "200px 1fr",
                    gap: "18px",
                    alignItems: "center",
                    boxShadow: "0 12px 30px rgba(0,0,0,0.35)"
                  }}
                >
                  {/* Columna Izquierda: Gráfico QR Vectorial */}
                  <div style={{ textAlign: "center" }}>
                    <svg
                      viewBox={`0 0 ${total} ${total}`}
                      width="190"
                      height="190"
                      shapeRendering="crispEdges"
                      style={{ border: "1px solid #cbd5e1", borderRadius: "8px", display: "block", margin: "0 auto" }}
                    >
                      <rect width={total} height={total} fill="#ffffff" />
                      {matrix.map((row, r) =>
                        row.map((dark, c) =>
                          dark ? (
                            <rect
                              key={`${r}-${c}`}
                              x={c + quiet}
                              y={r + quiet}
                              width={1}
                              height={1}
                              fill="#000000"
                            />
                          ) : null
                        )
                      )}
                    </svg>
                    <div
                      style={{
                        marginTop: "6px",
                        fontSize: "0.7rem",
                        fontWeight: 800,
                        color: "#0284c7",
                        letterSpacing: "0.4px"
                      }}
                    >
                      ESCANEAR CON CÁMARA DEL CELULAR
                    </div>
                  </div>

                  {/* Columna Derecha: Datos de Equipo, Ubicación y Responsable */}
                  <div style={{ fontSize: "0.84rem", lineHeight: 1.48, color: "#0f172a" }}>
                    <div
                      style={{
                        fontSize: "0.7rem",
                        fontWeight: 800,
                        color: "#0284c7",
                        textTransform: "uppercase",
                        letterSpacing: "0.6px",
                        marginBottom: "2px"
                      }}
                    >
                      MARCOM CHILE — ETIQUETA DE ACTIVO
                    </div>
                    <div style={{ fontSize: "1.02rem", fontWeight: 800, color: "#0f172a", marginBottom: "8px" }}>
                      {prod?.nombre || "Monitor Profesional"} ({prod?.marca || "MARCOM"})
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "8px" }}>
                      <div style={{ background: "#f1f5f9", padding: "6px 8px", borderRadius: "6px" }}>
                        <div style={{ fontSize: "0.66rem", fontWeight: 700, color: "#475569" }}>CÓDIGO SKU</div>
                        <div style={{ fontFamily: "monospace", fontWeight: 800, fontSize: "0.88rem", color: "#0284c7" }}>
                          {prod?.sku || "S/N"}
                        </div>
                      </div>
                      <div style={{ background: "#f1f5f9", padding: "6px 8px", borderRadius: "6px" }}>
                        <div style={{ fontSize: "0.66rem", fontWeight: 700, color: "#475569" }}>N° DE SERIE</div>
                        <div style={{ fontFamily: "monospace", fontWeight: 800, fontSize: "0.88rem", color: "#059669" }}>
                          {qrPreviewAsset.numero_serie}
                        </div>
                      </div>
                    </div>

                    <div style={{ borderTop: "1px dashed #cbd5e1", paddingTop: "6px", marginBottom: "5px" }}>
                      <strong style={{ color: "#0f172a" }}>📍 Ubicación Exacta:</strong>
                      <div style={{ fontWeight: 700, color: "#1e293b" }}>
                        {loc?.codigo_local ? `[${loc.codigo_local}] ` : ""}{loc?.nombre || "Por asignar"}
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "#475569" }}>
                        {loc?.direccion || "Dirección registrada"}{loc?.comuna ? `, ${loc.comuna}` : ""}
                      </div>
                    </div>

                    <div style={{ borderTop: "1px dashed #cbd5e1", paddingTop: "6px" }}>
                      <strong style={{ color: "#0f172a" }}>👤 Persona / Área Responsable:</strong>
                      <div style={{ fontWeight: 700, color: "#1e293b" }}>
                        {loc?.nombre_encargado || "Operaciones y Soporte MARCOM"}
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "#475569" }}>
                        {loc?.telefono_encargado ? `Tel: ${loc.telefono_encargado}` : "Contacto central MARCOM"}
                        {loc?.correo_encargado ? ` · ${loc.correo_encargado}` : ""}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Botones de Acción */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "18px", gap: "10px", flexWrap: "wrap" }}>
                  <a
                    href={getAssetPublicUrl(qrPreviewAsset)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "9px 14px",
                      fontSize: "0.82rem",
                      textDecoration: "none",
                      fontWeight: 700
                    }}
                  >
                    <ExternalLink size={15} />
                    <span>Probar Vista Móvil al Escanear</span>
                  </a>

                  <div style={{ display: "flex", gap: "10px" }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setQrPreviewAsset(null)}
                    >
                      Cerrar
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "9px 18px",
                        fontWeight: 700
                      }}
                      onClick={() => handlePrintAssetQrLabel(qrPreviewAsset, qrPayloadMode)}
                    >
                      <Printer size={16} />
                      <span>Imprimir Etiqueta QR</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })(),
        document.body
      )}

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};
export default Inventory;
