/* ==========================================================================
   PLAGAZERO | GESTIÓN EMPRESARIAL & INOCUIDAD 360 — LÓGICA DE APLICACIÓN (app.js)
   Sistema integral listo para publicar con almacenamiento local persistente,
   control de acceso por perfil, navegación con botón Regresar, Ficha MVP y
   flujo operativo completo (Clientes, Sedes, Reservas, Cotizaciones, Órdenes,
   Certificados, Inventario, Pagos y Recurrencia).
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "plagazero_erp_v3_state";

  // Catálogo de roles y permisos estrictos
  const ROLE_PERMISSIONS = {
    Administrador: {
      label: "Administrador",
      modules: [
        "dashboard", "clientes", "reservas", "cotizaciones", "ordenes",
        "tecnicos", "inventario", "certificados", "pagos", "recurrentes",
        "reportes", "mvp", "ayuda", "configuracion", "perfil"
      ],
      canEditPrices: true,
      canDelete: true
    },
    Comercial: {
      label: "Comercial",
      modules: ["dashboard", "clientes", "reservas", "cotizaciones", "recurrentes", "mvp", "ayuda", "perfil"],
      canEditPrices: true,
      canDelete: false
    },
    "Supervisor operativo": {
      label: "Supervisor operativo",
      modules: ["dashboard", "clientes", "reservas", "ordenes", "tecnicos", "inventario", "certificados", "recurrentes", "reportes", "mvp", "ayuda", "perfil"],
      canEditPrices: false,
      canDelete: false
    },
    Técnico: {
      label: "Técnico",
      modules: ["reservas", "ordenes", "ayuda", "perfil"],
      canEditPrices: false,
      canDelete: false
    },
    "Administración y finanzas": {
      label: "Administración y finanzas",
      modules: ["dashboard", "clientes", "cotizaciones", "pagos", "reportes", "mvp", "ayuda", "perfil"],
      canEditPrices: true,
      canDelete: false
    }
  };

  const MODULE_META = {
    dashboard: { title: "Panel de Control", subtitle: "Indicadores ejecutivos y estado del negocio en tiempo real", icon: "📊" },
    clientes: { title: "Clientes y Sedes", subtitle: "Base de datos empresarial, establecimientos e historial", icon: "🏢" },
    reservas: { title: "Servicios y Reservas", subtitle: "Programación, calendario y detección de cruces horarios", icon: "📅" },
    cotizaciones: { title: "Cotizaciones Comerciales", subtitle: "Propuestas económicas con IGV configurable y conversión a reserva", icon: "💼" },
    ordenes: { title: "Órdenes de Servicio", subtitle: "Ejecución técnica MIP, dosificación, checklist y conformidad", icon: "🛠️" },
    tecnicos: { title: "Técnicos y Personal", subtitle: "Equipo operativo, tercerizados, especialidad y carga de trabajo", icon: "👷" },
    inventario: { title: "Productos e Inventario", subtitle: "Control de insumos químicos, lotes, vencimientos y equipos", icon: "🧪" },
    certificados: { title: "Certificados e Informes", subtitle: "Emisión de constancias técnicas para servicios completados", icon: "📜" },
    pagos: { title: "Pagos y Finanzas", subtitle: "Control de ingresos cobrados, adelantos y cuentas por cobrar", icon: "💰" },
    recurrentes: { title: "Servicios Recurrentes", subtitle: "Programación periódica y alertas de renovación", icon: "🔄" },
    reportes: { title: "Reportes e Indicadores", subtitle: "Exportación CSV/Excel e informes imprimibles", icon: "📈" },
    mvp: { title: "Ficha MVP & Publicación", subtitle: "Definición del Producto Mínimo Viable y guía de despliegue web", icon: "🚀" },
    ayuda: { title: "Centro de Ayuda", subtitle: "Guía paso a paso para operar PlagaZero sin conocimientos técnicos", icon: "❓" },
    configuracion: { title: "Configuración y Respaldo", subtitle: "Datos editables de la empresa y copias de seguridad", icon: "⚙️" },
    perfil: { title: "Mi Perfil", subtitle: "Gestión exclusiva de tus credenciales y datos personales", icon: "👤" }
  };

  const RESERVA_ESTADOS = [
    "Solicitud recibida",
    "Pendiente de cotización",
    "Cotización enviada",
    "Pendiente de confirmación",
    "Confirmada",
    "En ejecución",
    "Completada",
    "Cancelada"
  ];

  function createDefaultState() {
    return {
      company: {
        nombreComercial: "PlagaZero",
        marcaConsultoria: "Inocuidad 360",
        razonSocial: "",
        ruc: "",
        telefono: "944 376 566",
        correo: "",
        direccion: "Chiclayo, Lambayeque - Norte del Perú",
        igvPorcentaje: 18,
        condicionesComerciales: "Validez de oferta: 15 días calendario. Ejecución previa coordinación de horario.",
        formaPagoDefecto: "50% adelanto / 50% contra entrega de informe y certificado"
      },
      users: [
        { id: "USR-01", nombre: "Nataly (Gerencia / Admin)", email: "admin@plagazero.pe", pass: "admin123", rol: "Administrador", telefono: "944 376 566", cargo: "Gerente General y Comercial" },
        { id: "USR-02", nombre: "Deyvis (Dirección Técnica)", email: "supervisor@plagazero.pe", pass: "super123", rol: "Supervisor operativo", telefono: "944 376 566", cargo: "Director Técnico / Operaciones" },
        { id: "USR-03", nombre: "Ejecutivo Comercial", email: "comercial@plagazero.pe", pass: "comercial123", rol: "Comercial", telefono: "944 376 566", cargo: "Asesor Comercial B2B" },
        { id: "USR-04", nombre: "Carlos Mendoza (Aplicador)", email: "tecnico@plagazero.pe", pass: "tecnico123", rol: "Técnico", telefono: "944 000 111", cargo: "Técnico Aplicador MIP" },
        { id: "USR-05", nombre: "Finanzas y Cobranzas", email: "finanzas@plagazero.pe", pass: "finanzas123", rol: "Administración y finanzas", telefono: "944 376 566", cargo: "Administración y Finanzas" }
      ],
      tecnicos: [
        { id: "TEC-01", nombre: "Carlos Mendoza", dni: "45891234", telefono: "944 000 111", correo: "tecnico@plagazero.pe", cargo: "Técnico Aplicador Tercerizado (RxH)", fechaIngreso: "2026-06-01", estado: "Activo", especialidad: "Desinsectación ULV y Desratización MIP", capacitaciones: "BPM, Uso de EPP 3M Full Face, Manejo seguro de plaguicidas", observaciones: "Disponible turnos nocturnos y fines de semana" },
        { id: "TEC-02", nombre: "Ing. Deyvis (Supervisión Técnica)", dni: "41234567", telefono: "944 376 566", correo: "supervisor@plagazero.pe", cargo: "Director Técnico Colegiado", fechaIngreso: "2026-06-01", estado: "Activo", especialidad: "Auditoría Inocuidad, Planes MIP y Diagnóstico", capacitaciones: "HACCP, BRCGS, Saneamiento Ambiental", observaciones: "Responsable de dosificación y validación técnica" }
      ],
      clientes: [
        {
          id: "CLI-001",
          origen: "DEMO",
          tipo: "Empresa",
          documento: "20601234561",
          razonSocial: "Agroexportadora Valle Norte S.A.C.",
          nombreComercial: "Valle Norte Packing",
          sector: "Plantas empacadoras y agroindustria",
          contacto: "Ing. Mariana Paredes",
          cargo: "Jefa de Aseguramiento de la Calidad",
          telefono: "979 111 222",
          whatsapp: "51979111222",
          email: "calidad@vallenorte-demo.pe",
          direccionFiscal: "Carretera Panamericana Norte Km 785, Motupe",
          ubigeo: "Lambayeque / Lambayeque / Motupe",
          observaciones: "Requiere carpeta técnica con fichas MSDS, mapa de estaciones cebaderas y certificados para auditoría.",
          estado: "Activo",
          fechaRegistro: "2026-12-01",
          sedes: [
            { id: "SED-001", nombre: "Planta Empacadora Motupe", direccion: "Km 785 Panamericana Norte", ubicacion: "Motupe", responsable: "Ing. Mariana Paredes", telefono: "979 111 222", tipo: "Planta empacadora", horario: "Lunes a Sábado 07:00 - 18:00 (Parada domingo)", observaciones: "42 estaciones cebaderas perimetrales e internas" },
            { id: "SED-002", nombre: "Almacén de Materiales Chiclayo", direccion: "Av. Industrial 420", ubicacion: "Chiclayo", responsable: "Luis Campos", telefono: "979 333 444", tipo: "Almacén logístico", horario: "Lunes a Viernes 08:00 - 17:00", observaciones: "Control preventivo de roedores e insectos de almacén" }
          ],
          historial: ["01/12/2026: Registro inicial de cliente corporativo [DEMO]"]
        },
        {
          id: "CLI-002",
          origen: "DEMO",
          tipo: "Empresa",
          documento: "20539876543",
          razonSocial: "Inversiones Hoteleras Costa del Sol Norte E.I.R.L.",
          nombreComercial: "Hotel & Restaurante Brisas de Pimentel",
          sector: "Hoteles",
          contacto: "Ricardo Salazar",
          cargo: "Administrador General",
          telefono: "978 555 666",
          whatsapp: "51978555666",
          email: "administracion@brisas-demo.pe",
          direccionFiscal: "Malecón Seoane 310, Pimentel",
          ubigeo: "Lambayeque / Chiclayo / Pimentel",
          observaciones: "Servicios programados en horario nocturno para no interrumpir huéspedes.",
          estado: "Activo",
          fechaRegistro: "2026-12-02",
          sedes: [
            { id: "SED-003", nombre: "Sede Principal Malecón Pimentel", direccion: "Malecón Seoane 310", ubicacion: "Pimentel", responsable: "Ricardo Salazar", telefono: "978 555 666", tipo: "Hotel y Restaurante", horario: "Atención 24h / Intervención 23:00 - 03:00", observaciones: "Cocina central, almacén de secos y 38 habitaciones" }
          ],
          historial: ["02/12/2026: Registro inicial de cliente HORECA [DEMO]"]
        }
      ],
      reservas: [
        {
          id: "RES-0001",
          origen: "DEMO",
          clienteId: "CLI-001",
          sedeId: "SED-001",
          servicio: "Control integrado de plagas",
          fecha: "2026-12-07",
          horaInicio: "08:00",
          horaFin: "12:00",
          direccion: "Km 785 Panamericana Norte, Motupe",
          responsableCliente: "Ing. Mariana Paredes",
          tecnicoId: "TEC-01",
          importe: 650,
          estado: "Confirmada",
          observaciones: "Monitoreo de 42 estaciones cebaderas y aspersión perimetral en parada de planta.",
          historial: ["03/12/2026: Reserva confirmada tras aprobación de cotización COT-0001"]
        },
        {
          id: "RES-0002",
          origen: "DEMO",
          clienteId: "CLI-002",
          sedeId: "SED-003",
          servicio: "Desinsectación y fumigación",
          fecha: "2026-12-06",
          horaInicio: "23:00",
          horaFin: "01:00",
          direccion: "Malecón Seoane 310, Pimentel",
          responsableCliente: "Ricardo Salazar",
          tecnicoId: "TEC-01",
          importe: 280,
          estado: "Completada",
          observaciones: "Aplicación en cocina, drenajes y almacén de alimentos.",
          historial: ["04/12/2026: Servicio completado conforme por el cliente"]
        }
      ],
      cotizaciones: [
        {
          id: "COT-0001",
          origen: "DEMO",
          fechaEmision: "2026-12-02",
          fechaVencimiento: "2026-12-17",
          clienteId: "CLI-001",
          sedeId: "SED-001",
          items: [
            { servicio: "Control integrado de plagas", descripcion: "Inspección, monitoreo de estaciones cebaderas y control perimetral MIP", areas: "Planta de empaque y perímetro", cantidad: "1,200 m²", precioUnitario: 550.85 }
          ],
          descuento: 0,
          aplicarIgv: true,
          igvRate: 18,
          subtotal: 550.85,
          igvMonto: 99.15,
          total: 650.00,
          condiciones: "Incluye certificado de servicio, ficha técnica de insumos y reporte de hallazgos estructurales.",
          formaPago: "50% adelanto / 50% contra entrega",
          observaciones: "Servicio ejecutado en turno de parada de planta.",
          estado: "Aprobada"
        }
      ],
      ordenes: [
        {
          id: "OS-0001",
          origen: "DEMO",
          reservaId: "RES-0002",
          clienteId: "CLI-002",
          sedeId: "SED-003",
          fecha: "2026-12-06",
          horario: "23:00 - 01:00",
          servicio: "Desinsectación y fumigación",
          responsableCliente: "Ricardo Salazar",
          tecnicoId: "TEC-01",
          objetivo: "Control preventivo de insectos rastreros y voladores en áreas de cocina y almacén.",
          plagaIdentificada: "Blattella germanica (preventivo) / Dípteros",
          areasInspeccionadas: "Cocina central, cámara de frío, almacén de secos, patio de residuos.",
          areasIntervenidas: "Zócalos, sumideros, debajo de equipos y perímetro de almacén.",
          metodoControl: "Aspersión dirigida + aplicación de gel insecticida en puntos críticos",
          tipoTratamiento: "Preventivo / Correctivo focalizado",
          equipos: "Pulverizadora manual Jacto + Respirador Full Face 3M + Traje Tyvek",
          productoId: "PRD-01",
          dosisAplicada: "10 ml por litro de agua",
          cantidadUtilizada: 50,
          loteProducto: "LOT-2026-88A",
          registroSanitario: "RS-DIGESA-REF-01",
          observacionesTecnicas: "Se verificó uso completo de EPP 3M y dosificación preparada previamente en almacén.",
          recomendaciones: "Colocar rejilla fina en sumidero posterior de cocina y mantener tachos herméticos.",
          horaInicioReal: "23:05",
          horaFinReal: "00:45",
          actividades: "Inspección inicial, señalización de área, aplicación focalizada, verificación final.",
          evidenciaAntes: "Sumidero de cocina sin tapa hermética; zona limpia.",
          evidenciaDespues: "Aplicación perimetral completada sin residuos en superficies de contacto.",
          incidencias: "Ninguna incidencia operativa.",
          firmaTecnico: "Carlos Mendoza (Validado por Ing. Deyvis)",
          conformidadCliente: "Conforme - Ricardo Salazar",
          checklist: [
            { item: "Verificación de EPP completo (Respirador 3M, traje, guantes)", ok: true },
            { item: "Dosificación verificada antes de ingresar al establecimiento", ok: true },
            { item: "Protección de superficies de contacto con alimentos", ok: true },
            { item: "Registro de hallazgos estructurales entregado al cliente", ok: true }
          ],
          estado: "Cerrada"
        }
      ],
      productos: [
        {
          id: "PRD-01",
          nombre: "Cipermetrina Concentrado Emulsionable 20%",
          ingredienteActivo: "Cipermetrina",
          fabricante: "Laboratorio AgroSanitario",
          tipo: "Insecticida piretroide",
          plagaObjetivo: "Insectos rastreros y voladores",
          registro: "Autorización Sanitaria DIGESA (Editable)",
          lote: "LOT-2026-88A",
          vencimiento: "2027-08-30",
          presentacion: "Frasco x 1 Litro",
          unidad: "ml",
          stock: 1950,
          stockMinimo: 500,
          ubicacion: "Estante A1 - Almacén Ventilado con Contención",
          fichaTecnica: "Disponible en carpeta MSDS",
          msds: "Hoja de Seguridad verificada"
        },
        {
          id: "PRD-02",
          nombre: "Brodifacoum Bloque Parafinado 20g",
          ingredienteActivo: "Brodifacoum 0.005%",
          fabricante: "BioControl Industrial",
          tipo: "Rodenticida anticoagulante",
          plagaObjetivo: "Roedores (Rattus norvegicus, Mus musculus)",
          registro: "Autorización Sanitaria DIGESA (Editable)",
          lote: "LOT-ROD-19",
          vencimiento: "2026-12-20",
          presentacion: "Balde x 5 kg",
          unidad: "g",
          stock: 4200,
          stockMinimo: 1000,
          ubicacion: "Estante B2 - Bajo llave",
          fichaTecnica: "Disponible en carpeta MSDS",
          msds: "Hoja de Seguridad verificada"
        }
      ],
      equipos: [
        { id: "EQ-01", nombre: "Nebulizadora ULV Eléctrica", codigo: "PZ-ULV-01", marca: "PulsFOG / Industrial", modelo: "ULV-Pro", estado: "Operativo", fechaAdquisicion: "2026-06-05", mantenimiento: "2026-12-28", responsable: "Ing. Deyvis" },
        { id: "EQ-02", nombre: "Pulverizadora Manual 16L", codigo: "PZ-JAC-01", marca: "Jacto", modelo: "PJH-16", estado: "Operativo", fechaAdquisicion: "2026-06-05", mantenimiento: "2027-01-15", responsable: "Carlos Mendoza" },
        { id: "EQ-03", nombre: "Respirador Full Face + Filtros 6001", codigo: "PZ-EPP-01", marca: "3M", modelo: "Serie 6800", estado: "Operativo", fechaAdquisicion: "2026-06-05", mantenimiento: "2026-12-15", responsable: "Carlos Mendoza" }
      ],
      certificados: [
        {
          id: "CERT-2026-0001",
          ordenId: "OS-0001",
          clienteId: "CLI-002",
          sedeId: "SED-003",
          tipoDocumento: "Certificado de Servicio",
          fechaServicio: "2026-12-06",
          fechaEmision: "2026-12-06",
          proximaFecha: "2027-03-06",
          servicio: "Desinsectación y fumigación",
          actividades: "Aspersión dirigida y control focalizado en cocina, cámara y almacén.",
          productosUsados: "Cipermetrina 20% (Lote LOT-2026-88A)",
          responsableTecnico: "Ing. Deyvis — Director Técnico",
          observaciones: "Emitido tras verificación de cierre de Orden OS-0001.",
          conformidad: "Validado"
        }
      ],
      pagos: [
        {
          id: "PAG-0001",
          clienteId: "CLI-002",
          cotizacionId: "",
          ordenId: "OS-0001",
          importeTotal: 280,
          abonos: [
            { fecha: "2026-12-06", monto: 280, medio: "Transferencia BCP", operacion: "OP-994821" }
          ],
          fechaVencimiento: "2026-12-06",
          estado: "Pagado"
        },
        {
          id: "PAG-0002",
          clienteId: "CLI-001",
          cotizacionId: "COT-0001",
          ordenId: "RES-0001",
          importeTotal: 650,
          abonos: [
            { fecha: "2026-12-03", monto: 325, medio: "Transferencia Interbank", operacion: "OP-773104" }
          ],
          fechaVencimiento: "2026-12-10",
          estado: "Pago parcial"
        }
      ],
      recurrentes: [
        {
          id: "REC-001",
          clienteId: "CLI-001",
          sedeId: "SED-001",
          servicio: "Control integrado de plagas",
          frecuencia: "Quincenal",
          ultimoServicio: "2026-12-07",
          proximaFecha: "2026-12-21",
          responsable: "Ing. Deyvis",
          observaciones: "Monitoreo quincenal obligatorio por campaña agroindustrial."
        },
        {
          id: "REC-002",
          clienteId: "CLI-002",
          sedeId: "SED-003",
          servicio: "Desinsectación y fumigación",
          frecuencia: "Mensual",
          ultimoServicio: "2026-12-06",
          proximaFecha: "2027-01-06",
          responsable: "Carlos Mendoza",
          observaciones: "Mantenimiento preventivo mensual en cocina y almacén."
        }
      ],
      mvp: {
        nombreProducto: "PlagaZero | Gestión Empresarial (MVP v1.0)",
        problemaResuelto: "Centraliza reservas, cotizaciones, órdenes técnicas MIP, control de vencimiento de insumos químicos, certificados y cobranzas sin depender de hojas sueltas.",
        segmentoInicial: "Empresas de control de plagas y saneamiento ambiental (PlagaZero / Inocuidad 360) en Chiclayo y norte del Perú.",
        propuestaValor: "Trazabilidad técnica lista para auditorías (HACCP/BPM/GERESA) con operación sencilla para usuarios sin conocimientos de programación.",
        alcanceFuncional: "1) Autenticación por roles y Mi Perfil; 2) Dashboard con KPIs; 3) Clientes y multi-sede; 4) Reservas con calendario y detección de cruces; 5) Cotizaciones PDF; 6) Órdenes de servicio con checklist y bloqueo de insumos vencidos; 7) Certificados; 8) Pagos y cuentas por cobrar; 9) Recurrencia y respaldo JSON.",
        metricasExito: "Alcanzar el punto de equilibrio operativo (11 servicios/mes), 100% de órdenes cerradas con trazabilidad de lote y 0% de servicios vencidos sin seguimiento.",
        estadoDespliegue: "Listo para publicar en hosting estático gratuito (Netlify, Vercel, GitHub Pages o Cloudflare Pages) con archivos index.html, style.css y app.js."
      },
      auditLog: [
        "Sistema PlagaZero | Gestión Empresarial inicializado correctamente."
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = createDefaultState();
        saveState(initial);
        return initial;
      }
      return JSON.parse(raw);
    } catch (e) {
      return createDefaultState();
    }
  }

  function saveState(nextState) {
    state = nextState;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("No se pudo guardar en localStorage:", e);
    }
  }

  let state = loadState();
  let currentUser = null;
  let currentModule = "dashboard";
  let navHistory = [];
  let calendarViewMode = "month";
  let selectedDateFilter = "2026-12-07";

  // Utilidades
  const $ = (id) => document.getElementById(id);
  const fmtMoney = (n) => "S/ " + Number(n || 0).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const todayStr = () => new Date().toISOString().slice(0, 10);

  function addAudit(msg) {
    const stamp = new Date().toLocaleString("es-PE");
    state.auditLog.unshift(`[${stamp}] ${msg}`);
    if (state.auditLog.length > 80) state.auditLog.pop();
    saveState(state);
  }

  function getUserPerm() {
    if (!currentUser) return ROLE_PERMISSIONS["Técnico"];
    return ROLE_PERMISSIONS[currentUser.rol] || ROLE_PERMISSIONS["Técnico"];
  }

  function canAccessModule(modKey) {
    return getUserPerm().modules.includes(modKey);
  }

  function getClienteName(id) {
    const c = state.clientes.find((x) => x.id === id);
    return c ? `${c.nombreComercial || c.razonSocial}` : "Cliente no encontrado";
  }

  function getSedeName(clienteId, sedeId) {
    const c = state.clientes.find((x) => x.id === clienteId);
    if (!c) return "-";
    const s = (c.sedes || []).find((x) => x.id === sedeId);
    return s ? s.nombre : "-";
  }

  function getTecnicoName(id) {
    const t = state.tecnicos.find((x) => x.id === id);
    return t ? t.nombre : "Sin asignar";
  }

  function openModal(title, htmlContent) {
    $("modalTitle").textContent = title;
    $("modalBody").innerHTML = htmlContent;
    $("modalBackdrop").classList.remove("hidden");
  }

  function closeModal() {
    $("modalBackdrop").classList.add("hidden");
    $("modalBody").innerHTML = "";
  }

  function computeAlerts() {
    const alerts = [];
    const today = todayStr();

    state.reservas.forEach((r) => {
      if (["Solicitud recibida", "Pendiente de cotización", "Pendiente de confirmación"].includes(r.estado)) {
        alerts.push({ type: "info", text: `Reserva ${r.id} (${getClienteName(r.clienteId)}) en estado: ${r.estado}.` });
      }
      if (r.estado === "Confirmada" && r.fecha >= today) {
        alerts.push({ type: "warning", text: `Servicio próximo ${r.id} programado para ${r.fecha} (${r.horaInicio}).` });
      }
      if (r.estado === "Completada") {
        const ord = state.ordenes.find((o) => o.reservaId === r.id);
        const cert = ord ? state.certificados.find((c) => c.ordenId === ord.id) : null;
        if (!cert) {
          alerts.push({ type: "warning", text: `Servicio ${r.id} completado sin certificado/informe emitido.` });
        }
      }
    });

    state.cotizaciones.forEach((c) => {
      if (c.estado === "Enviada") {
        alerts.push({ type: "info", text: `Cotización ${c.id} (${getClienteName(c.clienteId)}) pendiente de aprobación.` });
      }
    });

    state.productos.forEach((p) => {
      if (p.vencimiento < today) {
        alerts.push({ type: "danger", text: `PRODUCTO VENCIDO: ${p.nombre} (Lote ${p.lote}) venció el ${p.vencimiento}.` });
      } else {
        const diffDays = Math.ceil((new Date(p.vencimiento) - new Date(today)) / (1000 * 60 * 60 * 24));
        if (diffDays <= 45) {
          alerts.push({ type: "warning", text: `Próximo a vencer (${diffDays} días): ${p.nombre} (Lote ${p.lote}).` });
        }
      }
      if (Number(p.stock) <= Number(p.stockMinimo)) {
        alerts.push({ type: "danger", text: `Stock bajo en ${p.nombre}: ${p.stock} ${p.unidad} (mínimo ${p.stockMinimo}).` });
      }
    });

    state.pagos.forEach((pg) => {
      const pagado = (pg.abonos || []).reduce((acc, a) => acc + Number(a.monto || 0), 0);
      const saldo = Number(pg.importeTotal) - pagado;
      if (saldo > 0) {
        alerts.push({ type: "warning", text: `Cobro pendiente (${fmtMoney(saldo)}) — ${getClienteName(pg.clienteId)} (${pg.ordenId || pg.cotizacionId}).` });
      }
    });

    state.recurrentes.forEach((rec) => {
      alerts.push({ type: "info", text: `Servicio recurrente ${rec.id} (${getClienteName(rec.clienteId)}): próxima fecha ${rec.proximaFecha}.` });
    });

    return alerts;
  }

  function updateAlertsBadge() {
    const alerts = computeAlerts();
    $("notifCount").textContent = alerts.length;
    $("notifList").innerHTML = alerts.length
      ? alerts.map((a) => `<div class="alert-box alert-${a.type}" style="margin-bottom:0">${a.text}</div>`).join("")
      : `<p class="muted">No hay alertas pendientes en este momento.</p>`;
  }

  // ==========================================================================
  // NAVEGACIÓN Y CONTROL DE PERFILES
  // ==========================================================================
  function navigateTo(modKey, pushHistory = true) {
    if (!currentUser) return;
    if (!canAccessModule(modKey)) {
      renderRestrictedView(modKey);
      return;
    }
    if (pushHistory && currentModule && currentModule !== modKey) {
      navHistory.push(currentModule);
    }
    currentModule = modKey;
    renderSidebar();
    const meta = MODULE_META[modKey] || { title: "PlagaZero", subtitle: "" };
    $("pageTitle").textContent = meta.title;
    $("pageSubtitle").textContent = meta.subtitle;
    updateAlertsBadge();

    const renderers = {
      dashboard: renderDashboard,
      clientes: renderClientes,
      reservas: renderReservas,
      cotizaciones: renderCotizaciones,
      ordenes: renderOrdenes,
      tecnicos: renderTecnicos,
      inventario: renderInventario,
      certificados: renderCertificados,
      pagos: renderPagos,
      recurrentes: renderRecurrentes,
      reportes: renderReportes,
      mvp: renderMvp,
      ayuda: renderAyuda,
      configuracion: renderConfiguracion,
      perfil: renderMiPerfil
    };

    (renderers[modKey] || renderDashboard)();
    $("sidebar").classList.remove("open");
  }

  function goBack() {
    if (navHistory.length > 0) {
      const prev = navHistory.pop();
      navigateTo(prev, false);
    } else {
      const defaultMod = getUserPerm().modules[0] || "perfil";
      navigateTo(defaultMod, false);
    }
  }

  function renderRestrictedView(attemptedMod) {
    $("pageTitle").textContent = "Acceso Restringido";
    $("pageSubtitle").textContent = "Protección por perfil de usuario";
    $("mainContent").innerHTML = `
      <div class="card">
        <div class="alert-box alert-danger">
          <strong>Acceso denegado:</strong> Tu perfil actual (<strong>${currentUser.rol}</strong>) no tiene autorización para ingresar al módulo <em>${MODULE_META[attemptedMod]?.title || attemptedMod}</em>.
        </div>
        <p class="muted" style="margin-bottom:14px;">Cada usuario solo puede operar dentro de las funciones autorizadas para su cargo y administrar exclusivamente su propia cuenta en <strong>Mi Perfil</strong>.</p>
        <button class="btn btn-back" onclick="window.__pzGoBack()">← Regresar</button>
      </div>
    `;
  }

  function renderSidebar() {
    const allowed = getUserPerm().modules;
    $("sidebarUserName").textContent = currentUser.nombre;
    $("sidebarUserRole").textContent = currentUser.rol;
    $("sidebarAvatar").textContent = currentUser.nombre.slice(0, 2).toUpperCase();

    $("sidebarNav").innerHTML = allowed.map((key) => {
      const m = MODULE_META[key];
      const active = key === currentModule ? "active" : "";
      return `<button class="nav-item ${active}" data-mod="${key}"><span>${m.icon} ${m.title}</span></button>`;
    }).join("");

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo(btn.dataset.mod));
    });
  }

  // ==========================================================================
  // MÓDULO 1: PANEL DE CONTROL (DASHBOARD)
  // ==========================================================================
  function renderDashboard() {
    const totalClientes = state.clientes.length;
    const mesActual = todayStr().slice(0, 7);
    const nuevosMes = state.clientes.filter((c) => (c.fechaRegistro || "").startsWith(mesActual)).length;
    const prog = state.reservas.length;
    const pend = state.reservas.filter((r) => ["Solicitud recibida", "Pendiente de cotización", "Pendiente de confirmación"].includes(r.estado)).length;
    const conf = state.reservas.filter((r) => r.estado === "Confirmada").length;
    const ejec = state.reservas.filter((r) => r.estado === "En ejecución").length;
    const comp = state.reservas.filter((r) => r.estado === "Completada").length;
    const canc = state.reservas.filter((r) => r.estado === "Cancelada").length;

    let ingresosMes = 0;
    let cuentasCobrar = 0;
    state.pagos.forEach((p) => {
      const cobrado = (p.abonos || []).reduce((s, a) => s + Number(a.monto || 0), 0);
      ingresosMes += cobrado;
      cuentasCobrar += Math.max(0, Number(p.importeTotal || 0) - cobrado);
    });

    const cotPend = state.cotizaciones.filter((c) => ["Borrador", "Enviada"].includes(c.estado)).length;

    // Agrupaciones para gráficos
    const byTipo = {};
    const bySector = {};
    const byEstado = {};
    state.reservas.forEach((r) => {
      byTipo[r.servicio] = (byTipo[r.servicio] || 0) + 1;
      byEstado[r.estado] = (byEstado[r.estado] || 0) + 1;
      const cli = state.clientes.find((c) => c.id === r.clienteId);
      const sec = cli ? cli.sector : "Otros";
      bySector[sec] = (bySector[sec] || 0) + 1;
    });

    const renderBars = (obj) => {
      const entries = Object.entries(obj);
      if (!entries.length) return `<p class="muted">Sin registros aún.</p>`;
      const max = Math.max(...entries.map((e) => e[1]), 1);
      return `<div class="bar-chart">` + entries.map(([k, v]) => `
        <div class="bar-row">
          <span title="${k}">${k.length > 22 ? k.slice(0, 22) + "…" : k}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.round((v / max) * 100)}%"></div></div>
          <strong>${v}</strong>
        </div>
      `).join("") + `</div>`;
    };

    const recurrentesClientesCount = new Set(state.recurrentes.map((r) => r.clienteId)).size;

    $("mainContent").innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card dark"><div class="kpi-label">Clientes Registrados</div><div class="kpi-value">${totalClientes}</div><div class="kpi-sub">Nuevos este mes: ${nuevosMes}</div></div>
        <div class="kpi-card"><div class="kpi-label">Servicios Programados</div><div class="kpi-value">${prog}</div><div class="kpi-sub">Confirmados: ${conf} · En ejecución: ${ejec}</div></div>
        <div class="kpi-card warn"><div class="kpi-label">Servicios Pendientes</div><div class="kpi-value">${pend}</div><div class="kpi-sub">Por cotizar o confirmar</div></div>
        <div class="kpi-card teal"><div class="kpi-label">Servicios Completados</div><div class="kpi-value">${comp}</div><div class="kpi-sub">Cancelados: ${canc}</div></div>
        <div class="kpi-card teal"><div class="kpi-label">Ingresos Cobrados</div><div class="kpi-value">${fmtMoney(ingresosMes)}</div><div class="kpi-sub">Dinero efectivamente recibido</div></div>
        <div class="kpi-card danger"><div class="kpi-label">Cuentas por Cobrar</div><div class="kpi-value">${fmtMoney(cuentasCobrar)}</div><div class="kpi-sub">Saldos pendientes de pago</div></div>
        <div class="kpi-card"><div class="kpi-label">Cotizaciones Pendientes</div><div class="kpi-value">${cotPend}</div><div class="kpi-sub">Borrador o enviadas</div></div>
        <div class="kpi-card dark"><div class="kpi-label">Clientes Recurrentes</div><div class="kpi-value">${recurrentesClientesCount}</div><div class="kpi-sub">Nuevos vs Recurrentes: ${nuevosMes} / ${recurrentesClientesCount}</div></div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h3>Servicios por Tipo</h3></div>
          ${renderBars(byTipo)}
        </div>
        <div class="card">
          <div class="card-header"><h3>Servicios por Sector Económico</h3></div>
          ${renderBars(bySector)}
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h3>Servicios por Estado</h3></div>
          ${renderBars(byEstado)}
        </div>
        <div class="card">
          <div class="card-header"><h3>Ventas Cobradas vs Por Cobrar (S/)</h3></div>
          ${renderBars({ "Ingresos Cobrados (S/)": Math.round(ingresosMes), "Cuentas por Cobrar (S/)": Math.round(cuentasCobrar) })}
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3>Próximos Servicios Programados</h3>
            <button class="btn btn-sm btn-primary" onclick="window.__pzNav('reservas')">Ir a Reservas</button>
          </div>
          <div class="table-responsive">
            <table>
              <thead><tr><th>Código</th><th>Cliente / Sede</th><th>Fecha y Hora</th><th>Estado</th></tr></thead>
              <tbody>
                ${state.reservas.slice(0, 5).map((r) => `
                  <tr>
                    <td><strong>${r.id}</strong></td>
                    <td>${getClienteName(r.clienteId)}<br><small class="muted">${getSedeName(r.clienteId, r.sedeId)}</small></td>
                    <td>${r.fecha} · ${r.horaInicio}</td>
                    <td><span class="badge badge-info">${r.estado}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3>Clientes Próximos a Siguiente Servicio</h3>
            <button class="btn btn-sm btn-teal" onclick="window.__pzNav('recurrentes')">Ver Recurrencia</button>
          </div>
          <div class="table-responsive">
            <table>
              <thead><tr><th>Cliente</th><th>Servicio</th><th>Frecuencia</th><th>Próxima Fecha</th></tr></thead>
              <tbody>
                ${state.recurrentes.map((rec) => `
                  <tr>
                    <td><strong>${getClienteName(rec.clienteId)}</strong></td>
                    <td>${rec.servicio}</td>
                    <td>${rec.frecuencia}</td>
                    <td><span class="badge badge-warning">${rec.proximaFecha}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // MÓDULO 2: GESTIÓN DE CLIENTES Y SEDES
  // ==========================================================================
  function renderClientes() {
    $("mainContent").innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3>Registrar / Editar Cliente</h3>
          <span class="muted">Completa los campos obligatorios (*) y luego agrega una o más sedes.</span>
        </div>
        <form id="clienteForm" class="form-grid">
          <input type="hidden" id="cliEditId" />
          <div class="form-group">
            <label>Tipo de cliente *</label>
            <select id="cliTipo" required>
              <option value="Empresa">Empresa</option>
              <option value="Persona natural">Persona natural</option>
            </select>
          </div>
          <div class="form-group">
            <label>RUC o DNI *</label>
            <input type="text" id="cliDoc" required placeholder="Ej. 20601234561" />
          </div>
          <div class="form-group">
            <label>Razón social o nombre completo *</label>
            <input type="text" id="cliRazon" required placeholder="Razón social oficial" />
          </div>
          <div class="form-group">
            <label>Nombre comercial *</label>
            <input type="text" id="cliComercial" required placeholder="Nombre comercial" />
          </div>
          <div class="form-group">
            <label>Sector económico *</label>
            <select id="cliSector" required>
              <option value="Plantas empacadoras y agroindustria">Plantas empacadoras y agroindustria</option>
              <option value="Hospitales, clínicas y centros médicos">Hospitales, clínicas y centros médicos</option>
              <option value="Hoteles">Hoteles</option>
              <option value="Restaurantes, cafeterías y pollerías">Restaurantes, cafeterías y pollerías</option>
              <option value="Almacenes y centros de distribución">Almacenes y centros de distribución</option>
              <option value="Supermercados y comercios">Supermercados y comercios</option>
              <option value="Oficinas y empresas de servicios generales">Oficinas y empresas de servicios generales</option>
            </select>
          </div>
          <div class="form-group">
            <label>Persona de contacto *</label>
            <input type="text" id="cliContacto" required placeholder="Nombre y apellido" />
          </div>
          <div class="form-group">
            <label>Cargo del contacto</label>
            <input type="text" id="cliCargo" placeholder="Ej. Jefe de Calidad / Administrador" />
          </div>
          <div class="form-group">
            <label>Teléfono *</label>
            <input type="text" id="cliTel" required placeholder="Ej. 944 376 566" />
          </div>
          <div class="form-group">
            <label>WhatsApp (con código 51)</label>
            <input type="text" id="cliWa" placeholder="Ej. 51944376566" />
          </div>
          <div class="form-group">
            <label>Correo electrónico</label>
            <input type="email" id="cliEmail" placeholder="contacto@empresa.pe" />
          </div>
          <div class="form-group">
            <label>Dirección fiscal *</label>
            <input type="text" id="cliDir" required placeholder="Dirección completa" />
          </div>
          <div class="form-group">
            <label>Departamento / Provincia / Distrito</label>
            <input type="text" id="cliUbigeo" placeholder="Lambayeque / Chiclayo / Chiclayo" />
          </div>
          <div class="form-group">
            <label>Estado</label>
            <select id="cliEstado">
              <option value="Activo">Activo</option>
              <option value="Inactivo">Inactivo</option>
            </select>
          </div>
          <div class="form-group full">
            <label>Observaciones</label>
            <input type="text" id="cliObs" placeholder="Requisitos sanitarios, horarios de acceso o notas comerciales" />
          </div>
          <div class="form-group full" style="flex-direction:row; gap:10px;">
            <button type="submit" class="btn btn-primary">Guardar Cliente</button>
            <button type="button" id="cliCancelEdit" class="btn btn-secondary hidden">Cancelar edición</button>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Directorio de Clientes y Sedes</h3>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <input type="text" id="cliSearch" placeholder="Buscar por nombre, RUC o sector..." style="width:240px;" />
            <select id="cliFilterEstado" style="width:140px;">
              <option value="">Todos los estados</option>
              <option value="Activo">Activos</option>
              <option value="Inactivo">Inactivos</option>
            </select>
          </div>
        </div>
        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>ID / Tipo</th>
                <th>Cliente / RUC</th>
                <th>Sector</th>
                <th>Contacto</th>
                <th>Sedes</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody id="clientesTableBody"></tbody>
          </table>
        </div>
      </div>
    `;

    const paintClientes = () => {
      const q = ($("cliSearch").value || "").toLowerCase();
      const est = $("cliFilterEstado").value;
      const list = state.clientes.filter((c) => {
        const matchQ = !q || [c.razonSocial, c.nombreComercial, c.documento, c.sector, c.contacto].join(" ").toLowerCase().includes(q);
        const matchE = !est || c.estado === est;
        return matchQ && matchE;
      });

      $("clientesTableBody").innerHTML = list.map((c) => `
        <tr>
          <td><strong>${c.id}</strong><br><span class="badge ${c.origen === "DEMO" ? "badge-demo" : "badge-real"}">${c.origen || "REAL"}</span></td>
          <td><strong>${c.nombreComercial}</strong><br><small class="muted">${c.razonSocial} · ${c.documento}</small></td>
          <td>${c.sector}</td>
          <td>${c.contacto}<br><small class="muted">${c.telefono}</small></td>
          <td><strong>${(c.sedes || []).length}</strong> sede(s)<br><button class="btn btn-sm btn-teal" onclick="window.__pzManageSedes('${c.id}')">+ Sedes</button></td>
          <td><span class="badge ${c.estado === "Activo" ? "badge-success" : "badge-dark"}">${c.estado}</span></td>
          <td style="white-space:nowrap;">
            <button class="btn btn-sm btn-secondary" onclick="window.__pzViewCliente('${c.id}')">Historial</button>
            <button class="btn btn-sm btn-primary" onclick="window.__pzEditCliente('${c.id}')">Editar</button>
            ${getUserPerm().canDelete ? `<button class="btn btn-sm btn-danger-outline" onclick="window.__pzDelCliente('${c.id}')">Eliminar</button>` : ""}
          </td>
        </tr>
      `).join("") || `<tr><td colspan="7" class="muted">No se encontraron clientes con ese filtro.</td></tr>`;
    };

    paintClientes();
    $("cliSearch").addEventListener("input", paintClientes);
    $("cliFilterEstado").addEventListener("change", paintClientes);

    $("cliCancelEdit").addEventListener("click", () => {
      $("clienteForm").reset();
      $("cliEditId").value = "";
      $("cliCancelEdit").classList.add("hidden");
    });

    $("clienteForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const editId = $("cliEditId").value;
      const payload = {
        tipo: $("cliTipo").value,
        documento: $("cliDoc").value.trim(),
        razonSocial: $("cliRazon").value.trim(),
        nombreComercial: $("cliComercial").value.trim(),
        sector: $("cliSector").value,
        contacto: $("cliContacto").value.trim(),
        cargo: $("cliCargo").value.trim(),
        telefono: $("cliTel").value.trim(),
        whatsapp: $("cliWa").value.trim(),
        email: $("cliEmail").value.trim(),
        direccionFiscal: $("cliDir").value.trim(),
        ubigeo: $("cliUbigeo").value.trim(),
        estado: $("cliEstado").value,
        observaciones: $("cliObs").value.trim()
      };

      if (editId) {
        const idx = state.clientes.findIndex((c) => c.id === editId);
        if (idx >= 0) {
          state.clientes[idx] = { ...state.clientes[idx], ...payload };
          state.clientes[idx].historial.unshift(`${new Date().toLocaleString("es-PE")}: Ficha actualizada por ${currentUser.nombre}`);
          addAudit(`Cliente ${editId} actualizado`);
        }
      } else {
        const newId = "CLI-" + String(state.clientes.length + 1).padStart(3, "0");
        state.clientes.unshift({
          id: newId,
          origen: "REAL",
          ...payload,
          fechaRegistro: todayStr(),
          sedes: [
            {
              id: "SED-" + Date.now().toString().slice(-4),
              nombre: "Sede Principal - " + payload.nombreComercial,
              direccion: payload.direccionFiscal,
              ubicacion: payload.ubigeo || "Norte del Perú",
              responsable: payload.contacto,
              telefono: payload.telefono,
              tipo: payload.sector,
              horario: "Horario comercial",
              observaciones: "Sede creada automáticamente"
            }
          ],
          historial: [`${new Date().toLocaleString("es-PE")}: Cliente registrado por ${currentUser.nombre}`]
        });
        addAudit(`Nuevo cliente creado: ${newId} (${payload.nombreComercial})`);
      }
      saveState(state);
      $("clienteForm").reset();
      $("cliEditId").value = "";
      $("cliCancelEdit").classList.add("hidden");
      paintClientes();
    });

    window.__pzEditCliente = (id) => {
      const c = state.clientes.find((x) => x.id === id);
      if (!c) return;
      $("cliEditId").value = c.id;
      $("cliTipo").value = c.tipo;
      $("cliDoc").value = c.documento;
      $("cliRazon").value = c.razonSocial;
      $("cliComercial").value = c.nombreComercial;
      $("cliSector").value = c.sector;
      $("cliContacto").value = c.contacto;
      $("cliCargo").value = c.cargo || "";
      $("cliTel").value = c.telefono;
      $("cliWa").value = c.whatsapp || "";
      $("cliEmail").value = c.email || "";
      $("cliDir").value = c.direccionFiscal;
      $("cliUbigeo").value = c.ubigeo || "";
      $("cliEstado").value = c.estado;
      $("cliObs").value = c.observaciones || "";
      $("cliCancelEdit").classList.remove("hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    window.__pzDelCliente = (id) => {
      if (!confirm("¿Estás seguro de eliminar este cliente? Esta acción no se puede deshacer.")) return;
      state.clientes = state.clientes.filter((c) => c.id !== id);
      addAudit(`Cliente ${id} eliminado por ${currentUser.nombre}`);
      saveState(state);
      paintClientes();
    };

    window.__pzManageSedes = (clienteId) => {
      const cli = state.clientes.find((c) => c.id === clienteId);
      if (!cli) return;
      const renderSedesModal = () => {
        openModal(`Sedes de ${cli.nombreComercial}`, `
          <form id="sedeModalForm" class="form-grid" style="margin-bottom:16px;">
            <div class="form-group"><label>Nombre de la sede *</label><input id="sedNombre" required placeholder="Ej. Planta Empacadora / Local Centro" /></div>
            <div class="form-group"><label>Dirección *</label><input id="sedDir" required placeholder="Dirección exacta" /></div>
            <div class="form-group"><label>Ubicación / Distrito</label><input id="sedUbic" placeholder="Ej. Olmos / Chiclayo" /></div>
            <div class="form-group"><label>Responsable</label><input id="sedResp" placeholder="Encargado de sede" /></div>
            <div class="form-group"><label>Teléfono</label><input id="sedTel" placeholder="Teléfono directo" /></div>
            <div class="form-group"><label>Tipo de establecimiento</label><input id="sedTipo" placeholder="Planta, almacén, restaurante..." /></div>
            <div class="form-group"><label>Horarios de atención</label><input id="sedHor" placeholder="Ej. L-S 08:00 - 18:00" /></div>
            <div class="form-group"><label>Características / Observaciones</label><input id="sedObs" placeholder="Notas técnicas del lugar" /></div>
            <div class="form-group full"><button type="submit" class="btn btn-primary">Agregar Sede</button></div>
          </form>
          <div class="table-responsive">
            <table>
              <thead><tr><th>Sede</th><th>Dirección</th><th>Responsable</th><th>Horario</th></tr></thead>
              <tbody>
                ${(cli.sedes || []).map((s) => `
                  <tr>
                    <td><strong>${s.nombre}</strong><br><small class="muted">${s.tipo}</small></td>
                    <td>${s.direccion} (${s.ubicacion})</td>
                    <td>${s.responsable}<br><small class="muted">${s.telefono}</small></td>
                    <td>${s.horario}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `);

        $("sedeModalForm").addEventListener("submit", (e) => {
          e.preventDefault();
          cli.sedes = cli.sedes || [];
          cli.sedes.push({
            id: "SED-" + Date.now().toString().slice(-4),
            nombre: $("sedNombre").value.trim(),
            direccion: $("sedDir").value.trim(),
            ubicacion: $("sedUbic").value.trim(),
            responsable: $("sedResp").value.trim(),
            telefono: $("sedTel").value.trim(),
            tipo: $("sedTipo").value.trim(),
            horario: $("sedHor").value.trim(),
            observaciones: $("sedObs").value.trim()
          });
          cli.historial.unshift(`${new Date().toLocaleString("es-PE")}: Nueva sede agregada (${$("sedNombre").value.trim()})`);
          saveState(state);
          paintClientes();
          renderSedesModal();
        });
      };
      renderSedesModal();
    };

    window.__pzViewCliente = (clienteId) => {
      const cli = state.clientes.find((c) => c.id === clienteId);
      if (!cli) return;
      const resList = state.reservas.filter((r) => r.clienteId === clienteId);
      const cotList = state.cotizaciones.filter((c) => c.clienteId === clienteId);
      const certList = state.certificados.filter((c) => c.clienteId === clienteId);
      const pagList = state.pagos.filter((p) => p.clienteId === clienteId);

      openModal(`Expediente Integral — ${cli.nombreComercial}`, `
        <p><strong>Razón Social:</strong> ${cli.razonSocial} | <strong>RUC/DNI:</strong> ${cli.documento}</p>
        <p><strong>Contacto:</strong> ${cli.contacto} (${cli.cargo || "-"}) · Tel: ${cli.telefono}</p>
        <hr style="margin:12px 0; border-color:var(--pz-border);" />
        <h4>Servicios / Reservas (${resList.length})</h4>
        <ul style="margin:6px 0 12px 18px;">${resList.map((r) => `<li>${r.id} — ${r.servicio} (${r.fecha}) — <strong>${r.estado}</strong></li>`).join("") || "<li>Sin servicios</li>"}</ul>
        <h4>Cotizaciones (${cotList.length})</h4>
        <ul style="margin:6px 0 12px 18px;">${cotList.map((c) => `<li>${c.id} — ${fmtMoney(c.total)} — <strong>${c.estado}</strong></li>`).join("") || "<li>Sin cotizaciones</li>"}</ul>
        <h4>Certificados e Informes (${certList.length})</h4>
        <ul style="margin:6px 0 12px 18px;">${certList.map((c) => `<li>${c.id} — ${c.tipoDocumento} (${c.fechaEmision})</li>`).join("") || "<li>Sin documentos</li>"}</ul>
        <h4>Pagos (${pagList.length})</h4>
        <ul style="margin:6px 0 12px 18px;">${pagList.map((p) => `<li>${p.id} — Total: ${fmtMoney(p.importeTotal)} — <strong>${p.estado}</strong></li>`).join("") || "<li>Sin registros financieros</li>"}</ul>
        <h4>Bitácora de Cambios</h4>
        <ul style="margin:6px 0 0 18px; font-size:12px; color:var(--pz-muted);">${(cli.historial || []).map((h) => `<li>${h}</li>`).join("")}</ul>
      `);
    };
  }

  // ==========================================================================
  // MÓDULO 3: GESTIÓN DE SERVICIOS Y RESERVAS + CALENDARIO
  // ==========================================================================
  function renderReservas() {
    const isTechOnly = currentUser.rol === "Técnico";
    const visibleReservas = isTechOnly
      ? state.reservas.filter((r) => getTecnicoName(r.tecnicoId).toLowerCase().includes("carlos") || r.tecnicoId === "TEC-01")
      : state.reservas;

    $("mainContent").innerHTML = `
      ${!isTechOnly ? `
      <div class="card">
        <div class="card-header">
          <h3>Nueva Reserva / Programación de Servicio</h3>
          <span class="muted">El sistema verifica automáticamente si el técnico tiene cruce de horario.</span>
        </div>
        <form id="reservaForm" class="form-grid">
          <input type="hidden" id="resEditId" />
          <div class="form-group">
            <label>Cliente *</label>
            <select id="resCliente" required>
              ${state.clientes.map((c) => `<option value="${c.id}">${c.nombreComercial} (${c.documento})</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Sede *</label>
            <select id="resSede" required></select>
          </div>
          <div class="form-group">
            <label>Tipo de servicio *</label>
            <select id="resServicio" required>
              <option value="Desinsectación y fumigación">Desinsectación y fumigación</option>
              <option value="Desratización y control de roedores">Desratización y control de roedores</option>
              <option value="Desinfección de ambientes">Desinfección de ambientes</option>
              <option value="Control integrado de plagas">Control integrado de plagas</option>
              <option value="Inspecciones y monitoreo de plagas">Inspecciones y monitoreo de plagas</option>
              <option value="Limpieza y desinfección de reservorios">Limpieza y desinfección de reservorios</option>
              <option value="Asesoría en inocuidad alimentaria">Asesoría en inocuidad alimentaria</option>
              <option value="Asesoría para certificaciones sanitarias">Asesoría para certificaciones sanitarias</option>
            </select>
          </div>
          <div class="form-group">
            <label>Fecha *</label>
            <input type="date" id="resFecha" required value="${todayStr()}" />
          </div>
          <div class="form-group">
            <label>Hora de inicio *</label>
            <input type="time" id="resHoraIni" required value="09:00" />
          </div>
          <div class="form-group">
            <label>Hora estimada fin *</label>
            <input type="time" id="resHoraFin" required value="11:00" />
          </div>
          <div class="form-group">
            <label>Dirección del servicio *</label>
            <input type="text" id="resDireccion" required />
          </div>
          <div class="form-group">
            <label>Responsable del cliente</label>
            <input type="text" id="resResponsable" />
          </div>
          <div class="form-group">
            <label>Técnico asignado *</label>
            <select id="resTecnico" required>
              ${state.tecnicos.map((t) => `<option value="${t.id}">${t.nombre}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Importe cotizado (S/)</label>
            <input type="number" step="0.01" id="resImporte" value="250" />
          </div>
          <div class="form-group">
            <label>Estado de la reserva *</label>
            <select id="resEstado" required>
              ${RESERVA_ESTADOS.map((e) => `<option value="${e}">${e}</option>`).join("")}
            </select>
          </div>
          <div class="form-group full">
            <label>Observaciones / Motivo de reprogramación</label>
            <input type="text" id="resObs" placeholder="Detalles técnicos o notas de horario" />
          </div>
          <div id="resConflictAlert" class="form-group full hidden"></div>
          <div class="form-group full" style="flex-direction:row; gap:10px;">
            <button type="submit" class="btn btn-primary">Guardar Reserva</button>
            <button type="button" id="resCancelEdit" class="btn btn-secondary hidden">Cancelar</button>
          </div>
        </form>
      </div>
      ` : `<div class="alert-box alert-info">Vista operativa de <strong>Técnico</strong>: aquí visualizas tus servicios asignados y puedes iniciar su Orden de Servicio.</div>`}

      <div class="card">
        <div class="card-header">
          <h3>Calendario de Programación</h3>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <input type="date" id="calRefDate" value="${selectedDateFilter}" style="width:150px;" />
            <button class="btn btn-sm ${calendarViewMode === "day" ? "btn-primary" : "btn-secondary"}" onclick="window.__pzSetCalView('day')">Día</button>
            <button class="btn btn-sm ${calendarViewMode === "week" ? "btn-primary" : "btn-secondary"}" onclick="window.__pzSetCalView('week')">Semana</button>
            <button class="btn btn-sm ${calendarViewMode === "month" ? "btn-primary" : "btn-secondary"}" onclick="window.__pzSetCalView('month')">Mes</button>
          </div>
        </div>
        <div id="calendarContainer"></div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Listado de Reservas</h3>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <select id="filterResTec" style="width:180px;">
              <option value="">Todos los técnicos</option>
              ${state.tecnicos.map((t) => `<option value="${t.id}">${t.nombre}</option>`).join("")}
            </select>
            <select id="filterResEstado" style="width:180px;">
              <option value="">Todos los estados</option>
              ${RESERVA_ESTADOS.map((e) => `<option value="${e}">${e}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Cliente / Sede</th>
                <th>Servicio</th>
                <th>Fecha y Horario</th>
                <th>Técnico</th>
                <th>Importe</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody id="reservasTableBody"></tbody>
          </table>
        </div>
      </div>
    `;

    const syncSedesSelect = () => {
      if (!$("resCliente")) return;
      const cli = state.clientes.find((c) => c.id === $("resCliente").value);
      const sedes = cli ? cli.sedes || [] : [];
      $("resSede").innerHTML = sedes.map((s) => `<option value="${s.id}">${s.nombre}</option>`).join("");
      if (sedes[0]) {
        $("resDireccion").value = sedes[0].direccion;
        $("resResponsable").value = sedes[0].responsable || cli.contacto;
      }
    };

    if ($("resCliente")) {
      syncSedesSelect();
      $("resCliente").addEventListener("change", syncSedesSelect);
      $("resSede").addEventListener("change", () => {
        const cli = state.clientes.find((c) => c.id === $("resCliente").value);
        const s = (cli?.sedes || []).find((x) => x.id === $("resSede").value);
        if (s) {
          $("resDireccion").value = s.direccion;
          $("resResponsable").value = s.responsable;
        }
      });

      $("reservaForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const editId = $("resEditId").value;
        const fecha = $("resFecha").value;
        const hIni = $("resHoraIni").value;
        const hFin = $("resHoraFin").value;
        const tecId = $("resTecnico").value;

        // Validación de cruce de horarios
        const clash = state.reservas.find((r) =>
          r.id !== editId &&
          r.estado !== "Cancelada" &&
          r.tecnicoId === tecId &&
          r.fecha === fecha &&
          !(hFin <= r.horaInicio || hIni >= r.horaFin)
        );

        if (clash) {
          $("resConflictAlert").classList.remove("hidden");
          $("resConflictAlert").innerHTML = `<div class="alert-box alert-danger"><strong>Cruce de horario detectado:</strong> El técnico ${getTecnicoName(tecId)} ya tiene asignada la reserva <strong>${clash.id}</strong> el ${clash.fecha} de ${clash.horaInicio} a ${clash.horaFin}. Ajusta el horario o asigna otro técnico.</div>`;
          return;
        }
        $("resConflictAlert").classList.add("hidden");

        const payload = {
          clienteId: $("resCliente").value,
          sedeId: $("resSede").value,
          servicio: $("resServicio").value,
          fecha,
          horaInicio: hIni,
          horaFin: hFin,
          direccion: $("resDireccion").value.trim(),
          responsableCliente: $("resResponsable").value.trim(),
          tecnicoId: tecId,
          importe: Number($("resImporte").value || 0),
          estado: $("resEstado").value,
          observaciones: $("resObs").value.trim()
        };

        if (editId) {
          const idx = state.reservas.findIndex((r) => r.id === editId);
          if (idx >= 0) {
            const prev = state.reservas[idx];
            const logMsg = prev.fecha !== payload.fecha || prev.horaInicio !== payload.horaInicio
              ? `Reprogramada de ${prev.fecha} ${prev.horaInicio} a ${payload.fecha} ${payload.horaInicio} (${payload.observaciones || "Sin nota"})`
              : `Actualizada a estado ${payload.estado}`;
            state.reservas[idx] = { ...prev, ...payload, historial: [`${new Date().toLocaleString("es-PE")}: ${logMsg}`, ...(prev.historial || [])] };
            addAudit(`Reserva ${editId} actualizada`);
          }
        } else {
          const newId = "RES-" + String(state.reservas.length + 1).padStart(4, "0");
          state.reservas.unshift({
            id: newId,
            origen: "REAL",
            ...payload,
            historial: [`${new Date().toLocaleString("es-PE")}: Reserva creada por ${currentUser.nombre}`]
          });
          addAudit(`Nueva reserva creada: ${newId}`);
        }

        saveState(state);
        renderReservas();
      });
    }

    const paintReservasList = () => {
      const fTec = $("filterResTec").value;
      const fEst = $("filterResEstado").value;
      const rows = visibleReservas.filter((r) => (!fTec || r.tecnicoId === fTec) && (!fEst || r.estado === fEst));

      $("reservasTableBody").innerHTML = rows.map((r) => `
        <tr>
          <td><strong>${r.id}</strong></td>
          <td><strong>${getClienteName(r.clienteId)}</strong><br><small class="muted">${getSedeName(r.clienteId, r.sedeId)}</small></td>
          <td>${r.servicio}</td>
          <td>${r.fecha}<br><small class="muted">${r.horaInicio} - ${r.horaFin}</small></td>
          <td>${getTecnicoName(r.tecnicoId)}</td>
          <td>${fmtMoney(r.importe)}</td>
          <td><span class="badge ${r.estado === "Completada" ? "badge-success" : r.estado === "Cancelada" ? "badge-danger" : "badge-info"}">${r.estado}</span></td>
          <td style="white-space:nowrap;">
            ${!isTechOnly ? `<button class="btn btn-sm btn-primary" onclick="window.__pzEditReserva('${r.id}')">Editar</button>` : ""}
            <button class="btn btn-sm btn-teal" onclick="window.__pzGenOrdenFromReserva('${r.id}')">Orden Servicio</button>
            <button class="btn btn-sm btn-secondary" onclick="window.__pzWaReserva('${r.id}')">WhatsApp</button>
          </td>
        </tr>
      `).join("") || `<tr><td colspan="8" class="muted">No hay reservas para mostrar.</td></tr>`;
    };

    const paintCalendar = () => {
      const ref = $("calRefDate").value || todayStr();
      selectedDateFilter = ref;
      if (calendarViewMode === "day") {
        const dayItems = visibleReservas.filter((r) => r.fecha === ref);
        $("calendarContainer").innerHTML = `
          <p style="margin-bottom:10px;"><strong>Agenda del día ${ref}:</strong> (${dayItems.length} servicio(s))</p>
          ${dayItems.map((r) => `
            <div class="alert-box alert-info" style="display:flex; justify-content:space-between; align-items:center;">
              <div><strong>${r.horaInicio} - ${r.horaFin}</strong> · ${r.id} — ${getClienteName(r.clienteId)} (${r.servicio}) · Técnico: ${getTecnicoName(r.tecnicoId)}</div>
              <span class="badge badge-dark">${r.estado}</span>
            </div>
          `).join("") || `<p class="muted">No hay servicios programados para esta fecha.</p>`}
        `;
      } else if (calendarViewMode === "week") {
        const base = new Date(ref + "T00:00:00");
        const days = [];
        for (let i = 0; i < 7; i++) {
          const d = new Date(base);
          d.setDate(base.getDate() + i);
          days.push(d.toISOString().slice(0, 10));
        }
        $("calendarContainer").innerHTML = `
          <div class="calendar-grid">
            ${days.map((dStr) => {
              const items = visibleReservas.filter((r) => r.fecha === dStr);
              return `<div class="cal-cell">
                <div class="cal-date-num">${dStr}</div>
                ${items.map((r) => `<div class="cal-event" onclick="window.__pzGenOrdenFromReserva('${r.id}')">${r.horaInicio} ${r.id} · ${getClienteName(r.clienteId).slice(0, 14)}</div>`).join("")}
              </div>`;
            }).join("")}
          </div>
        `;
      } else {
        const [yr, mo] = ref.split("-").map(Number);
        const firstDay = new Date(yr, mo - 1, 1).getDay();
        const daysInMonth = new Date(yr, mo, 0).getDate();
        const headers = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
        let cells = headers.map((h) => `<div class="cal-day-header">${h}</div>`).join("");
        for (let i = 0; i < firstDay; i++) cells += `<div class="cal-cell empty"></div>`;
        for (let d = 1; d <= daysInMonth; d++) {
          const dStr = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          const items = visibleReservas.filter((r) => r.fecha === dStr);
          cells += `<div class="cal-cell">
            <div class="cal-date-num">${d}</div>
            ${items.map((r) => `<div class="cal-event" title="${r.servicio}">${r.horaInicio} ${r.id}</div>`).join("")}
          </div>`;
        }
        $("calendarContainer").innerHTML = `<div class="calendar-grid">${cells}</div>`;
      }
    };

    paintReservasList();
    paintCalendar();
    $("filterResTec").addEventListener("change", paintReservasList);
    $("filterResEstado").addEventListener("change", paintReservasList);
    $("calRefDate").addEventListener("change", paintCalendar);

    window.__pzSetCalView = (mode) => {
      calendarViewMode = mode;
      paintCalendar();
    };

    window.__pzEditReserva = (id) => {
      const r = state.reservas.find((x) => x.id === id);
      if (!r || !$("resEditId")) return;
      $("resEditId").value = r.id;
      $("resCliente").value = r.clienteId;
      syncSedesSelect();
      $("resSede").value = r.sedeId;
      $("resServicio").value = r.servicio;
      $("resFecha").value = r.fecha;
      $("resHoraIni").value = r.horaInicio;
      $("resHoraFin").value = r.horaFin;
      $("resDireccion").value = r.direccion;
      $("resResponsable").value = r.responsableCliente;
      $("resTecnico").value = r.tecnicoId;
      $("resImporte").value = r.importe;
      $("resEstado").value = r.estado;
      $("resObs").value = r.observaciones || "";
      $("resCancelEdit").classList.remove("hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    window.__pzWaReserva = (id) => {
      const r = state.reservas.find((x) => x.id === id);
      if (!r) return;
      const cli = state.clientes.find((c) => c.id === r.clienteId);
      const phone = (cli?.whatsapp || "51944376566").replace(/\D/g, "");
      const msg = encodeURIComponent(`Hola ${cli?.contacto || ""}, le saludamos de *PlagaZero*. Confirmamos su servicio *${r.id}* (${r.servicio}) para el día *${r.fecha}* a las *${r.horaInicio}* en ${r.direccion}. Contacto: ${state.company.telefono}.`);
      window.open(`https://wa.me/${phone}?text=${msg}`, "_blank");
    };

    window.__pzGenOrdenFromReserva = (resId) => {
      const r = state.reservas.find((x) => x.id === resId);
      if (!r) return;
      let existing = state.ordenes.find((o) => o.reservaId === resId);
      if (!existing) {
        const newOsId = "OS-" + String(state.ordenes.length + 1).padStart(4, "0");
        existing = {
          id: newOsId,
          origen: "REAL",
          reservaId: r.id,
          clienteId: r.clienteId,
          sedeId: r.sedeId,
          fecha: r.fecha,
          horario: `${r.horaInicio} - ${r.horaFin}`,
          servicio: r.servicio,
          responsableCliente: r.responsableCliente,
          tecnicoId: r.tecnicoId,
          objetivo: `Ejecución técnica de ${r.servicio}`,
          plagaIdentificada: "Por determinar en inspección",
          areasInspeccionadas: "Áreas internas y perimetrales",
          areasIntervenidas: "Puntos críticos identificados",
          metodoControl: "Manejo Integrado de Plagas (MIP)",
          tipoTratamiento: "Preventivo / Correctivo",
          equipos: "Pulverizadora / Nebulizadora ULV / EPP 3M",
          productoId: state.productos[0]?.id || "",
          dosisAplicada: "",
          cantidadUtilizada: 0,
          loteProducto: state.productos[0]?.lote || "",
          registroSanitario: state.productos[0]?.registro || "",
          observacionesTecnicas: r.observaciones || "",
          recomendaciones: "",
          horaInicioReal: r.horaInicio,
          horaFinReal: r.horaFin,
          actividades: "",
          evidenciaAntes: "",
          evidenciaDespues: "",
          incidencias: "Sin incidencias",
          firmaTecnico: getTecnicoName(r.tecnicoId),
          conformidadCliente: "",
          checklist: [
            { item: "Verificación de EPP completo (Respirador 3M, traje, guantes)", ok: false },
            { item: "Dosificación verificada antes de ingresar", ok: false },
            { item: "Protección de superficies y alimentos", ok: false },
            { item: "Conformidad firmada por el cliente", ok: false }
          ],
          estado: "En proceso"
        };
        state.ordenes.unshift(existing);
        saveState(state);
        addAudit(`Orden de servicio ${newOsId} generada desde reserva ${r.id}`);
      }
      navigateTo("ordenes");
    };
  }

  // ==========================================================================
  // MÓDULO 4: GESTIÓN COMERCIAL Y COTIZACIONES
  // ==========================================================================
  function renderCotizaciones() {
    let draftItems = [
      { servicio: "Control integrado de plagas", descripcion: "Inspección, monitoreo y control técnico MIP", areas: "Área operativa", cantidad: "1 servicio", precioUnitario: 250 }
    ];

    $("mainContent").innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3>Nueva Cotización Comercial</h3>
          <span class="muted">Agrega uno o varios servicios. Al aprobarse puede convertirse en Reserva u Orden de Servicio.</span>
        </div>
        <form id="cotForm" class="form-grid">
          <div class="form-group">
            <label>Cliente *</label>
            <select id="cotCliente" required>
              ${state.clientes.map((c) => `<option value="${c.id}">${c.nombreComercial} (${c.documento})</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Sede *</label>
            <select id="cotSede" required></select>
          </div>
          <div class="form-group">
            <label>Fecha de emisión *</label>
            <input type="date" id="cotFecha" value="${todayStr()}" required />
          </div>
          <div class="form-group">
            <label>Fecha de vencimiento *</label>
            <input type="date" id="cotVence" value="${todayStr()}" required />
          </div>
          <div class="form-group">
            <label>Descuento (S/)</label>
            <input type="number" step="0.01" id="cotDesc" value="0" />
          </div>
          <div class="form-group">
            <label>Aplicar IGV (${state.company.igvPorcentaje}%)</label>
            <select id="cotIgv">
              <option value="true">Sí, incluir IGV (${state.company.igvPorcentaje}%)</option>
              <option value="false">No incluir IGV (Exonerado / Referencial)</option>
            </select>
          </div>
          <div class="form-group">
            <label>Forma de pago</label>
            <input type="text" id="cotPago" value="${state.company.formaPagoDefecto}" />
          </div>
          <div class="form-group">
            <label>Condiciones comerciales</label>
            <input type="text" id="cotCond" value="${state.company.condicionesComerciales}" />
          </div>

          <div class="form-group full">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <label>Detalle de Servicios de la Cotización *</label>
              <button type="button" id="btnAddCotItem" class="btn btn-sm btn-teal">+ Agregar otro servicio</button>
            </div>
            <div id="cotItemsContainer"></div>
          </div>

          <div class="form-group full" style="flex-direction:row; gap:10px; align-items:center; justify-content:space-between; background:var(--pz-gray); padding:12px; border-radius:8px;">
            <div id="cotTotalsPreview"><strong>Total: S/ 0.00</strong></div>
            <div style="display:flex; gap:8px;">
              <button type="submit" data-status="Borrador" class="btn btn-secondary">Guardar Borrador</button>
              <button type="submit" data-status="Enviada" class="btn btn-primary">Guardar y Marcar Enviada</button>
            </div>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="card-header"><h3>Cotizaciones Registradas</h3></div>
        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>N° Cotización</th>
                <th>Fecha / Vence</th>
                <th>Cliente / RUC</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody id="cotTableBody"></tbody>
          </table>
        </div>
      </div>
    `;

    const syncCotSede = () => {
      const cli = state.clientes.find((c) => c.id === $("cotCliente").value);
      $("cotSede").innerHTML = (cli?.sedes || []).map((s) => `<option value="${s.id}">${s.nombre}</option>`).join("");
    };
    syncCotSede();
    $("cotCliente").addEventListener("change", syncCotSede);

    const calcTotals = () => {
      const subRaw = draftItems.reduce((s, it) => s + Number(it.precioUnitario || 0), 0);
      const desc = Number($("cotDesc").value || 0);
      const base = Math.max(0, subRaw - desc);
      const useIgv = $("cotIgv").value === "true";
      const rate = Number(state.company.igvPorcentaje || 18);
      const igv = useIgv ? base * (rate / 100) : 0;
      const total = base + igv;
      $("cotTotalsPreview").innerHTML = `Subtotal: <strong>${fmtMoney(base)}</strong> · IGV: <strong>${fmtMoney(igv)}</strong> · Total: <strong style="color:var(--pz-blue); font-size:15px;">${fmtMoney(total)}</strong>`;
      return { base, igv, total, rate, useIgv, desc };
    };

    const paintDraftItems = () => {
      $("cotItemsContainer").innerHTML = draftItems.map((it, idx) => `
        <div class="form-grid" style="border:1px solid var(--pz-border); padding:10px; border-radius:8px; margin-bottom:8px;">
          <div class="form-group"><label>Servicio</label><input value="${it.servicio}" onchange="window.__pzUpdCotItem(${idx},'servicio',this.value)" /></div>
          <div class="form-group"><label>Descripción</label><input value="${it.descripcion}" onchange="window.__pzUpdCotItem(${idx},'descripcion',this.value)" /></div>
          <div class="form-group"><label>Áreas / Metraje</label><input value="${it.areas}" onchange="window.__pzUpdCotItem(${idx},'areas',this.value)" /></div>
          <div class="form-group"><label>Precio (S/)</label><input type="number" step="0.01" value="${it.precioUnitario}" oninput="window.__pzUpdCotItem(${idx},'precioUnitario',this.value)" /></div>
        </div>
      `).join("");
      calcTotals();
    };

    window.__pzUpdCotItem = (idx, field, val) => {
      draftItems[idx][field] = field === "precioUnitario" ? Number(val || 0) : val;
      calcTotals();
    };

    $("btnAddCotItem").addEventListener("click", () => {
      draftItems.push({ servicio: "Desinfección de ambientes", descripcion: "Nebulización ULV", areas: "Ambientes internos", cantidad: "1", precioUnitario: 200 });
      paintDraftItems();
    });

    $("cotDesc").addEventListener("input", calcTotals);
    $("cotIgv").addEventListener("change", calcTotals);
    paintDraftItems();

    let submitStatus = "Enviada";
    document.querySelectorAll("#cotForm button[type='submit']").forEach((b) => {
      b.addEventListener("click", () => { submitStatus = b.dataset.status; });
    });

    $("cotForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const totals = calcTotals();
      const newId = "COT-" + String(state.cotizaciones.length + 1).padStart(4, "0");
      state.cotizaciones.unshift({
        id: newId,
        origen: "REAL",
        fechaEmision: $("cotFecha").value,
        fechaVencimiento: $("cotVence").value,
        clienteId: $("cotCliente").value,
        sedeId: $("cotSede").value,
        items: JSON.parse(JSON.stringify(draftItems)),
        descuento: totals.desc,
        aplicarIgv: totals.useIgv,
        igvRate: totals.rate,
        subtotal: totals.base,
        igvMonto: totals.igv,
        total: totals.total,
        condiciones: $("cotCond").value,
        formaPago: $("cotPago").value,
        observaciones: "",
        estado: submitStatus
      });
      addAudit(`Cotización ${newId} registrada (${submitStatus})`);
      saveState(state);
      renderCotizaciones();
    });

    $("cotTableBody").innerHTML = state.cotizaciones.map((c) => {
      const cli = state.clientes.find((x) => x.id === c.clienteId);
      return `
        <tr>
          <td><strong>${c.id}</strong></td>
          <td>${c.fechaEmision}<br><small class="muted">Vence: ${c.fechaVencimiento}</small></td>
          <td><strong>${getClienteName(c.clienteId)}</strong><br><small class="muted">RUC/DNI: ${cli?.documento || "-"}</small></td>
          <td><strong>${fmtMoney(c.total)}</strong></td>
          <td><span class="badge ${c.estado === "Aprobada" ? "badge-success" : c.estado === "Rechazada" ? "badge-danger" : "badge-warning"}">${c.estado}</span></td>
          <td style="white-space:nowrap;">
            <button class="btn btn-sm btn-secondary" onclick="window.__pzPreviewCot('${c.id}')">Ver / PDF</button>
            ${c.estado !== "Aprobada" ? `<button class="btn btn-sm btn-teal" onclick="window.__pzApproveCot('${c.id}')">Aprobar</button>` : `<button class="btn btn-sm btn-primary" onclick="window.__pzCotToReserva('${c.id}')">Crear Reserva</button>`}
          </td>
        </tr>
      `;
    }).join("");

    window.__pzApproveCot = (id) => {
      const c = state.cotizaciones.find((x) => x.id === id);
      if (!c) return;
      c.estado = "Aprobada";
      addAudit(`Cotización ${id} aprobada`);
      saveState(state);
      renderCotizaciones();
    };

    window.__pzCotToReserva = (id) => {
      const c = state.cotizaciones.find((x) => x.id === id);
      if (!c) return;
      const cli = state.clientes.find((x) => x.id === c.clienteId);
      const sede = (cli?.sedes || []).find((s) => s.id === c.sedeId);
      const newResId = "RES-" + String(state.reservas.length + 1).padStart(4, "0");
      state.reservas.unshift({
        id: newResId,
        origen: "REAL",
        clienteId: c.clienteId,
        sedeId: c.sedeId,
        servicio: c.items[0]?.servicio || "Control integrado de plagas",
        fecha: todayStr(),
        horaInicio: "09:00",
        horaFin: "11:00",
        direccion: sede?.direccion || cli?.direccionFiscal || "",
        responsableCliente: sede?.responsable || cli?.contacto || "",
        tecnicoId: state.tecnicos[0]?.id || "TEC-01",
        importe: c.total,
        estado: "Confirmada",
        observaciones: `Generada desde cotización aprobada ${c.id}`,
        historial: [`${new Date().toLocaleString("es-PE")}: Reserva generada desde ${c.id}`]
      });
      // Crear cuenta por cobrar vinculada si no existe
      state.pagos.unshift({
        id: "PAG-" + String(state.pagos.length + 1).padStart(4, "0"),
        clienteId: c.clienteId,
        cotizacionId: c.id,
        ordenId: newResId,
        importeTotal: c.total,
        abonos: [],
        fechaVencimiento: c.fechaVencimiento,
        estado: "Pendiente"
      });
      addAudit(`Reserva ${newResId} y cuenta por cobrar creadas desde ${c.id}`);
      saveState(state);
      navigateTo("reservas");
    };

    window.__pzPreviewCot = (id) => {
      const c = state.cotizaciones.find((x) => x.id === id);
      if (!c) return;
      const cli = state.clientes.find((x) => x.id === c.clienteId);
      openModal(`Cotización ${c.id} — Formato Imprimible / PDF`, `
        <div id="printableCot">
          <div style="display:flex; justify-content:space-between; border-bottom:2px solid var(--pz-dark); padding-bottom:10px; margin-bottom:14px;">
            <div>
              <h2 style="color:var(--pz-dark);">${state.company.nombreComercial}</h2>
              <p class="muted">${state.company.razonSocial || "Razón Social Editable"} ${state.company.ruc ? "· RUC: " + state.company.ruc : ""}</p>
              <p class="muted">Tel: ${state.company.telefono} · ${state.company.direccion}</p>
            </div>
            <div style="text-align:right;">
              <strong>COTIZACIÓN N° ${c.id}</strong>
              <p>Emisión: ${c.fechaEmision}</p>
              <p>Válida hasta: ${c.fechaVencimiento}</p>
            </div>
          </div>
          <p><strong>Cliente:</strong> ${cli?.razonSocial || "-"} | <strong>RUC/DNI:</strong> ${cli?.documento || "-"}</p>
          <p><strong>Sede:</strong> ${getSedeName(c.clienteId, c.sedeId)}</p>
          <table style="margin:14px 0;">
            <thead><tr><th>Servicio</th><th>Descripción</th><th>Área</th><th>Importe</th></tr></thead>
            <tbody>
              ${c.items.map((it) => `<tr><td>${it.servicio}</td><td>${it.descripcion}</td><td>${it.areas}</td><td>${fmtMoney(it.precioUnitario)}</td></tr>`).join("")}
            </tbody>
          </table>
          <div style="text-align:right;">
            <p>Subtotal: <strong>${fmtMoney(c.subtotal)}</strong></p>
            <p>IGV: <strong>${fmtMoney(c.igvMonto)}</strong></p>
            <p style="font-size:16px;">TOTAL: <strong>${fmtMoney(c.total)}</strong></p>
          </div>
          <p style="margin-top:12px;"><strong>Forma de pago:</strong> ${c.formaPago}</p>
          <p><strong>Condiciones:</strong> ${c.condiciones}</p>
        </div>
        <div style="margin-top:16px; display:flex; gap:10px;">
          <button class="btn btn-primary" onclick="window.print()">Imprimir / Guardar PDF</button>
        </div>
      `);
    };
  }

  // ==========================================================================
  // MÓDULO 5: ÓRDENES DE SERVICIO (MIP, CHECKLIST, BLOQUEO DE VENCIDOS)
  // ==========================================================================
  function renderOrdenes() {
    $("mainContent").innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3>Órdenes de Servicio en Campo</h3>
          <span class="muted">El sistema bloquea el uso de productos químicos vencidos y descuenta el consumo al cerrar la orden.</span>
        </div>
        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>N° Orden</th>
                <th>Cliente / Sede</th>
                <th>Fecha</th>
                <th>Servicio</th>
                <th>Técnico</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${state.ordenes.map((o) => `
                <tr>
                  <td><strong>${o.id}</strong><br><small class="muted">Ref: ${o.reservaId || "-"}</small></td>
                  <td><strong>${getClienteName(o.clienteId)}</strong><br><small class="muted">${getSedeName(o.clienteId, o.sedeId)}</small></td>
                  <td>${o.fecha}<br><small class="muted">${o.horario}</small></td>
                  <td>${o.servicio}</td>
                  <td>${getTecnicoName(o.tecnicoId)}</td>
                  <td><span class="badge ${o.estado === "Cerrada" ? "badge-success" : "badge-warning"}">${o.estado}</span></td>
                  <td style="white-space:nowrap;">
                    <button class="btn btn-sm btn-primary" onclick="window.__pzEditOrden('${o.id}')">Ejecutar / Editar</button>
                    <button class="btn btn-sm btn-secondary" onclick="window.__pzPrintOrden('${o.id}')">Ver PDF</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    window.__pzEditOrden = (osId) => {
      const o = state.ordenes.find((x) => x.id === osId);
      if (!o) return;
      const today = todayStr();

      openModal(`Ficha Técnica — Orden de Servicio ${o.id}`, `
        <form id="ordenModalForm" class="form-grid">
          <div class="form-group"><label>Objetivo del servicio</label><input id="osObj" value="${o.objetivo || ""}" /></div>
          <div class="form-group"><label>Tipo de plaga identificada</label><input id="osPlaga" value="${o.plagaIdentificada || ""}" /></div>
          <div class="form-group"><label>Áreas inspeccionadas</label><input id="osAreaInsp" value="${o.areasInspeccionadas || ""}" /></div>
          <div class="form-group"><label>Áreas intervenidas</label><input id="osAreaInt" value="${o.areasIntervenidas || ""}" /></div>
          <div class="form-group"><label>Método de control</label><input id="osMetodo" value="${o.metodoControl || ""}" /></div>
          <div class="form-group"><label>Equipos utilizados</label><input id="osEquipos" value="${o.equipos || ""}" /></div>
          <div class="form-group">
            <label>Producto químico utilizado (Bloquea vencidos) *</label>
            <select id="osProd">
              <option value="">-- Ninguno / Solo inspección --</option>
              ${state.productos.map((p) => {
                const expired = p.vencimiento < today;
                return `<option value="${p.id}" ${o.productoId === p.id ? "selected" : ""}>${p.nombre} | Lote: ${p.lote} | Vence: ${p.vencimiento} ${expired ? "[VENCIDO - BLOQUEADO]" : `(Stock: ${p.stock} ${p.unidad})`}</option>`;
              }).join("")}
            </select>
          </div>
          <div class="form-group"><label>Concentración / Dosificación</label><input id="osDosis" value="${o.dosisAplicada || ""}" placeholder="Ej. 10 ml / L" /></div>
          <div class="form-group"><label>Cantidad utilizada (unidad inventario)</label><input type="number" step="0.01" id="osCant" value="${o.cantidadUtilizada || 0}" /></div>
          <div class="form-group"><label>Hora inicio real</label><input type="time" id="osHIni" value="${o.horaInicioReal || "09:00"}" /></div>
          <div class="form-group"><label>Hora fin real</label><input type="time" id="osHFin" value="${o.horaFinReal || "11:00"}" /></div>
          <div class="form-group"><label>Conformidad del cliente</label><input id="osConf" value="${o.conformidadCliente || ""}" placeholder="Nombre y conformidad" /></div>
          <div class="form-group full"><label>Actividades realizadas</label><textarea id="osAct" rows="2">${o.actividades || ""}</textarea></div>
          <div class="form-group"><label>Evidencia / Estado ANTES</label><input id="osEvAntes" value="${o.evidenciaAntes || ""}" placeholder="Descripción o enlace fotográfico" /></div>
          <div class="form-group"><label>Evidencia / Estado DESPUÉS</label><input id="osEvDesp" value="${o.evidenciaDespues || ""}" placeholder="Descripción o enlace fotográfico" /></div>
          <div class="form-group full"><label>Observaciones técnicas y recomendaciones al cliente</label><textarea id="osRec" rows="2">${o.recomendaciones || ""}</textarea></div>
          <div class="form-group full">
            <label>Checklist Operativo</label>
            ${(o.checklist || []).map((ck, idx) => `
              <label style="display:flex; align-items:center; gap:8px; font-weight:400; margin-top:4px;">
                <input type="checkbox" class="os-ck" data-idx="${idx}" ${ck.ok ? "checked" : ""} style="width:auto;" /> ${ck.item}
              </label>
            `).join("")}
          </div>
          <div id="osErrorBox" class="form-group full hidden"></div>
          <div class="form-group full" style="flex-direction:row; gap:10px;">
            <button type="submit" data-close="false" class="btn btn-secondary">Guardar Avance</button>
            <button type="submit" data-close="true" class="btn btn-teal">Cerrar y Validar Orden</button>
          </div>
        </form>
      `);

      let closeOrder = false;
      document.querySelectorAll("#ordenModalForm button[type='submit']").forEach((b) => {
        b.addEventListener("click", () => { closeOrder = b.dataset.close === "true"; });
      });

      $("ordenModalForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const prodId = $("osProd").value;
        const cant = Number($("osCant").value || 0);
        const prod = state.productos.find((p) => p.id === prodId);

        if (prod && prod.vencimiento < todayStr()) {
          $("osErrorBox").classList.remove("hidden");
          $("osErrorBox").innerHTML = `<div class="alert-box alert-danger"><strong>Producto vencido bloqueado:</strong> El insumo <em>${prod.nombre}</em> (Lote ${prod.lote}) venció el ${prod.vencimiento} y no puede utilizarse en una orden de servicio.</div>`;
          return;
        }

        if (prod && cant > Number(prod.stock)) {
          $("osErrorBox").classList.remove("hidden");
          $("osErrorBox").innerHTML = `<div class="alert-box alert-danger"><strong>Stock insuficiente:</strong> Solo hay ${prod.stock} ${prod.unidad} disponibles de ${prod.nombre}.</div>`;
          return;
        }

        o.objetivo = $("osObj").value;
        o.plagaIdentificada = $("osPlaga").value;
        o.areasInspeccionadas = $("osAreaInsp").value;
        o.areasIntervenidas = $("osAreaInt").value;
        o.metodoControl = $("osMetodo").value;
        o.equipos = $("osEquipos").value;
        o.productoId = prodId;
        o.loteProducto = prod ? prod.lote : "";
        o.registroSanitario = prod ? prod.registro : "";
        o.dosisAplicada = $("osDosis").value;
        o.cantidadUtilizada = cant;
        o.horaInicioReal = $("osHIni").value;
        o.horaFinReal = $("osHFin").value;
        o.conformidadCliente = $("osConf").value;
        o.actividades = $("osAct").value;
        o.evidenciaAntes = $("osEvAntes").value;
        o.evidenciaDespues = $("osEvDesp").value;
        o.recomendaciones = $("osRec").value;

        document.querySelectorAll(".os-ck").forEach((cb) => {
          const i = Number(cb.dataset.idx);
          if (o.checklist[i]) o.checklist[i].ok = cb.checked;
        });

        if (closeOrder && o.estado !== "Cerrada") {
          o.estado = "Cerrada";
          if (prod && cant > 0) {
            prod.stock = Math.max(0, Number(prod.stock) - cant);
          }
          const res = state.reservas.find((r) => r.id === o.reservaId);
          if (res) res.estado = "Completada";
          addAudit(`Orden ${o.id} cerrada y validada por ${currentUser.nombre}`);
        } else {
          addAudit(`Orden ${o.id} actualizada`);
        }

        saveState(state);
        closeModal();
        renderOrdenes();
      });
    };

    window.__pzPrintOrden = (osId) => {
      const o = state.ordenes.find((x) => x.id === osId);
      if (!o) return;
      const prod = state.productos.find((p) => p.id === o.productoId);
      openModal(`Orden de Servicio ${o.id} — Vista Imprimible`, `
        <div>
          <h2>${state.company.nombreComercial} — Orden de Servicio ${o.id}</h2>
          <p><strong>Cliente:</strong> ${getClienteName(o.clienteId)} | <strong>Sede:</strong> ${getSedeName(o.clienteId, o.sedeId)}</p>
          <p><strong>Fecha:</strong> ${o.fecha} (${o.horaInicioReal} - ${o.horaFinReal}) | <strong>Técnico:</strong> ${getTecnicoName(o.tecnicoId)}</p>
          <hr style="margin:10px 0;" />
          <p><strong>Plaga objetivo / identificada:</strong> ${o.plagaIdentificada}</p>
          <p><strong>Áreas intervenidas:</strong> ${o.areasIntervenidas}</p>
          <p><strong>Método y equipos:</strong> ${o.metodoControl} · ${o.equipos}</p>
          <p><strong>Producto aplicado:</strong> ${prod ? `${prod.nombre} (Ingrediente: ${prod.ingredienteActivo}, Lote: ${prod.lote})` : "N/A"} · Dosis: ${o.dosisAplicada}</p>
          <p><strong>Actividades:</strong> ${o.actividades}</p>
          <p><strong>Recomendaciones técnicas:</strong> ${o.recomendaciones}</p>
          <p><strong>Conformidad del cliente:</strong> ${o.conformidadCliente || "Pendiente"}</p>
          <div style="margin-top:14px;"><button class="btn btn-primary" onclick="window.print()">Imprimir / PDF</button></div>
        </div>
      `);
    };
  }

  // ==========================================================================
  // MÓDULO 6: TÉCNICOS Y PERSONAL
  // ==========================================================================
  function renderTecnicos() {
    $("mainContent").innerHTML = `
      <div class="card">
        <div class="card-header"><h3>Registrar Técnico / Personal Operativo</h3></div>
        <form id="tecForm" class="form-grid">
          <div class="form-group"><label>Nombre completo *</label><input id="tecNombre" required /></div>
          <div class="form-group"><label>DNI *</label><input id="tecDni" required /></div>
          <div class="form-group"><label>Teléfono *</label><input id="tecTel" required /></div>
          <div class="form-group"><label>Correo</label><input type="email" id="tecMail" /></div>
          <div class="form-group"><label>Cargo / Modalidad *</label><input id="tecCargo" required placeholder="Ej. Técnico Aplicador Tercerizado (RxH)" /></div>
          <div class="form-group"><label>Especialidad</label><input id="tecEsp" placeholder="Desinsectación, desratización, BPM..." /></div>
          <div class="form-group full"><label>Capacitaciones y observaciones</label><input id="tecCap" /></div>
          <div class="form-group full"><button type="submit" class="btn btn-primary">Registrar Técnico</button></div>
        </form>
      </div>
      <div class="card">
        <div class="card-header"><h3>Equipo Técnico Registrado</h3></div>
        <div class="table-responsive">
          <table>
            <thead><tr><th>ID</th><th>Nombre / DNI</th><th>Cargo</th><th>Especialidad</th><th>Servicios Asignados</th><th>Estado</th></tr></thead>
            <tbody>
              ${state.tecnicos.map((t) => {
                const count = state.reservas.filter((r) => r.tecnicoId === t.id).length;
                return `<tr>
                  <td><strong>${t.id}</strong></td>
                  <td><strong>${t.nombre}</strong><br><small class="muted">DNI: ${t.dni} · ${t.telefono}</small></td>
                  <td>${t.cargo}</td>
                  <td>${t.especialidad}</td>
                  <td><strong>${count}</strong> reserva(s)</td>
                  <td><span class="badge badge-success">${t.estado}</span></td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    $("tecForm").addEventListener("submit", (e) => {
      e.preventDefault();
      state.tecnicos.push({
        id: "TEC-" + String(state.tecnicos.length + 1).padStart(2, "0"),
        nombre: $("tecNombre").value.trim(),
        dni: $("tecDni").value.trim(),
        telefono: $("tecTel").value.trim(),
        correo: $("tecMail").value.trim(),
        cargo: $("tecCargo").value.trim(),
        fechaIngreso: todayStr(),
        estado: "Activo",
        especialidad: $("tecEsp").value.trim(),
        capacitaciones: $("tecCap").value.trim(),
        observaciones: ""
      });
      saveState(state);
      renderTecnicos();
    });
  }

  // ==========================================================================
  // MÓDULO 7: PRODUCTOS E INVENTARIO
  // ==========================================================================
  function renderInventario() {
    const today = todayStr();
    $("mainContent").innerHTML = `
      <div class="card">
        <div class="card-header"><h3>Registrar Producto Químico / Insumo</h3></div>
        <form id="prodForm" class="form-grid">
          <div class="form-group"><label>Nombre comercial *</label><input id="prdNom" required /></div>
          <div class="form-group"><label>Ingrediente activo *</label><input id="prdIng" required /></div>
          <div class="form-group"><label>Plaga objetivo *</label><input id="prdPlaga" required /></div>
          <div class="form-group"><label>Número de lote *</label><input id="prdLote" required /></div>
          <div class="form-group"><label>Fecha de vencimiento *</label><input type="date" id="prdVenc" required /></div>
          <div class="form-group"><label>Unidad (ml, g, unid) *</label><input id="prdUni" value="ml" required /></div>
          <div class="form-group"><label>Stock inicial *</label><input type="number" id="prdStock" value="1000" required /></div>
          <div class="form-group"><label>Stock mínimo alerta *</label><input type="number" id="prdMin" value="300" required /></div>
          <div class="form-group"><label>Registro / Autorización</label><input id="prdReg" placeholder="N° Resolución / Registro" /></div>
          <div class="form-group"><label>Ubicación almacén</label><input id="prdUbic" placeholder="Estante / Zona ventilada" /></div>
          <div class="form-group full"><button type="submit" class="btn btn-primary">Agregar al Inventario</button></div>
        </form>
      </div>

      <div class="card">
        <div class="card-header"><h3>Inventario de Productos Químicos</h3></div>
        <div class="table-responsive">
          <table>
            <thead><tr><th>Producto / Ingrediente</th><th>Lote</th><th>Vencimiento</th><th>Stock</th><th>Ubicación</th><th>Estado Sanitario</th></tr></thead>
            <tbody>
              ${state.productos.map((p) => {
                const expired = p.vencimiento < today;
                const low = Number(p.stock) <= Number(p.stockMinimo);
                return `<tr>
                  <td><strong>${p.nombre}</strong><br><small class="muted">${p.ingredienteActivo} · ${p.plagaObjetivo}</small></td>
                  <td>${p.lote}</td>
                  <td>${p.vencimiento}</td>
                  <td><strong>${p.stock} ${p.unidad}</strong><br><small class="muted">Mín: ${p.stockMinimo}</small></td>
                  <td>${p.ubicacion}</td>
                  <td>
                    ${expired ? `<span class="badge badge-danger">VENCIDO (Bloqueado)</span>` : `<span class="badge badge-success">Vigente</span>`}
                    ${low ? `<span class="badge badge-warning">Stock bajo</span>` : ""}
                  </td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>Equipos Operativos y EPP</h3></div>
        <div class="table-responsive">
          <table>
            <thead><tr><th>Código</th><th>Equipo</th><th>Marca / Modelo</th><th>Próx. Mantenimiento</th><th>Responsable</th><th>Estado</th></tr></thead>
            <tbody>
              ${state.equipos.map((e) => `
                <tr>
                  <td><strong>${e.codigo}</strong></td>
                  <td>${e.nombre}</td>
                  <td>${e.marca} ${e.modelo}</td>
                  <td>${e.mantenimiento}</td>
                  <td>${e.responsable}</td>
                  <td><span class="badge badge-info">${e.estado}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    $("prodForm").addEventListener("submit", (e) => {
      e.preventDefault();
      state.productos.unshift({
        id: "PRD-" + String(state.productos.length + 1).padStart(2, "0"),
        nombre: $("prdNom").value.trim(),
        ingredienteActivo: $("prdIng").value.trim(),
        fabricante: "",
        tipo: "Insumo sanitario",
        plagaObjetivo: $("prdPlaga").value.trim(),
        registro: $("prdReg").value.trim(),
        lote: $("prdLote").value.trim(),
        vencimiento: $("prdVenc").value,
        presentacion: "",
        unidad: $("prdUni").value.trim(),
        stock: Number($("prdStock").value || 0),
        stockMinimo: Number($("prdMin").value || 0),
        ubicacion: $("prdUbic").value.trim(),
        fichaTecnica: "",
        msds: ""
      });
      saveState(state);
      renderInventario();
    });
  }

  // ==========================================================================
  // MÓDULO 8: CERTIFICADOS E INFORMES
  // ==========================================================================
  function renderCertificados() {
    const closedOrders = state.ordenes.filter((o) => o.estado === "Cerrada");

    $("mainContent").innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3>Emitir Certificado o Informe Técnico</h3>
          <span class="muted">Solo disponible para órdenes de servicio cerradas y validadas.</span>
        </div>
        ${closedOrders.length ? `
        <form id="certForm" class="form-grid">
          <div class="form-group">
            <label>Orden de servicio cerrada *</label>
            <select id="certOrden" required>
              ${closedOrders.map((o) => `<option value="${o.id}">${o.id} — ${getClienteName(o.clienteId)} (${o.fecha})</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Tipo de documento *</label>
            <select id="certTipo" required>
              <option value="Certificado de Servicio">Certificado de Servicio</option>
              <option value="Informe Técnico">Informe Técnico</option>
              <option value="Reporte de Inspección y Hallazgos">Reporte de Inspección y Hallazgos</option>
              <option value="Registro de Monitoreo MIP">Registro de Monitoreo MIP</option>
            </select>
          </div>
          <div class="form-group">
            <label>Próxima fecha recomendada</label>
            <input type="date" id="certProx" value="${todayStr()}" />
          </div>
          <div class="form-group">
            <label>Responsable técnico *</label>
            <input id="certResp" value="Ing. Deyvis — Director Técnico" required />
          </div>
          <div class="form-group full"><label>Observaciones</label><input id="certObs" placeholder="Notas técnicas del documento" /></div>
          <div class="form-group full"><button type="submit" class="btn btn-primary">Generar Documento Oficial</button></div>
        </form>
        ` : `<div class="alert-box alert-warning">Aún no hay órdenes de servicio cerradas disponibles para certificar.</div>`}
      </div>

      <div class="card">
        <div class="card-header"><h3>Documentos Emitidos</h3></div>
        <div class="table-responsive">
          <table>
            <thead><tr><th>N° Documento</th><th>Tipo</th><th>Cliente / Sede</th><th>Fecha Servicio</th><th>Próximo Control</th><th>Acción</th></tr></thead>
            <tbody>
              ${state.certificados.map((c) => `
                <tr>
                  <td><strong>${c.id}</strong></td>
                  <td>${c.tipoDocumento}</td>
                  <td><strong>${getClienteName(c.clienteId)}</strong><br><small class="muted">${getSedeName(c.clienteId, c.sedeId)}</small></td>
                  <td>${c.fechaServicio}</td>
                  <td>${c.proximaFecha}</td>
                  <td><button class="btn btn-sm btn-primary" onclick="window.__pzPrintCert('${c.id}')">Descargar / PDF</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    if ($("certForm")) {
      $("certForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const os = state.ordenes.find((o) => o.id === $("certOrden").value);
        if (!os) return;
        const prod = state.productos.find((p) => p.id === os.productoId);
        const newId = "CERT-" + new Date().getFullYear() + "-" + String(state.certificados.length + 1).padStart(4, "0");
        state.certificados.unshift({
          id: newId,
          ordenId: os.id,
          clienteId: os.clienteId,
          sedeId: os.sedeId,
          tipoDocumento: $("certTipo").value,
          fechaServicio: os.fecha,
          fechaEmision: todayStr(),
          proximaFecha: $("certProx").value,
          servicio: os.servicio,
          actividades: os.actividades,
          productosUsados: prod ? `${prod.nombre} (Lote: ${prod.lote})` : "Inspección y monitoreo físico",
          responsableTecnico: $("certResp").value,
          observaciones: $("certObs").value,
          conformidad: os.conformidadCliente || "Validado"
        });
        addAudit(`Documento ${newId} emitido por ${currentUser.nombre}`);
        saveState(state);
        renderCertificados();
      });
    }

    window.__pzPrintCert = (certId) => {
      const c = state.certificados.find((x) => x.id === certId);
      if (!c) return;
      const cli = state.clientes.find((x) => x.id === c.clienteId);
      openModal(`${c.tipoDocumento} — ${c.id}`, `
        <div style="border:2px solid var(--pz-dark); padding:20px; border-radius:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid var(--pz-teal); padding-bottom:10px;">
            <div>
              <h2 style="color:var(--pz-dark);">${state.company.nombreComercial}</h2>
              <small>${state.company.razonSocial || "Saneamiento Ambiental y Control Integrado de Plagas"} ${state.company.ruc ? "· RUC " + state.company.ruc : ""}</small>
            </div>
            <div style="text-align:right;">
              <strong>${c.id}</strong><br><small>Emisión: ${c.fechaEmision}</small>
            </div>
          </div>
          <h3 style="text-align:center; margin:16px 0; text-transform:uppercase;">${c.tipoDocumento}</h3>
          <p><strong>Cliente:</strong> ${cli?.razonSocial || "-"} | <strong>RUC/DNI:</strong> ${cli?.documento || "-"}</p>
          <p><strong>Establecimiento / Sede:</strong> ${getSedeName(c.clienteId, c.sedeId)}</p>
          <p><strong>Servicio Ejecutado:</strong> ${c.servicio} | <strong>Fecha:</strong> ${c.fechaServicio}</p>
          <p><strong>Actividades Realizadas:</strong> ${c.actividades}</p>
          <p><strong>Productos Utilizados:</strong> ${c.productosUsados}</p>
          <p><strong>Observaciones:</strong> ${c.observaciones || "Sin observaciones adicionales."}</p>
          <p><strong>Próximo Servicio Recomendado:</strong> ${c.proximaFecha}</p>
          <div style="margin-top:26px; display:flex; justify-content:space-between;">
            <div>_________________________<br><strong>${c.responsableTecnico}</strong><br><small>${state.company.nombreComercial}</small></div>
            <div>_________________________<br><strong>Conformidad del Cliente</strong><br><small>${c.conformidad}</small></div>
          </div>
        </div>
        <div style="margin-top:14px;"><button class="btn btn-primary" onclick="window.print()">Imprimir / Guardar PDF</button></div>
      `);
    };
  }

  // ==========================================================================
  // MÓDULO 9: GESTIÓN DE PAGOS Y FINANZAS
  // ==========================================================================
  function renderPagos() {
    $("mainContent").innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3>Registrar Cuenta / Cobro</h3>
          <span class="muted">Permite registrar adelantos y múltiples abonos parciales sin confundir cotizaciones con ingresos cobrados.</span>
        </div>
        <form id="pagoForm" class="form-grid">
          <div class="form-group">
            <label>Cliente *</label>
            <select id="pagCliente" required>
              ${state.clientes.map((c) => `<option value="${c.id}">${c.nombreComercial}</option>`).join("")}
            </select>
          </div>
          <div class="form-group"><label>Orden / Reserva ref.</label><input id="pagOrden" placeholder="Ej. OS-0001 / RES-0001" /></div>
          <div class="form-group"><label>Importe total (S/) *</label><input type="number" step="0.01" id="pagTotal" required /></div>
          <div class="form-group"><label>Adelanto / Abono inicial (S/)</label><input type="number" step="0.01" id="pagAbono" value="0" /></div>
          <div class="form-group"><label>Medio de pago</label><input id="pagMedio" placeholder="Transferencia BCP / Yape / Efectivo" /></div>
          <div class="form-group"><label>N° Operación</label><input id="pagOp" placeholder="Código de operación" /></div>
          <div class="form-group"><label>Fecha vencimiento</label><input type="date" id="pagVence" value="${todayStr()}" /></div>
          <div class="form-group full"><button type="submit" class="btn btn-primary">Registrar Cuenta</button></div>
        </form>
      </div>

      <div class="card">
        <div class="card-header"><h3>Control de Ingresos y Cuentas por Cobrar</h3></div>
        <div class="table-responsive">
          <table>
            <thead><tr><th>ID</th><th>Cliente</th><th>Ref.</th><th>Total</th><th>Cobrado</th><th>Saldo</th><th>Estado</th><th>Acción</th></tr></thead>
            <tbody>
              ${state.pagos.map((p) => {
                const cobrado = (p.abonos || []).reduce((s, a) => s + Number(a.monto || 0), 0);
                const saldo = Math.max(0, Number(p.importeTotal) - cobrado);
                const status = saldo === 0 ? "Pagado" : cobrado > 0 ? "Pago parcial" : "Pendiente";
                return `<tr>
                  <td><strong>${p.id}</strong></td>
                  <td>${getClienteName(p.clienteId)}</td>
                  <td>${p.ordenId || p.cotizacionId || "-"}</td>
                  <td>${fmtMoney(p.importeTotal)}</td>
                  <td><strong style="color:var(--pz-success);">${fmtMoney(cobrado)}</strong></td>
                  <td><strong style="color:${saldo > 0 ? "var(--pz-danger)" : "inherit"};">${fmtMoney(saldo)}</strong></td>
                  <td><span class="badge ${saldo === 0 ? "badge-success" : "badge-warning"}">${status}</span></td>
                  <td>${saldo > 0 ? `<button class="btn btn-sm btn-teal" onclick="window.__pzAddAbono('${p.id}')">+ Registrar Abono</button>` : "Liquidado"}</td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    $("pagoForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const total = Number($("pagTotal").value || 0);
      const abono = Number($("pagAbono").value || 0);
      const abonos = abono > 0 ? [{ fecha: todayStr(), monto: abono, medio: $("pagMedio").value || "Transferencia", operacion: $("pagOp").value || "-" }] : [];
      state.pagos.unshift({
        id: "PAG-" + String(state.pagos.length + 1).padStart(4, "0"),
        clienteId: $("pagCliente").value,
        cotizacionId: "",
        ordenId: $("pagOrden").value.trim(),
        importeTotal: total,
        abonos,
        fechaVencimiento: $("pagVence").value,
        estado: abono >= total ? "Pagado" : abono > 0 ? "Pago parcial" : "Pendiente"
      });
      saveState(state);
      renderPagos();
    });

    window.__pzAddAbono = (pagId) => {
      const p = state.pagos.find((x) => x.id === pagId);
      if (!p) return;
      const cobrado = (p.abonos || []).reduce((s, a) => s + Number(a.monto || 0), 0);
      const saldo = Math.max(0, Number(p.importeTotal) - cobrado);
      openModal(`Registrar Abono — ${p.id} (Saldo: ${fmtMoney(saldo)})`, `
        <form id="abonoForm" class="form-stack">
          <div class="form-group"><label>Monto del abono (S/) *</label><input type="number" step="0.01" max="${saldo}" id="abMonto" value="${saldo}" required /></div>
          <div class="form-group"><label>Medio de pago *</label><input id="abMedio" value="Transferencia bancaria" required /></div>
          <div class="form-group"><label>N° Operación</label><input id="abOp" placeholder="Ej. OP-123456" /></div>
          <button type="submit" class="btn btn-primary">Guardar Abono</button>
        </form>
      `);
      $("abonoForm").addEventListener("submit", (e) => {
        e.preventDefault();
        p.abonos.push({ fecha: todayStr(), monto: Number($("abMonto").value), medio: $("abMedio").value, operacion: $("abOp").value });
        saveState(state);
        closeModal();
        renderPagos();
      });
    };
  }

  // ==========================================================================
  // MÓDULO 10: SERVICIOS RECURRENTES
  // ==========================================================================
  function renderRecurrentes() {
    $("mainContent").innerHTML = `
      <div class="card">
        <div class="card-header"><h3>Programar Servicio Recurrente</h3></div>
        <form id="recForm" class="form-grid">
          <div class="form-group">
            <label>Cliente *</label>
            <select id="recCli" required>${state.clientes.map((c) => `<option value="${c.id}">${c.nombreComercial}</option>`).join("")}</select>
          </div>
          <div class="form-group"><label>Servicio *</label><input id="recServ" value="Control integrado de plagas" required /></div>
          <div class="form-group">
            <label>Frecuencia *</label>
            <select id="recFreq">
              <option value="Semanal">Semanal</option>
              <option value="Quincenal">Quincenal</option>
              <option value="Mensual" selected>Mensual</option>
              <option value="Bimestral">Bimestral</option>
              <option value="Trimestral">Trimestral</option>
            </select>
          </div>
          <div class="form-group"><label>Último servicio</label><input type="date" id="recUlt" value="${todayStr()}" /></div>
          <div class="form-group"><label>Próxima fecha *</label><input type="date" id="recProx" value="${todayStr()}" required /></div>
          <div class="form-group"><label>Responsable</label><input id="recResp" value="Ing. Deyvis" /></div>
          <div class="form-group full"><button type="submit" class="btn btn-primary">Guardar Frecuencia</button></div>
        </form>
      </div>

      <div class="card">
        <div class="card-header"><h3>Cronograma de Clientes Recurrentes</h3></div>
        <div class="table-responsive">
          <table>
            <thead><tr><th>Cliente</th><th>Servicio</th><th>Frecuencia</th><th>Último</th><th>Próxima Fecha</th><th>Acción</th></tr></thead>
            <tbody>
              ${state.recurrentes.map((r) => `
                <tr>
                  <td><strong>${getClienteName(r.clienteId)}</strong></td>
                  <td>${r.servicio}</td>
                  <td>${r.frecuencia}</td>
                  <td>${r.ultimoServicio}</td>
                  <td><span class="badge badge-warning">${r.proximaFecha}</span></td>
                  <td><button class="btn btn-sm btn-teal" onclick="window.__pzGenFromRec('${r.id}')">Crear Reserva</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    $("recForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const cli = state.clientes.find((c) => c.id === $("recCli").value);
      state.recurrentes.unshift({
        id: "REC-" + String(state.recurrentes.length + 1).padStart(3, "0"),
        clienteId: $("recCli").value,
        sedeId: cli?.sedes?.[0]?.id || "",
        servicio: $("recServ").value,
        frecuencia: $("recFreq").value,
        ultimoServicio: $("recUlt").value,
        proximaFecha: $("recProx").value,
        responsable: $("recResp").value,
        observaciones: ""
      });
      saveState(state);
      renderRecurrentes();
    });

    window.__pzGenFromRec = (recId) => {
      const rec = state.recurrentes.find((x) => x.id === recId);
      if (!rec) return;
      const cli = state.clientes.find((c) => c.id === rec.clienteId);
      const newRes = "RES-" + String(state.reservas.length + 1).padStart(4, "0");
      state.reservas.unshift({
        id: newRes,
        origen: "REAL",
        clienteId: rec.clienteId,
        sedeId: rec.sedeId || cli?.sedes?.[0]?.id || "",
        servicio: rec.servicio,
        fecha: rec.proximaFecha,
        horaInicio: "09:00",
        horaFin: "11:00",
        direccion: cli?.direccionFiscal || "",
        responsableCliente: cli?.contacto || "",
        tecnicoId: state.tecnicos[0]?.id || "TEC-01",
        importe: 250,
        estado: "Pendiente de confirmación",
        observaciones: `Reserva generada desde programación recurrente ${rec.id}`,
        historial: [`${new Date().toLocaleString("es-PE")}: Generada desde recurrencia ${rec.id}`]
      });
      saveState(state);
      navigateTo("reservas");
    };
  }

  // ==========================================================================
  // MÓDULO 11: REPORTES E INDICADORES (CSV / EXCEL)
  // ==========================================================================
  function renderReportes() {
    $("mainContent").innerHTML = `
      <div class="card">
        <div class="card-header"><h3>Exportación de Reportes Empresariales</h3></div>
        <p class="muted" style="margin-bottom:14px;">Descarga los registros en formato CSV compatible directamente con Microsoft Excel y Google Sheets, o imprime el resumen ejecutivo.</p>
        <div class="grid-3">
          <button class="btn btn-primary" onclick="window.__pzExportCsv('reservas')">📥 Exportar Servicios y Reservas (Excel/CSV)</button>
          <button class="btn btn-teal" onclick="window.__pzExportCsv('clientes')">📥 Exportar Base de Clientes (Excel/CSV)</button>
          <button class="btn btn-dark" onclick="window.__pzExportCsv('pagos')">📥 Exportar Ingresos y Cobranzas (Excel/CSV)</button>
          <button class="btn btn-secondary" onclick="window.__pzExportCsv('inventario')">📥 Exportar Inventario Químico (Excel/CSV)</button>
          <button class="btn btn-secondary" onclick="window.print()">🖨️ Imprimir Reporte Ejecutivo PDF</button>
        </div>
      </div>
    `;

    window.__pzExportCsv = (type) => {
      let rows = [];
      if (type === "reservas") {
        rows = [["Codigo", "Cliente", "Servicio", "Fecha", "Inicio", "Fin", "Tecnico", "Importe_PEN", "Estado"],
          ...state.reservas.map((r) => [r.id, getClienteName(r.clienteId), r.servicio, r.fecha, r.horaInicio, r.horaFin, getTecnicoName(r.tecnicoId), r.importe, r.estado])];
      } else if (type === "clientes") {
        rows = [["ID", "Tipo", "Documento", "RazonSocial", "NombreComercial", "Sector", "Contacto", "Telefono", "Estado"],
          ...state.clientes.map((c) => [c.id, c.tipo, c.documento, c.razonSocial, c.nombreComercial, c.sector, c.contacto, c.telefono, c.estado])];
      } else if (type === "pagos") {
        rows = [["ID", "Cliente", "Referencia", "Total_PEN", "Cobrado_PEN", "Saldo_PEN", "Estado"],
          ...state.pagos.map((p) => {
            const cob = (p.abonos || []).reduce((s, a) => s + Number(a.monto || 0), 0);
            return [p.id, getClienteName(p.clienteId), p.ordenId || p.cotizacionId, p.importeTotal, cob, p.importeTotal - cob, p.estado];
          })];
      } else {
        rows = [["ID", "Producto", "IngredienteActivo", "Lote", "Vencimiento", "Stock", "Unidad", "StockMinimo"],
          ...state.productos.map((p) => [p.id, p.nombre, p.ingredienteActivo, p.lote, p.vencimiento, p.stock, p.unidad, p.stockMinimo])];
      }
      const csv = "﻿" + rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("
");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `PlagaZero_${type}_${todayStr()}.csv`;
      a.click();
    };
  }

  // ==========================================================================
  // FICHA MVP & GUÍA LISTA PARA PUBLICAR
  // ==========================================================================
  function renderMvp() {
    const m = state.mvp;
    const isAdmin = currentUser.rol === "Administrador";
    $("mainContent").innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3>Ficha Oficial del Producto Mínimo Viable (MVP)</h3>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-sm btn-primary" onclick="window.print()">Imprimir / PDF Ficha MVP</button>
          </div>
        </div>
        <form id="mvpForm" class="form-grid">
          <div class="form-group full"><label>Nombre del Producto MVP</label><input id="mvpNombre" value="${m.nombreProducto}" ${!isAdmin ? "readonly" : ""} /></div>
          <div class="form-group full"><label>Problema que resuelve</label><textarea id="mvpProb" rows="2" ${!isAdmin ? "readonly" : ""}>${m.problemaResuelto}</textarea></div>
          <div class="form-group"><label>Segmento objetivo inicial</label><textarea id="mvpSeg" rows="2" ${!isAdmin ? "readonly" : ""}>${m.segmentoInicial}</textarea></div>
          <div class="form-group"><label>Propuesta de valor</label><textarea id="mvpVal" rows="2" ${!isAdmin ? "readonly" : ""}>${m.propuestaValor}</textarea></div>
          <div class="form-group full"><label>Alcance funcional incluido en esta versión</label><textarea id="mvpAlc" rows="3" ${!isAdmin ? "readonly" : ""}>${m.alcanceFuncional}</textarea></div>
          <div class="form-group"><label>Métricas clave de éxito (KPIs MVP)</label><textarea id="mvpMet" rows="2" ${!isAdmin ? "readonly" : ""}>${m.metricasExito}</textarea></div>
          <div class="form-group"><label>Estado de publicación</label><textarea id="mvpDes" rows="2" ${!isAdmin ? "readonly" : ""}>${m.estadoDespliegue}</textarea></div>
          ${isAdmin ? `<div class="form-group full"><button type="submit" class="btn btn-teal">Guardar Cambios en Ficha MVP</button></div>` : ""}
        </form>
      </div>

      <div class="card">
        <div class="card-header"><h3>Guía Rápida: Cómo Publicar esta Aplicación en Internet (Sin Programar)</h3></div>
        <div class="alert-box alert-info">
          Esta aplicación está compuesta por 3 archivos estándar (<strong>index.html</strong>, <strong>style.css</strong> y <strong>app.js</strong>) que funcionan en cualquier navegador de computadora, tablet o celular sin necesidad de servidores complejos.
        </div>
        <ol style="margin-left:20px; display:flex; flex-direction:column; gap:8px;">
          <li><strong>Opción 1 — Netlify Drop (Gratis, 1 minuto):</strong> Ingresa a <em>app.netlify.com/drop</em>, arrastra la carpeta con los archivos <code>index.html</code>, <code>style.css</code> y <code>app.js</code>, y obtendrás al instante un enlace web seguro (HTTPS) para abrir desde tu celular o computadora.</li>
          <li><strong>Opción 2 — GitHub Pages / Vercel:</strong> Sube los 3 archivos a un repositorio gratuito y activa GitHub Pages o Vercel para tener tu dominio propio (ej. <em>gestion.plagazero.pe</em>).</li>
          <li><strong>Respaldo de información:</strong> Mientras operes en modo local, usa el botón <strong>Exportar Copia de Seguridad (.json)</strong> en el módulo <em>Configuración</em> para guardar tus datos o pasarlos a otro dispositivo. Si deseas sincronización automática en la nube entre varios celulares a la vez, el siguiente paso es conectar una base de datos gratuita como <em>Firebase Firestore</em>.</li>
        </ol>
      </div>
    `;

    if ($("mvpForm") && isAdmin) {
      $("mvpForm").addEventListener("submit", (e) => {
        e.preventDefault();
        state.mvp = {
          nombreProducto: $("mvpNombre").value,
          problemaResuelto: $("mvpProb").value,
          segmentoInicial: $("mvpSeg").value,
          propuestaValor: $("mvpVal").value,
          alcanceFuncional: $("mvpAlc").value,
          metricasExito: $("mvpMet").value,
          estadoDespliegue: $("mvpDes").value
        };
        saveState(state);
        alert("Ficha MVP actualizada correctamente.");
      });
    }
  }

  // ==========================================================================
  // CENTRO DE AYUDA
  // ==========================================================================
  function renderAyuda() {
    const steps = [
      ["1. Registrar un cliente", "Ingresa a 'Clientes y Sedes', completa RUC/DNI, razón social y contacto, y presiona 'Guardar Cliente'. Luego usa '+ Sedes' si tiene varias plantas o locales."],
      ["2. Registrar una solicitud", "Ve a 'Servicios y Reservas', selecciona cliente, sede, fecha y hora, y guárdalo en estado 'Solicitud recibida'."],
      ["3. Crear una cotización", "En 'Cotizaciones Comerciales' agrega uno o varios servicios, define si aplica IGV y guárdala como 'Enviada'."],
      ["4. Confirmar una reserva", "Cuando el cliente acepte, haz clic en 'Aprobar' y luego 'Crear Reserva' (o cambia el estado de la reserva a 'Confirmada')."],
      ["5. Asignar un técnico", "En la reserva selecciona el técnico aplicador. El sistema verificará automáticamente que no exista cruce de horario."],
      ["6. Generar una orden de servicio", "Desde 'Servicios y Reservas' presiona el botón 'Orden Servicio' para abrir su ficha técnica de campo."],
      ["7. Registrar productos utilizados", "Dentro de la Orden de Servicio elige el producto químico vigente (los vencidos están bloqueados) e indica la cantidad usada."],
      ["8. Cerrar el servicio", "Completa el checklist operativo, registra la conformidad del cliente y haz clic en 'Cerrar y Validar Orden' (descuenta stock automáticamente)."],
      ["9. Generar un certificado o informe", "Ingresa a 'Certificados e Informes', elige la orden cerrada y genera el PDF listo para entregar al cliente."],
      ["10. Registrar un pago", "En 'Pagos y Finanzas' registra el importe total y los abonos parciales o totales para mantener al día tus cuentas por cobrar."]
    ];

    $("mainContent").innerHTML = `
      <div class="card">
        <div class="card-header"><h3>Centro de Ayuda — Las 10 Operaciones Clave de PlagaZero</h3></div>
        <div class="grid-2">
          ${steps.map(([t, d]) => `
            <div style="border:1px solid var(--pz-border); border-radius:8px; padding:12px; background:var(--pz-gray);">
              <strong style="color:var(--pz-dark); display:block; margin-bottom:4px;">${t}</strong>
              <p class="muted">${d}</p>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // CONFIGURACIÓN Y RESPALDO
  // ==========================================================================
  function renderConfiguracion() {
    const c = state.company;
    $("mainContent").innerHTML = `
      <div class="card">
        <div class="card-header"><h3>Datos Institucionales Editables de la Empresa</h3></div>
        <form id="cfgForm" class="form-grid">
          <div class="form-group"><label>Nombre comercial operativo</label><input id="cfgNom" value="${c.nombreComercial}" /></div>
          <div class="form-group"><label>Marca consultoría / inocuidad</label><input id="cfgMarca2" value="${c.marcaConsultoria}" /></div>
          <div class="form-group"><label>Razón social (editable)</label><input id="cfgRazon" value="${c.razonSocial}" placeholder="Completar al constituir S.A.C." /></div>
          <div class="form-group"><label>RUC (editable)</label><input id="cfgRuc" value="${c.ruc}" placeholder="Completar al obtener RUC" /></div>
          <div class="form-group"><label>Teléfono comercial</label><input id="cfgTel" value="${c.telefono}" /></div>
          <div class="form-group"><label>Correo corporativo</label><input id="cfgMail" value="${c.correo}" /></div>
          <div class="form-group"><label>IGV por defecto (%)</label><input type="number" id="cfgIgv" value="${c.igvPorcentaje}" /></div>
          <div class="form-group"><label>Dirección / Cobertura</label><input id="cfgDir" value="${c.direccion}" /></div>
          <div class="form-group full"><label>Condiciones comerciales por defecto</label><input id="cfgCond" value="${c.condicionesComerciales}" /></div>
          <div class="form-group full"><button type="submit" class="btn btn-primary">Guardar Configuración</button></div>
        </form>
      </div>

      <div class="card">
        <div class="card-header"><h3>Copias de Seguridad y Control de Datos</h3></div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button id="btnExportJson" class="btn btn-teal">💾 Exportar Copia de Seguridad (.json)</button>
          <label class="btn btn-secondary" style="cursor:pointer;">
            📂 Restaurar Copia (.json)
            <input type="file" id="inputImportJson" accept=".json" class="hidden" />
          </label>
          <button id="btnResetDemo" class="btn btn-danger-outline">Restaurar Datos Iniciales Demo</button>
        </div>
      </div>
    `;

    $("cfgForm").addEventListener("submit", (e) => {
      e.preventDefault();
      state.company = {
        ...state.company,
        nombreComercial: $("cfgNom").value.trim(),
        marcaConsultoria: $("cfgMarca2").value.trim(),
        razonSocial: $("cfgRazon").value.trim(),
        ruc: $("cfgRuc").value.trim(),
        telefono: $("cfgTel").value.trim(),
        correo: $("cfgMail").value.trim(),
        igvPorcentaje: Number($("cfgIgv").value || 18),
        direccion: $("cfgDir").value.trim(),
        condicionesComerciales: $("cfgCond").value.trim()
      };
      saveState(state);
      alert("Configuración empresarial guardada.");
    });

    $("btnExportJson").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `Respaldo_PlagaZero_${todayStr()}.json`;
      a.click();
    });

    $("inputImportJson").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (parsed && parsed.clientes && parsed.reservas) {
            saveState(parsed);
            alert("Copia de seguridad restaurada correctamente.");
            navigateTo("dashboard");
          } else {
            alert("El archivo seleccionado no es un respaldo válido de PlagaZero.");
          }
        } catch (err) {
          alert("Error al leer el archivo de respaldo.");
        }
      };
      reader.readAsText(file);
    });

    $("btnResetDemo").addEventListener("click", () => {
      if (!confirm("¿Restaurar todos los datos iniciales de demostración?")) return;
      saveState(createDefaultState());
      navigateTo("dashboard");
    });
  }

  // ==========================================================================
  // MI PERFIL (ACCESO EXCLUSIVO A LA CUENTA DEL USUARIO CONECTADO)
  // ==========================================================================
  function renderMiPerfil() {
    const u = state.users.find((x) => x.id === currentUser.id) || currentUser;
    const perm = getUserPerm();

    $("mainContent").innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3>Mi Perfil de Usuario (${u.rol})</h3>
          <span class="badge badge-info">Acceso exclusivo a tu cuenta personal</span>
        </div>
        <p class="muted" style="margin-bottom:14px;">Desde aquí puedes actualizar únicamente tus propios datos de contacto y contraseña. Por seguridad, no tienes acceso a las credenciales de otros usuarios.</p>
        <form id="myProfileForm" class="form-grid">
          <div class="form-group"><label>ID de Usuario</label><input value="${u.id}" readonly /></div>
          <div class="form-group"><label>Perfil / Rol asignado</label><input value="${u.rol}" readonly /></div>
          <div class="form-group"><label>Nombre completo *</label><input id="profNombre" value="${u.nombre}" required /></div>
          <div class="form-group"><label>Cargo</label><input id="profCargo" value="${u.cargo || ""}" /></div>
          <div class="form-group"><label>Correo electrónico *</label><input type="email" id="profEmail" value="${u.email}" required /></div>
          <div class="form-group"><label>Teléfono</label><input id="profTel" value="${u.telefono || ""}" /></div>
          <div class="form-group"><label>Nueva contraseña *</label><input type="text" id="profPass" value="${u.pass}" required /></div>
          <div class="form-group full">
            <label>Módulos habilitados para tu perfil</label>
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
              ${perm.modules.map((m) => `<span class="badge badge-dark">${MODULE_META[m]?.title || m}</span>`).join("")}
            </div>
          </div>
          <div class="form-group full">
            <button type="submit" class="btn btn-primary">Actualizar Mi Perfil</button>
          </div>
        </form>
      </div>
    `;

    $("myProfileForm").addEventListener("submit", (e) => {
      e.preventDefault();
      u.nombre = $("profNombre").value.trim();
      u.cargo = $("profCargo").value.trim();
      u.email = $("profEmail").value.trim();
      u.telefono = $("profTel").value.trim();
      u.pass = $("profPass").value.trim();
      currentUser = { ...u };
      saveState(state);
      renderSidebar();
      alert("Tus datos de perfil fueron actualizados correctamente.");
    });
  }

  // ==========================================================================
  // INICIALIZACIÓN DE LOGIN Y EVENTOS GLOBALES
  // ==========================================================================
  function initLoginScreen() {
    $("demoUsersList").innerHTML = state.users.map((u) => `
      <button type="button" class="demo-user-chip" data-email="${u.email}" data-pass="${u.pass}">
        <strong>${u.rol}</strong>
        <span>${u.email} / ${u.pass}</span>
      </button>
    `).join("");

    document.querySelectorAll(".demo-user-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        $("loginEmail").value = chip.dataset.email;
        $("loginPass").value = chip.dataset.pass;
      });
    });

    $("loginForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const email = $("loginEmail").value.trim().toLowerCase();
      const pass = $("loginPass").value.trim();
      const found = state.users.find((u) => u.email.toLowerCase() === email && u.pass === pass);
      if (!found) {
        $("loginError").textContent = "Correo o contraseña incorrectos. Verifica tus datos o usa uno de los accesos de prueba.";
        $("loginError").classList.remove("hidden");
        return;
      }
      $("loginError").classList.add("hidden");
      currentUser = { ...found };
      navHistory = [];
      $("loginView").classList.add("hidden");
      $("appShell").classList.remove("hidden");
      const firstAllowed = getUserPerm().modules[0] || "perfil";
      navigateTo(firstAllowed, false);
    });
  }

  function logout() {
    currentUser = null;
    navHistory = [];
    $("appShell").classList.add("hidden");
    $("notifDrawer").classList.add("hidden");
    $("loginView").classList.remove("hidden");
  }

  window.__pzNav = (mod) => navigateTo(mod);
  window.__pzGoBack = goBack;

  document.addEventListener("DOMContentLoaded", () => {
    initLoginScreen();
    $("btnGlobalBack").addEventListener("click", goBack);
    $("btnTopProfile").addEventListener("click", () => navigateTo("perfil"));
    $("btnTopLogout").addEventListener("click", logout);
    $("btnSidebarLogout").addEventListener("click", logout);
    $("btnNotif").addEventListener("click", () => $("notifDrawer").classList.toggle("hidden"));
    $("closeNotifBtn").addEventListener("click", () => $("notifDrawer").classList.add("hidden"));
    $("modalCloseBtn").addEventListener("click", closeModal);
    $("openSidebarBtn").addEventListener("click", () => $("sidebar").classList.add("open"));
    $("closeSidebarBtn").addEventListener("click", () => $("sidebar").classList.remove("open"));
  });
})();
