const STORAGE_KEYS = {
  SOLICITUDES: "pv_tabla_solicitudes_v1",
  BITACORAS: "pv_tabla_bitacoras_v1",
  HORAS_VOLUNTARIO: "pv_horas_voluntario_v1"
};

const DATOS_INICIALES = {
  horasVoluntario: 14,
  solicitudes: [
    {
      id: 101,
      solicitante: "Sra. Martha Lucía Gómez",
      barrio: "Álamos",
      categoria: "Trámites Digitales",
      titulo: "Descargar fórmula médica y pedir cita de control en la EPS",
      descripcion: "Necesito ayuda hoy a las 4:00 p. m. para entrar al portal de la EPS desde mi celular y guardar el PDF.",
      duracion_horas: 1,
      pin_seguridad: "4821",
      estado: "ABIERTA",
      voluntario: null
    },
    {
      id: 102,
      solicitante: "Don Hernando Restrepo",
      barrio: "Centro",
      categoria: "Compañía y Lectura",
      titulo: "Lectura de periódico y conversación presencial (1 hora)",
      descripcion: "Vivo cerca al Parque El Lago, me gustaría compañía mañana en la mañana para leer noticias y charlar un rato.",
      duracion_horas: 1,
      pin_seguridad: "7390",
      estado: "ASIGNADA",
      voluntario: "Mateo G."
    },
    {
      id: 103,
      solicitante: "Sra. Rosa Elena Cardona",
      barrio: "Cuba",
      categoria: "Soporte Celular / PC",
      titulo: "Organizar contactos de emergencia y ampliar letra del teléfono",
      descripcion: "Los números se ven muy pequeños y quiero dejar a mis hijos en acceso rápido en la pantalla principal.",
      duracion_horas: 1,
      pin_seguridad: "1954",
      estado: "ABIERTA",
      voluntario: null
    }
  ],
  bitacoras: [
    {
      id: 1,
      solicitud_titulo: "Pago de factura de energía por aplicación bancaria",
      solicitante: "Don Carlos Arturo Mejía",
      voluntario: "Mateo G.",
      horas: 2,
      resumen_apoyo: "Se configuró la clave dinámica y se realizó el pago del recibo mostrando paso a paso cómo descargar el comprobante.",
      calificacion: 5,
      fecha_cierre: "26/11/2026"
    }
  ]
};

