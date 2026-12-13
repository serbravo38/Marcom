/**
 * @file salesService.ts
 * @description Servicio de gestión, registro y métricas de ventas de monitores para el Administrador.
 */

export interface CustomerData {
  nombre: string;
  rut: string;
  email: string;
  telefono: string;
  direccion: string;
  comuna: string;
  region: string;
  tipoDocumento: "BOLETA" | "FACTURA";
  razonSocial?: string;
  rutEmpresa?: string;
  giroEmpresa?: string;
}

export interface SalesOrderItem {
  model: string;
  inchesLabel: string;
  supportName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface SalesOrder {
  orderId: string;
  createdAt: string; // ISO date string
  dateFormatted: string;
  customer: CustomerData;
  items: SalesOrderItem[];
  totalCLP: number;
  totalUF: number;
  paymentGateway: string;
  flowToken?: string;
  authorizationCode: string;
  dteFolio: number;
  status: "APROBADO" | "PENDIENTE" | "RECHAZADO";
}

export interface SalesMetrics {
  totalRevenueCLP: number;
  totalRevenueUF: number;
  totalOrdersCount: number;
  approvedOrdersCount: number;
  pendingOrdersCount: number;
  totalUnitsSold: number;
  averageTicketCLP: number;
  approvalRatePercent: number;
  salesByInches: { inches: string; units: number; revenueCLP: number }[];
  salesByModel: { model: string; units: number; revenueCLP: number }[];
  recentDailySales: { date: string; amount: number; count: number }[];
}

const STORAGE_KEY = "marcom_b2b_billing_orders_v1";

// Documentos tributarios de servicios técnicos e instalaciones B2B
const SEED_ORDERS: SalesOrder[] = [
  {
    orderId: "OT-FAC-877132",
    createdAt: "2026-10-06T18:45:00.000Z",
    dateFormatted: "06/10/2026 18:45",
    customer: {
      nombre: "Rodrigo Morales Silva",
      rut: "15482910-3",
      email: "rmorales@santiago-retail.cl",
      telefono: "+56 9 8451 2290",
      direccion: "Av. Providencia 1240, Of. 602",
      comuna: "Providencia",
      region: "Región Metropolitana",
      tipoDocumento: "FACTURA",
      razonSocial: "Comercializadora Retail Santiago SpA",
      rutEmpresa: "76892401-K",
      giroEmpresa: "Operación de Locales Comerciales y Conveniencia"
    },
    items: [
      {
        model: "Instalación de Bancada Digital Sincronizada",
        inchesLabel: "Servicio B2B",
        supportName: "Montaje estructural y canalización en local",
        quantity: 1,
        unitPrice: 485000,
        totalPrice: 485000
      }
    ],
    totalCLP: 485000,
    totalUF: 12.8,
    paymentGateway: "Orden de Compra Convenio",
    authorizationCode: "OC-2026-8392",
    dteFolio: 4501,
    status: "APROBADO"
  },
  {
    orderId: "OT-FAC-861045",
    createdAt: "2026-10-05T14:20:00.000Z",
    dateFormatted: "05/10/2026 14:20",
    customer: {
      nombre: "Camila Andrea Valenzuela",
      rut: "16782341-2",
      email: "cvalenzuela@operacionesred.cl",
      telefono: "+56 9 7120 4455",
      direccion: "Nueva Costanera 3900",
      comuna: "Vitacura",
      region: "Región Metropolitana",
      tipoDocumento: "FACTURA",
      razonSocial: "Operadora de Estaciones y Tiendas Ltda.",
      rutEmpresa: "77120304-8",
      giroEmpresa: "Estaciones de Conveniencia y Servicios"
    },
    items: [
      {
        model: "Mantenimiento Preventivo y Ajuste de Pantallas",
        inchesLabel: "Convenio",
        supportName: "Atención técnica programada en 4 locales",
        quantity: 4,
        unitPrice: 115000,
        totalPrice: 460000
      }
    ],
    totalCLP: 460000,
    totalUF: 12.1,
    paymentGateway: "Orden de Compra Convenio",
    authorizationCode: "OC-2026-7140",
    dteFolio: 4502,
    status: "APROBADO"
  },
  {
    orderId: "OT-FAC-843012",
    createdAt: "2026-10-03T16:50:00.000Z",
    dateFormatted: "03/10/2026 16:50",
    customer: {
      nombre: "Ignacio Soto Carvallo",
      rut: "14205776-9",
      email: "isoto@gastronomiaexpress.cl",
      telefono: "+56 9 9331 0022",
      direccion: "Av. Las Condes 11200",
      comuna: "Las Condes",
      region: "Región Metropolitana",
      tipoDocumento: "FACTURA",
      razonSocial: "Gastronomía Rápida Express SpA",
      rutEmpresa: "76441902-3",
      giroEmpresa: "Locales de Atención Rápida"
    },
    items: [
      {
        model: "Habilitación de Puntos de Red y Terminales POS",
        inchesLabel: "Terreno",
        supportName: "Cableado estructurado UTP y certificación",
        quantity: 1,
        unitPrice: 345000,
        totalPrice: 345000
      }
    ],
    totalCLP: 345000,
    totalUF: 9.1,
    paymentGateway: "Transferencia Corporativa",
    authorizationCode: "OC-2026-4921",
    dteFolio: 4503,
    status: "APROBADO"
  }
];

/**
 * Obtiene todas las órdenes de venta registradas.
 */
export const getSalesOrders = (): SalesOrder[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Error leyendo órdenes de venta:", e);
  }
  // Inicializar con ventas de muestra
  saveSalesOrders(SEED_ORDERS);
  return [...SEED_ORDERS];
};

/**
 * Guarda las órdenes de venta en localStorage.
 */
export const saveSalesOrders = (orders: SalesOrder[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch (e) {
    console.error("Error guardando órdenes de venta:", e);
  }
};

/**
 * Registra una nueva orden de venta confirmada por Flow.
 */
export const recordSalesOrder = (order: SalesOrder): void => {
  const current = getSalesOrders();
  // Evitar duplicados por orderId
  const exists = current.some((o) => o.orderId === order.orderId);
  if (!exists) {
    const updated = [order, ...current];
    saveSalesOrders(updated);
  }
};

/**
 * Calcula métricas comerciales consolidadas para el Dashboard del Administrador.
 */
export const getSalesMetrics = (): SalesMetrics => {
  const orders = getSalesOrders();
  const approved = orders.filter((o) => o.status === "APROBADO");
  const pending = orders.filter((o) => o.status === "PENDIENTE");

  const totalRevenueCLP = approved.reduce((acc, o) => acc + o.totalCLP, 0);
  const totalRevenueUF = parseFloat((totalRevenueCLP / 38000).toFixed(1));
  const totalOrdersCount = orders.length;
  const approvedOrdersCount = approved.length;
  const pendingOrdersCount = pending.length;

  const totalUnitsSold = approved.reduce((acc, o) => {
    return acc + o.items.reduce((sum, item) => sum + item.quantity, 0);
  }, 0);

  const averageTicketCLP = approvedOrdersCount > 0 ? Math.round(totalRevenueCLP / approvedOrdersCount) : 0;
  const approvalRatePercent = totalOrdersCount > 0 ? Math.round((approvedOrdersCount / totalOrdersCount) * 100) : 100;

  // Desglose por Pulgadas
  const inchesMap: Record<string, { units: number; revenueCLP: number }> = {};
  // Desglose por Modelo
  const modelMap: Record<string, { units: number; revenueCLP: number }> = {};

  approved.forEach((order) => {
    order.items.forEach((item) => {
      // Pulgadas
      const inch = item.inchesLabel || "43''";
      if (!inchesMap[inch]) inchesMap[inch] = { units: 0, revenueCLP: 0 };
      inchesMap[inch].units += item.quantity;
      inchesMap[inch].revenueCLP += item.totalPrice;

      // Modelo
      const mod = item.model || "Samsung";
      if (!modelMap[mod]) modelMap[mod] = { units: 0, revenueCLP: 0 };
      modelMap[mod].units += item.quantity;
      modelMap[mod].revenueCLP += item.totalPrice;
    });
  });

  const salesByInches = Object.entries(inchesMap).map(([inches, data]) => ({
    inches,
    units: data.units,
    revenueCLP: data.revenueCLP
  })).sort((a, b) => b.revenueCLP - a.revenueCLP);

  const salesByModel = Object.entries(modelMap).map(([model, data]) => ({
    model,
    units: data.units,
    revenueCLP: data.revenueCLP
  })).sort((a, b) => b.revenueCLP - a.revenueCLP);

  // Evolución de ventas recientes (por fecha)
  const dateMap: Record<string, { amount: number; count: number }> = {};
  approved.forEach((o) => {
    const day = o.dateFormatted ? o.dateFormatted.split(" ")[0] : "Reciente";
    if (!dateMap[day]) dateMap[day] = { amount: 0, count: 0 };
    dateMap[day].amount += o.totalCLP;
    dateMap[day].count += 1;
  });

  const recentDailySales = Object.entries(dateMap).map(([date, data]) => ({
    date,
    amount: data.amount,
    count: data.count
  }));

  return {
    totalRevenueCLP,
    totalRevenueUF,
    totalOrdersCount,
    approvedOrdersCount,
    pendingOrdersCount,
    totalUnitsSold,
    averageTicketCLP,
    approvalRatePercent,
    salesByInches,
    salesByModel,
    recentDailySales
  };
};

/**
 * Resumen contable consolidado para facturación
 */
export interface BillingSummary {
  totalNetoCLP: number;
  totalIvaCLP: number;
  totalBrutoCLP: number;
  facturasCount: number;
  boletasCount: number;
}

export const getBillingSummary = (ordersList: SalesOrder[]): BillingSummary => {
  const approved = ordersList.filter((o) => o.status === "APROBADO");
  const totalBrutoCLP = approved.reduce((acc, o) => acc + o.totalCLP, 0);
  const totalNetoCLP = Math.round(totalBrutoCLP / 1.19);
  const totalIvaCLP = totalBrutoCLP - totalNetoCLP;

  const facturasCount = approved.filter((o) => o.customer.tipoDocumento === "FACTURA").length;
  const boletasCount = approved.filter((o) => o.customer.tipoDocumento === "BOLETA").length;

  return {
    totalNetoCLP,
    totalIvaCLP,
    totalBrutoCLP,
    facturasCount,
    boletasCount
  };
};

/**
 * Genera el archivo CSV estructurado para control de facturación y cruce contable.
 * Incluye cabecera estándar chilena con codificación UTF-8 BOM para apertura directa en Excel.
 */
export const generateBillingCSV = (ordersList: SalesOrder[]): string => {
  const headers = [
    "Folio DTE",
    "Tipo Documento",
    "Codigo DTE SII",
    "Fecha Emision",
    "Nro Orden Marcom",
    "RUT Receptor / Facturado",
    "Razon Social / Nombre",
    "Giro Comercial",
    "Direccion",
    "Comuna",
    "Region",
    "Email",
    "Telefono",
    "Detalle Servicio Facturado",
    "Monto Exento CLP",
    "Monto Neto CLP",
    "IVA 19% CLP",
    "Monto Total CLP",
    "Total UF Referencial",
    "Modalidad de Pago",
    "Referencia Orden",
    "Estado Documento",
    "Estado Registro Contable"
  ];

  const escapeField = (val: any) => {
    const text = String(val ?? "").replace(/"/g, '""');
    return `"${text}"`;
  };

  const rows = ordersList.map((ord) => {
    const isFactura = ord.customer.tipoDocumento === "FACTURA";
    const tipoDocLabel = isFactura ? "Factura Electrónica" : "Boleta Electrónica";
    const codigoSii = isFactura ? "33" : "39";
    const rutFacturado = isFactura && ord.customer.rutEmpresa ? ord.customer.rutEmpresa : ord.customer.rut;
    const razonSocial = isFactura && ord.customer.razonSocial ? ord.customer.razonSocial : ord.customer.nombre;
    const giro = isFactura && ord.customer.giroEmpresa ? ord.customer.giroEmpresa : "Particular / Consumo Final";

    const itemsSummary = ord.items
      .map((it) => `${it.quantity}x ${it.model}${it.supportName ? ` (${it.supportName})` : ""}`)
      .join(" | ");

    const total = ord.totalCLP;
    const neto = Math.round(total / 1.19);
    const iva = total - neto;
    const exento = 0;
    const fecha = ord.dateFormatted ? ord.dateFormatted.split(" ")[0] : new Date().toLocaleDateString("es-CL");
    const estadoContable = ord.status === "APROBADO" ? "REGISTRADO_FACTURABLE" : "PENDIENTE";

    return [
      escapeField(ord.dteFolio),
      escapeField(tipoDocLabel),
      escapeField(codigoSii),
      escapeField(fecha),
      escapeField(ord.orderId),
      escapeField(rutFacturado),
      escapeField(razonSocial),
      escapeField(giro),
      escapeField(ord.customer.direccion),
      escapeField(ord.customer.comuna),
      escapeField(ord.customer.region),
      escapeField(ord.customer.email),
      escapeField(ord.customer.telefono || ""),
      escapeField(itemsSummary),
      escapeField(exento),
      escapeField(neto),
      escapeField(iva),
      escapeField(total),
      escapeField(ord.totalUF),
      escapeField(ord.paymentGateway || "Flow"),
      escapeField(ord.authorizationCode || ""),
      escapeField(ord.status),
      escapeField(estadoContable)
    ].join(";");
  });

  // Prefijo BOM \uFEFF para que Microsoft Excel en Windows abra correctamente acentos y caracteres especiales
  return "\uFEFF" + [headers.join(";"), ...rows].join("\r\n");
};

/**
 * Descarga directamente el archivo CSV de facturación al navegador.
 */
export const downloadBillingCSV = (ordersList: SalesOrder[], filename?: string): void => {
  const csvContent = generateBillingCSV(ordersList);
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const dateStr = new Date().toISOString().slice(0, 10);
  link.setAttribute("href", url);
  link.setAttribute("download", filename || `facturacion_marcom_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