const ApiService = {
  initDB() {
    if (!localStorage.getItem(STORAGE_KEYS.SOLICITUDES)) {
      localStorage.setItem(STORAGE_KEYS.SOLICITUDES, JSON.stringify(DATOS_INICIALES.solicitudes));
      localStorage.setItem(STORAGE_KEYS.BITACORAS, JSON.stringify(DATOS_INICIALES.bitacoras));
      localStorage.setItem(STORAGE_KEYS.HORAS_VOLUNTARIO, String(DATOS_INICIALES.horasVoluntario));
    }
  },

  resetDB() {
    localStorage.setItem(STORAGE_KEYS.SOLICITUDES, JSON.stringify(DATOS_INICIALES.solicitudes));
    localStorage.setItem(STORAGE_KEYS.BITACORAS, JSON.stringify(DATOS_INICIALES.bitacoras));
    localStorage.setItem(STORAGE_KEYS.HORAS_VOLUNTARIO, String(DATOS_INICIALES.horasVoluntario));
    return { status: 200, message: "Base de datos restaurada correctamente." };
  },

  getSolicitudes() {
    this.initDB();
    const data = JSON.parse(localStorage.getItem(STORAGE_KEYS.SOLICITUDES)) || [];
    const bitacoras = JSON.parse(localStorage.getItem(STORAGE_KEYS.BITACORAS)) || [];
    const horas = Number(localStorage.getItem(STORAGE_KEYS.HORAS_VOLUNTARIO)) || 0;
    return { status: 200, data, bitacoras, horas };
  },

  crearSolicitud(payload) {
    const { solicitante, barrio, categoria, titulo, descripcion, duracion_horas } = payload;

    if (!solicitante || solicitante.trim().length < 3) {
      return { status: 400, error: "Escribe el nombre del adulto mayor o familiar (mínimo 3 letras)." };
    }
    if (!barrio || !categoria) {
      return { status: 400, error: "Selecciona el barrio y la categoría de ayuda." };
    }
    if (!titulo || titulo.trim().length < 8) {
      return { status: 400, error: "Describe el título de la solicitud (mínimo 8 caracteres)." };
    }
    if (!descripcion || descripcion.trim().length < 10) {
      return { status: 400, error: "Agrega más detalles y el horario sugerido." };
    }
    const horasNum = Number(duracion_horas);
    if (!Number.isInteger(horasNum) || horasNum < 1 || horasNum > 5) {
      return { status: 400, error: "La duración debe ser un número entero entre 1 y 5 horas." };
    }

    const pinGenerado = String(Math.floor(1000 + Math.random() * 9000));

    const nuevaSolicitud = {
      id: Date.now(),
      solicitante: solicitante.trim(),
      barrio,
      categoria,
      titulo: titulo.trim(),
      descripcion: descripcion.trim(),
      duracion_horas: horasNum,
      pin_seguridad: pinGenerado,
      estado: "ABIERTA",
      voluntario: null
    };

    const actuales = JSON.parse(localStorage.getItem(STORAGE_KEYS.SOLICITUDES)) || [];
    actuales.unshift(nuevaSolicitud);
    localStorage.setItem(STORAGE_KEYS.SOLICITUDES, JSON.stringify(actuales));

    return { status: 201, data: nuevaSolicitud };
  },

  aceptarSolicitud(solicitudId, nombreVoluntario) {
    const solicitudes = JSON.parse(localStorage.getItem(STORAGE_KEYS.SOLICITUDES)) || [];
    const index = solicitudes.findIndex((s) => s.id === solicitudId);

    if (index === -1) {
      return { status: 400, error: "La solicitud no existe." };
    }
    if (solicitudes[index].estado !== "ABIERTA") {
      return { status: 400, error: "Esta solicitud ya fue tomada por otro voluntario." };
    }

    solicitudes[index].estado = "ASIGNADA";
    solicitudes[index].voluntario = nombreVoluntario;
    localStorage.setItem(STORAGE_KEYS.SOLICITUDES, JSON.stringify(solicitudes));

    return { status: 200, data: solicitudes[index] };
  },

  completarSolicitud({ solicitudId, pinIngresado, resumen_apoyo, calificacion }) {
    const solicitudes = JSON.parse(localStorage.getItem(STORAGE_KEYS.SOLICITUDES)) || [];
    const index = solicitudes.findIndex((s) => s.id === Number(solicitudId));

    if (index === -1) {
      return { status: 400, error: "Solicitud no encontrada." };
    }

    const sol = solicitudes[index];
    if (sol.estado !== "ASIGNADA") {
      return { status: 400, error: "Solo se pueden cerrar solicitudes que estén en curso." };
    }

    if (String(pinIngresado).trim() !== sol.pin_seguridad) {
      return { status: 400, error: "PIN incorrecto. Verifica los 4 dígitos con el adulto mayor o familiar." };
    }

    if (!resumen_apoyo || resumen_apoyo.trim().length < 10) {
      return { status: 400, error: "Escribe una breve bitácora de al menos 10 caracteres." };
    }

    sol.estado = "COMPLETADA";
    localStorage.setItem(STORAGE_KEYS.SOLICITUDES, JSON.stringify(solicitudes));

    const horasActuales = Number(localStorage.getItem(STORAGE_KEYS.HORAS_VOLUNTARIO)) || 0;
    const nuevasHoras = horasActuales + sol.duracion_horas;
    localStorage.setItem(STORAGE_KEYS.HORAS_VOLUNTARIO, String(nuevasHoras));

    const bitacoras = JSON.parse(localStorage.getItem(STORAGE_KEYS.BITACORAS)) || [];
    bitacoras.unshift({
      id: Date.now(),
      solicitud_titulo: sol.titulo,
      solicitante: sol.solicitante,
      voluntario: sol.voluntario || "Mateo G.",
      horas: sol.duracion_horas,
      resumen_apoyo: resumen_apoyo.trim(),
      calificacion: Number(calificacion) || 5,
      fecha_cierre: new Date().toLocaleDateString("es-CO")
    });
    localStorage.setItem(STORAGE_KEYS.BITACORAS, JSON.stringify(bitacoras));

    return { status: 200, nuevasHoras };
  }
};

const UI = {
  rolActual: "VOLUNTARIO",

  init() {
    this.bindEvents();
    this.render();
  },

  escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  },

  showToast(mensaje, tipo = "success") {
    const toast = document.getElementById("toast");
    toast.textContent = mensaje;
    toast.className = `toast ${tipo}`;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.add("hidden");
    }, 3800);
  },

  toggleModal(idModal, abrir = true) {
    const modal = document.getElementById(idModal);
    if (abrir) {
      modal.classList.remove("hidden");
    } else {
      modal.classList.add("hidden");
    }
  },

  bindEvents() {
    document.getElementById("roleSelector").addEventListener("change", (e) => {
      this.rolActual = e.target.value;
      this.render();
      const label = this.rolActual === "VOLUNTARIO"
        ? "Vista de Voluntario activa"
        : "Vista de Adulto Mayor / Familiar activa (PINs visibles)";
      this.showToast(label, "success");
    });

    document.getElementById("btnAbrirPublicar").addEventListener("click", () => {
      document.getElementById("formPublicar").reset();
      document.getElementById("errorPublicar").classList.add("hidden");
      this.toggleModal("modalPublicar", true);
    });

    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.toggleModal(btn.getAttribute("data-close"), false);
      });
    });

    ["filtroBusqueda", "filtroBarrio", "filtroCategoria", "filtroEstado"].forEach((id) => {
      document.getElementById(id).addEventListener("input", () => this.render());
    });

    document.getElementById("btnResetDemo").addEventListener("click", () => {
      ApiService.resetDB();
      this.render();
      this.showToast("Datos de ejemplo restaurados.", "success");
    });

    document.getElementById("formPublicar").addEventListener("submit", (e) => {
      e.preventDefault();
      const errBox = document.getElementById("errorPublicar");
      errBox.classList.add("hidden");

      const respuesta = ApiService.crearSolicitud({
        solicitante: document.getElementById("solicitanteNombre").value,
        barrio: document.getElementById("solicitudBarrio").value,
        categoria: document.getElementById("solicitudCategoria").value,
        titulo: document.getElementById("solicitudTitulo").value,
        descripcion: document.getElementById("solicitudDescripcion").value,
        duracion_horas: document.getElementById("solicitudHoras").value
      });

      if (respuesta.status !== 201) {
        errBox.textContent = respuesta.error;
        errBox.classList.remove("hidden");
        return;
      }

      this.toggleModal("modalPublicar", false);
      this.render();
      this.showToast(`Solicitud publicada. PIN de seguridad generado: ${respuesta.data.pin_seguridad}`, "success");
    });

    document.getElementById("formCompletar").addEventListener("submit", (e) => {
      e.preventDefault();
      const errBox = document.getElementById("errorCompletar");
      errBox.classList.add("hidden");

      const respuesta = ApiService.completarSolicitud({
        solicitudId: document.getElementById("completarSolicitudId").value,
        pinIngresado: document.getElementById("inputPin").value,
        resumen_apoyo: document.getElementById("inputResumen").value,
        calificacion: document.getElementById("inputCalificacion").value
      });

      if (respuesta.status !== 200) {
        errBox.textContent = respuesta.error;
        errBox.classList.remove("hidden");
        return;
      }

      this.toggleModal("modalCompletar", false);
      this.render();
      this.showToast(`¡PIN verificado! Se sumaron tus horas (${respuesta.nuevasHoras} hrs acumuladas).`, "success");
    });
  },

  manejarAceptar(id) {
    const res = ApiService.aceptarSolicitud(id, "Mateo G.");
    if (res.status !== 200) {
      this.showToast(res.error, "error");
      return;
    }
    this.render();
    this.showToast("Has aceptado la solicitud. Pide el PIN al finalizar el apoyo.", "success");
  },

  abrirModalCierre(id) {
    document.getElementById("formCompletar").reset();
    document.getElementById("errorCompletar").classList.add("hidden");
    document.getElementById("completarSolicitudId").value = id;
    this.toggleModal("modalCompletar", true);
  },

  render() {
    const { data: solicitudes, bitacoras, horas } = ApiService.getSolicitudes();

    document.getElementById("statAbiertas").textContent = solicitudes.filter((s) => s.estado === "ABIERTA").length;
    document.getElementById("statAsignadas").textContent = solicitudes.filter((s) => s.estado === "ASIGNADA").length;
    document.getElementById("statHoras").textContent = `${horas} hrs`;

    const texto = document.getElementById("filtroBusqueda").value.toLowerCase().trim();
    const barrio = document.getElementById("filtroBarrio").value;
    const categoria = document.getElementById("filtroCategoria").value;
    const estado = document.getElementById("filtroEstado").value;

    const filtradas = solicitudes.filter((s) => {
      const coincideTexto =
        !texto ||
        s.titulo.toLowerCase().includes(texto) ||
        s.descripcion.toLowerCase().includes(texto) ||
        s.solicitante.toLowerCase().includes(texto);
      const coincideBarrio = barrio === "TODOS" || s.barrio === barrio;
      const coincideCat = categoria === "TODAS" || s.categoria === categoria;
      const coincideEstado = estado === "TODOS" || s.estado === estado;
      return coincideTexto && coincideBarrio && coincideCat && coincideEstado;
    });

    const contenedor = document.getElementById("listaSolicitudes");
    if (filtradas.length === 0) {
      contenedor.innerHTML = `<p class="stat-card">No se encontraron solicitudes con esos filtros.</p>`;
    } else {
      contenedor.innerHTML = filtradas
        .map((sol) => {
          const estadoTexto = {
            ABIERTA: "Abierta",
            ASIGNADA: "En curso",
            COMPLETADA: "Completada"
          }[sol.estado];

          const bloquePin =
            this.rolActual === "ADULTO_MAYOR" && sol.estado !== "COMPLETADA"
              ? `<div class="pin-box">Tu PIN de seguridad: <strong>${this.escapeHTML(sol.pin_seguridad)}</strong><br><small>(Entrégalo al voluntario al terminar)</small></div>`
              : sol.estado === "ASIGNADA"
              ? `<div class="pin-box">🔒 Esperando validación con PIN del solicitante</div>`
              : "";

          let botonAccion = "";
          if (sol.estado === "ABIERTA" && this.rolActual === "VOLUNTARIO") {
            botonAccion = `<button class="btn btn-primary" onclick="UI.manejarAceptar(${sol.id})">Aceptar Acompañamiento</button>`;
          } else if (sol.estado === "ASIGNADA") {
            botonAccion = `<button class="btn btn-success" onclick="UI.abrirModalCierre(${sol.id})">Ingresar PIN y Finalizar</button>`;
          }

          return `
            <article class="request-card">
              <div>
                <div class="card-top">
                  <span class="badge badge-${sol.estado}">${estadoTexto}</span>
                  <span class="category-tag">${this.escapeHTML(sol.categoria)}</span>
                </div>
                <h3 style="margin-top:10px;">${this.escapeHTML(sol.titulo)}</h3>
                <p class="request-desc">${this.escapeHTML(sol.descripcion)}</p>
              </div>

              <div class="meta-info">
                <span><strong>Solicita:</strong> ${this.escapeHTML(sol.solicitante)}</span>
                <span><strong>Barrio:</strong> ${this.escapeHTML(sol.barrio)} · <strong>Duración:</strong> ${sol.duracion_horas} hr(s)</span>
                ${sol.voluntario ? `<span><strong>Voluntario asignado:</strong> ${this.escapeHTML(sol.voluntario)}</span>` : ""}
              </div>

              ${bloquePin}
              ${botonAccion ? `<div class="card-actions">${botonAccion}</div>` : ""}
            </article>
          `;
        })
        .join("");
    }

    const contBitacoras = document.getElementById("listaBitacoras");
    contBitacoras.innerHTML = bitacoras
      .map(
        (b) => `
        <article class="bitacora-item">
          <div class="bitacora-header">
            <span><strong>${this.escapeHTML(b.voluntario)}</strong> apoyó a ${this.escapeHTML(b.solicitante)}</span>
            <span>${this.escapeHTML(b.fecha_cierre)} · +${b.horas} hr(s)</span>
          </div>
          <h4 style="margin-bottom:4px; color:#183e60;">${this.escapeHTML(b.solicitud_titulo)}</h4>
          <p style="font-size:0.95rem;">"${this.escapeHTML(b.resumen_apoyo)}"</p>
          <p style="margin-top:6px; font-size:0.9rem;">Calificación: ${"⭐".repeat(b.calificacion)}</p>
        </article>
      `
      )
      .join("");
  }
};

document.addEventListener("DOMContentLoaded", () => UI.init());
