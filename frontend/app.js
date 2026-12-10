const API = 'http://localhost:3000/api';

// ================= ELEMENTOS DEL DOM =================
const seccionLogin = document.getElementById('seccionLogin');
const seccionDashboard = document.getElementById('seccionDashboard');
const formLogin = document.getElementById('formLogin');
const formRegistro = document.getElementById('formRegistro');
const mensajeLogin = document.getElementById('mensajeLogin');
const menuLateral = document.getElementById('menuLateral');
const tituloVista = document.getElementById('tituloVista');

const fechaActualEl = document.getElementById('fechaActual');
if (fechaActualEl) {
    fechaActualEl.textContent = new Date().toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

// ================= LOGIN Y REGISTRO =================
document.getElementById('linkRegistro')?.addEventListener('click', (e) => {
    e.preventDefault();
    formLogin.classList.add('d-none');
    formRegistro.classList.remove('d-none');
    document.getElementById('subtituloLogin').textContent = 'Crea tu cuenta';
});

document.getElementById('linkLogin')?.addEventListener('click', (e) => {
    e.preventDefault();
    formRegistro.classList.add('d-none');
    formLogin.classList.remove('d-none');
    document.getElementById('subtituloLogin').textContent = 'Gestión de Clientes';
});

formRegistro.addEventListener('submit', async (e) => {
    e.preventDefault();
    const datos = {
        documento_identidad: document.getElementById('regDocumento').value,
        nombres: document.getElementById('regNombres').value,
        apellidos: document.getElementById('regApellidos').value,
        correo: document.getElementById('regCorreo').value,
        contrasena: document.getElementById('regContrasena').value
    };
    try {
        const resp = await fetch(`${API}/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
        const res = await resp.json();
        if (!resp.ok) throw new Error(res.mensaje);
        alert('¡Registro exitoso! Ya puedes iniciar sesión.');
        document.getElementById('linkLogin').click();
        formRegistro.reset();
    } catch (error) { alert(error.message); }
});

formLogin.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const btnSubmit = formLogin.querySelector('button[type="submit"]');
    const textoOriginal = btnSubmit.innerHTML;
    btnSubmit.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Ingresando...';
    btnSubmit.disabled = true;
    mensajeLogin.textContent = '';

    try {
        const respuesta = await fetch(`${API}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre_usuario: document.getElementById('usuario').value.trim(), contrasena: document.getElementById('contrasena').value })
        });
        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.mensaje || 'Error al iniciar sesión');

        sessionStorage.setItem('token', datos.token);
        sessionStorage.setItem('rol', datos.usuario.rol);
        sessionStorage.setItem('nombre_completo', datos.usuario.nombre_completo);
        iniciarDashboard();
    } catch (error) {
        mensajeLogin.textContent = error.message;
        btnSubmit.innerHTML = textoOriginal;
        btnSubmit.disabled = false;
    }
});

// ================= DASHBOARD E INICIO =================
let token = sessionStorage.getItem('token');
let rolUsuario = sessionStorage.getItem('rol');
let nombreCompleto = sessionStorage.getItem('nombre_completo');

function iniciarDashboard() {
    token = sessionStorage.getItem('token');
    rolUsuario = sessionStorage.getItem('rol');
    nombreCompleto = sessionStorage.getItem('nombre_completo');
    if (!token) return; 

    seccionLogin.classList.add('d-none');
    seccionDashboard.classList.remove('d-none');
    document.getElementById('nombreUsuarioSidebar').textContent = nombreCompleto;
    document.getElementById('rolUsuarioSidebar').textContent = rolUsuario;
    configurarMenuPorRol();
}

async function cerrarSesion() {
    if(token) {
        try {
            await fetch(`${API}/auth/logout`, { method: 'POST', headers: { 'Authorization': `Bearer ${token}` } });
        } catch(e) { console.log('Error al cerrar sesión en el servidor'); }
    }
    sessionStorage.clear();
    location.reload();
}

document.getElementById('btnCerrarSesion')?.addEventListener('click', cerrarSesion);

function configurarMenuPorRol() {
    menuLateral.innerHTML = `<li class="nav-item mb-2"><a href="#" class="nav-link text-white active" onclick="cambiarVista('dashboard')"><i class="bi bi-speedometer2 me-2"></i> Inicio</a></li>`;
    
    if (rolUsuario === 'Administrador') {
        menuLateral.innerHTML += `
            <li class="nav-item mb-2"><a href="#" class="nav-link text-white" onclick="cambiarVista('clientes')"><i class="bi bi-people me-2"></i> Clientes</a></li>
            <li class="nav-item mb-2"><a href="#" class="nav-link text-white" onclick="cambiarVista('usuarios')"><i class="bi bi-shield-lock me-2"></i> Usuarios</a></li>
            <li class="nav-item mb-2"><a href="#" class="nav-link text-white" onclick="cambiarVista('auditoria')"><i class="bi bi-journal-text me-2"></i> Auditoría</a></li>`;
    } else if (rolUsuario === 'Atencion al Cliente') {
        menuLateral.innerHTML += `
            <li class="nav-item mb-2"><a href="#" class="nav-link text-white" onclick="cambiarVista('clientes')"><i class="bi bi-person-lines-fill me-2"></i> Clientes</a></li>
            <li class="nav-item mb-2"><a href="#" class="nav-link text-white" onclick="cambiarVista('incidencias')"><i class="bi bi-headset me-2"></i> Incidencias</a></li>`;
    } else if (rolUsuario === 'Gerente de Marketing') {
        menuLateral.innerHTML += `
            <li class="nav-item mb-2"><a href="#" class="nav-link text-white" onclick="cambiarVista('analitica')"><i class="bi bi-bar-chart me-2"></i> Analítica</a></li>
            <li class="nav-item mb-2"><a href="#" class="nav-link text-white" onclick="cambiarVista('promociones')"><i class="bi bi-tags me-2"></i> Promociones</a></li>`;
    } else if (rolUsuario === 'Cliente') {
        menuLateral.innerHTML += `<li class="nav-item mb-2"><a href="#" class="nav-link text-white" onclick="cambiarVista('perfil')"><i class="bi bi-person-circle me-2"></i> Mi Perfil</a></li>`;
    }
    cambiarVista('dashboard');
}

function cambiarVista(vista) {
    document.querySelectorAll('main > div[id^="vista"]').forEach(el => el.classList.add('d-none'));
    document.querySelectorAll('#menuLateral .nav-link').forEach(el => el.classList.remove('active'));

    if (vista === 'dashboard') { document.getElementById('vistaDashboard').classList.remove('d-none'); tituloVista.textContent = "Panel Principal"; cargarDashboard(); }
    else if (vista === 'clientes') { document.getElementById('vistaClientes').classList.remove('d-none'); tituloVista.textContent = "Gestión de Clientes"; cargarClientes(); }
    else if (vista === 'incidencias') { document.getElementById('vistaIncidencias').classList.remove('d-none'); tituloVista.textContent = "Mesa de Ayuda"; cargarIncidencias(); }
    else if (vista === 'usuarios') { document.getElementById('vistaUsuarios').classList.remove('d-none'); tituloVista.textContent = "Control de Usuarios"; cargarUsuarios(); }
    else if (vista === 'auditoria') { document.getElementById('vistaAuditoria').classList.remove('d-none'); tituloVista.textContent = "Auditoría del Sistema"; cargarLogs(); }
    else if (vista === 'promociones') { document.getElementById('vistaPromociones').classList.remove('d-none'); tituloVista.textContent = "Campañas y Promociones"; cargarPromociones(); }
    else if (vista === 'analitica') { document.getElementById('vistaAnalitica').classList.remove('d-none'); tituloVista.textContent = "Analítica de Marketing"; cargarAnalitica(); }
    else if (vista === 'perfil') { document.getElementById('vistaMiPerfil').classList.remove('d-none'); tituloVista.textContent = "Mi Perfil"; cargarPerfilCliente(); }
}

// ================= LÓGICA DEL DASHBOARD =================
async function cargarDashboard() {
    document.getElementById('dashNombre').textContent = nombreCompleto;
    document.getElementById('dashRol').textContent = rolUsuario;

    if (rolUsuario === 'Cliente') {
        document.getElementById('resumenStaff').classList.add('d-none');
        document.getElementById('resumenCliente').classList.remove('d-none');
        try {
            const resp = await fetch(`${API}/analitica/mis-estadisticas`, { headers: { 'Authorization': `Bearer ${token}` } });
            const data = await resp.json();
            document.getElementById('dashMisVisitas').textContent = data.visitas;
            document.getElementById('dashMiGasto').textContent = `$${data.gasto}`;
            document.getElementById('dashMisPromos').textContent = data.promos;
        } catch (e) { console.error('Error al cargar estadísticas cliente'); }
    } else {
        document.getElementById('resumenCliente').classList.add('d-none');
        document.getElementById('resumenStaff').classList.remove('d-none');
        try {
            const resp = await fetch(`${API}/analitica/resumen`, { headers: { 'Authorization': `Bearer ${token}` } });
            const data = await resp.json();
            document.getElementById('dashTotalClientes').textContent = data.clientes;
            document.getElementById('dashVisitasHoy').textContent = data.visitas;
            document.getElementById('dashIncidencias').textContent = data.incidenciasAbiertas;
        } catch (e) { console.error('Error al cargar analítica staff'); }
    }
}

// ================= CLIENTES (Con Paginación y VIP) =================
const modalCliente = new bootstrap.Modal(document.getElementById('modalCliente'));
const modalVisita = new bootstrap.Modal(document.getElementById('modalVisita'));
const modalHistorial = new bootstrap.Modal(document.getElementById('modalHistorial'));

let paginaActual = 1;
document.getElementById('buscarCliente')?.addEventListener('input', () => { paginaActual = 1; cargarClientes(); });
document.getElementById('btnAnterior')?.addEventListener('click', () => { if(paginaActual > 1) { paginaActual--; cargarClientes(); } });
document.getElementById('btnSiguiente')?.addEventListener('click', () => { paginaActual++; cargarClientes(); });

async function cargarClientes() {
    try {
        const search = document.getElementById('buscarCliente')?.value || '';
        const resp = await fetch(`${API}/clientes?page=${paginaActual}&limit=5&search=${search}`, { headers: { 'Authorization': `Bearer ${token}` } });
        if (resp.status === 401) return cerrarSesion();
        
        const resultado = await resp.json();
        const clientes = resultado.data; 
        
        document.getElementById('infoPagina').textContent = `Página ${resultado.currentPage} de ${resultado.totalPages || 1}`;
        document.getElementById('btnAnterior').disabled = paginaActual === 1;
        document.getElementById('btnSiguiente').disabled = paginaActual >= resultado.totalPages;

        const tbody = document.getElementById('tablaClientes'); 
        tbody.innerHTML = '';

        if (clientes.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="text-center py-4">No hay clientes registrados.</td></tr>`;
            return;
        }

        clientes.forEach(c => {
            let botones = `
                <button class="btn btn-sm btn-outline-dark me-1" onclick="verHistorial(${c.id_cliente}, '${c.nombres}')" title="Ver Historial"><i class="bi bi-clock-history"></i></button>
                <button class="btn btn-sm btn-outline-primary me-1" onclick="prepararEdicion(${c.id_cliente})" title="Editar"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-sm btn-outline-success me-1" onclick="abrirModalVisita(${c.id_cliente})" title="Registrar Visita"><i class="bi bi-cash-coin"></i></button>
            `;
            if (rolUsuario === 'Administrador') {
                botones += `<button class="btn btn-sm btn-outline-danger" onclick="eliminarCliente(${c.id_cliente})" title="Eliminar"><i class="bi bi-trash"></i></button>`;
            }

            const esVip = c.total_gastado >= 500;
            const badgeVip = esVip ? '<span class="badge bg-warning text-dark ms-2"><i class="bi bi-star-fill"></i> VIP</span>' : '';

            tbody.innerHTML += `
                <tr>
                    <td>${c.documento_identidad}</td>
                    <td>${c.nombres} ${badgeVip}</td>
                    <td>${c.apellidos}</td>
                    <td class="fw-bold text-success">$${c.total_gastado}</td>
                    <td>${botones}</td>
                </tr>
            `;
        });
    } catch (error) { console.error(error); }
}

document.getElementById('btnNuevoCliente')?.addEventListener('click', () => {
    document.getElementById('formCliente').reset();
    document.getElementById('idCliente').value = '';
    document.getElementById('tituloModalCliente').textContent = 'Registrar Nuevo Cliente';
});

document.getElementById('btnGuardar')?.addEventListener('click', async () => {
    const id = document.getElementById('idCliente').value;
    const data = {
        documento_identidad: document.getElementById('documento').value,
        nombres: document.getElementById('nombres').value,
        apellidos: document.getElementById('apellidos').value,
        telefono: document.getElementById('telefono').value,
        correo: document.getElementById('correo').value,
        direccion: document.getElementById('direccion').value
    };
    try {
        const resp = await fetch(id ? `${API}/clientes/${id}` : `${API}/clientes`, {
            method: id ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(data)
        });
        const res = await resp.json();
        if (!resp.ok) throw new Error(res.mensaje);
        alert(res.mensaje);
        modalCliente.hide(); cargarClientes();
    } catch (error) { alert('Error: ' + error.message); }
});

async function prepararEdicion(id) {
    const resp = await fetch(`${API}/clientes?limit=1000`, { headers: { 'Authorization': `Bearer ${token}` } });
    const resultado = await resp.json();
    const c = resultado.data.find(cli => cli.id_cliente === id);
    if (c) {
        document.getElementById('idCliente').value = c.id_cliente;
        document.getElementById('documento').value = c.documento_identidad;
        document.getElementById('nombres').value = c.nombres;
        document.getElementById('apellidos').value = c.apellidos;
        document.getElementById('telefono').value = c.telefono || '';
        document.getElementById('correo').value = c.correo || '';
        document.getElementById('direccion').value = c.direccion || '';
        document.getElementById('tituloModalCliente').textContent = 'Editar Cliente';
        modalCliente.show();
    }
}

async function eliminarCliente(id) {
    if (!confirm('¿Seguro que deseas desactivar este cliente?')) return;
    await fetch(`${API}/clientes/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
    cargarClientes();
}

// ================= VISITAS E HISTORIAL =================
function abrirModalVisita(id) { 
    document.getElementById('formVisita').reset(); 
    document.getElementById('visitaIdCliente').value = id; 
    modalVisita.show(); 
}

document.getElementById('btnGuardarVisita')?.addEventListener('click', async () => {
    const id = document.getElementById('visitaIdCliente').value;
    const monto = document.getElementById('visitaMonto').value;
    const selectPrefs = document.getElementById('visitaPreferencias');
    const preferencias = Array.from(selectPrefs.selectedOptions).map(opt => parseInt(opt.value));
    
    try {
        const resp = await fetch(`${API}/visitas`, { 
            method: 'POST', 
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, 
            body: JSON.stringify({ id_cliente: id, monto_gastado: monto, preferencias: preferencias })
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.mensaje);
        alert('Visita y preferencias registradas con éxito'); 
        modalVisita.hide();
    } catch (error) { alert('Error: ' + error.message); }
});

async function verHistorial(idCliente, nombre) {
    document.getElementById('historialClienteNombre').textContent = nombre;
    const tbody = document.getElementById('tablaHistorialVisitas');
    tbody.innerHTML = '<tr><td colspan="2" class="text-center">Cargando...</td></tr>';
    modalHistorial.show();

    try {
        const resp = await fetch(`${API}/visitas/cliente/${idCliente}`, { headers: { 'Authorization': `Bearer ${token}` } });
        const visitas = await resp.json();
        tbody.innerHTML = '';
        if(visitas.length === 0) {
            tbody.innerHTML = '<tr><td colspan="2" class="text-center text-muted">No hay visitas registradas.</td></tr>';
            return;
        }
        visitas.forEach(v => {
            tbody.innerHTML += `<tr><td>${new Date(v.fecha_visita).toLocaleString()}</td><td class="fw-bold text-success">$${v.monto_gastado}</td></tr>`;
        });
    } catch (e) { tbody.innerHTML = '<tr><td colspan="2">Error al cargar</td></tr>'; }
}

// ================= USUARIOS Y AUDITORÍA =================
async function cargarUsuarios() {
    try {
        const resp = await fetch(`${API}/usuarios`, { headers: { 'Authorization': `Bearer ${token}` } });
        const data = await resp.json();
        const tbody = document.getElementById('tablaUsuarios'); tbody.innerHTML = '';
        data.forEach(u => {
            const estadoTxt = u.activo ? '<span class="badge bg-success">Activo</span>' : '<span class="badge bg-danger">Inactivo</span>';
            const btnEstado = u.activo 
                ? `<button class="btn btn-sm btn-outline-danger" onclick="cambiarEstadoUsuario(${u.id_usuario}, false)">Desactivar</button>` 
                : `<button class="btn btn-sm btn-outline-success" onclick="cambiarEstadoUsuario(${u.id_usuario}, true)">Activar</button>`;
            tbody.innerHTML += `<tr><td>${u.nombre_usuario}</td><td>${u.nombre_completo}</td><td><span class="badge bg-secondary">${u.rol}</span></td><td>${estadoTxt}</td><td>${btnEstado}</td></tr>`;
        });
    } catch (e) { console.error(e); }
}

async function cambiarEstadoUsuario(id, activo) {
    await fetch(`${API}/usuarios/${id}/estado`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ activo }) });
    cargarUsuarios();
}

async function cargarLogs() {
    try {
        const resp = await fetch(`${API}/usuarios/logs`, { headers: { 'Authorization': `Bearer ${token}` } });
        const logs = await resp.json();
        const tbody = document.getElementById('tablaLogs'); tbody.innerHTML = '';
        logs.forEach(l => {
            tbody.innerHTML += `<tr><td>${new Date(l.fecha).toLocaleString()}</td><td><strong>${l.nombre_completo}</strong> (${l.nombre_usuario})</td><td>${l.accion}</td></tr>`;
        });
    } catch (e) { console.error(e); }
}

// ================= INCIDENCIAS =================
const modalIncidencia = new bootstrap.Modal(document.getElementById('modalIncidencia'));

async function cargarIncidencias() {
    try {
        const resp = await fetch(`${API}/incidencias`, { headers: { 'Authorization': `Bearer ${token}` } });
        const data = await resp.json();
        const tbody = document.getElementById('tablaIncidencias'); tbody.innerHTML = '';
        data.forEach(i => {
            let badge = i.estado === 'ABIERTA' ? 'bg-danger' : (i.estado === 'EN_PROCESO' ? 'bg-warning text-dark' : 'bg-success');
            let btn = i.estado !== 'CERRADA' ? `<button class="btn btn-sm btn-success" onclick="cerrarIncidencia(${i.id_incidencia})">Cerrar Caso</button>` : 'Finalizado';
            tbody.innerHTML += `<tr><td>${i.nombres} ${i.apellidos}</td><td>${i.descripcion}</td><td>${i.agente}</td><td><span class="badge ${badge}">${i.estado}</span></td><td>${btn}</td></tr>`;
        });

        const respC = await fetch(`${API}/clientes?limit=1000`, { headers: { 'Authorization': `Bearer ${token}` } });
        const resC = await respC.json();
        const select = document.getElementById('incidenciaCliente');
        if(select) select.innerHTML = resC.data.map(c => `<option value="${c.id_cliente}">${c.nombres} ${c.apellidos}</option>`).join('');
    } catch (e) { console.error(e); }
}

document.getElementById('btnGuardarIncidencia')?.addEventListener('click', async () => {
    const id_cliente = document.getElementById('incidenciaCliente').value;
    const descripcion = document.getElementById('incidenciaDesc').value;
    if(!descripcion) return alert('Escribe una descripción');
    await fetch(`${API}/incidencias`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ id_cliente, descripcion }) });
    alert('Incidencia creada'); 
    modalIncidencia.hide(); document.getElementById('formIncidencia').reset(); cargarIncidencias();
});

async function cerrarIncidencia(id) {
    await fetch(`${API}/incidencias/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ estado: 'CERRADA' }) });
    cargarIncidencias();
}

// ================= PROMOCIONES Y ANALÍTICA =================
let miGrafico;

async function cargarAnalitica() {
    try {
        const resp = await fetch(`${API}/analitica/resumen`, { headers: { 'Authorization': `Bearer ${token}` } });
        const data = await resp.json();
        document.getElementById('statClientes').textContent = data.clientes;
        document.getElementById('statVisitas').textContent = data.visitas;
        document.getElementById('statDinero').textContent = `$${data.dinero}`;
        document.getElementById('statIncidencias').textContent = data.incidenciasAbiertas;

        const ctx = document.getElementById('graficoTopClientes').getContext('2d');
        if (miGrafico) miGrafico.destroy();
        miGrafico = new Chart(ctx, {
            type: 'bar',
            data: { labels: data.topClientes.map(c => c.nombres), datasets: [{ label: 'Gasto Total ($)', data: data.topClientes.map(c => c.total_gastado), backgroundColor: '#0d6efd', borderRadius: 5 }] },
            options: { responsive: true, plugins: { legend: { display: false } } }
        });
    } catch (e) { console.error(e); }
}

async function cargarPromociones() {
    try {
        const resp = await fetch(`${API}/promociones`, { headers: { 'Authorization': `Bearer ${token}` } });
        const data = await resp.json();
        const tbody = document.getElementById('tablaPromociones'); tbody.innerHTML = '';
        data.forEach(p => {
            const btnAsignar = `<button class="btn btn-sm btn-outline-warning" onclick="asignarPromoVip(${p.id_promocion})"><i class="bi bi-star"></i> Enviar a VIPs</button>`;
            tbody.innerHTML += `<tr><td class="fw-bold">${p.nombre}</td><td>${p.descripcion}</td><td>${p.fecha_inicio.split('T')[0]}</td><td>${p.fecha_fin.split('T')[0]}</td><td><span class="badge bg-primary">${p.estado}</span></td><td>${btnAsignar}</td></tr>`;
        });
    } catch (e) { console.error(e); }
}

async function asignarPromoVip(idPromo) {
    if(!confirm('¿Asignar esta promoción a todos los clientes VIP (Gasto > $500)?')) return;
    try {
        const resp = await fetch(`${API}/promociones/${idPromo}/asignar-vip`, { method: 'POST', headers: { 'Authorization': `Bearer ${token}` } });
        const data = await resp.json();
        alert(data.mensaje);
    } catch (e) { alert('Error al asignar'); }
}

document.getElementById('formPromocion')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = { nombre: document.getElementById('promoNombre').value, descripcion: document.getElementById('promoDesc').value, fecha_inicio: document.getElementById('promoInicio').value, fecha_fin: document.getElementById('promoFin').value };
    await fetch(`${API}/promociones`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(data) });
    alert('Promoción creada'); 
    modalPromocion.hide(); document.getElementById('formPromocion').reset(); cargarPromociones();
});

// ================= PERFIL CLIENTE =================
async function cargarPerfilCliente() {
    try {
        const resp = await fetch(`${API}/clientes?limit=1`, { headers: { 'Authorization': `Bearer ${token}` } });
        const res = await resp.json();
        if (res.data.length > 0) document.getElementById('perfilNombre').textContent = res.data[0].nombres;

        const respPromos = await fetch(`${API}/promociones/mis-promociones`, { headers: { 'Authorization': `Bearer ${token}` } });
        const promos = await respPromos.json();
        const lista = document.getElementById('listaMisPromociones');
        lista.innerHTML = '';
        if (promos.length === 0) {
            lista.innerHTML = '<li class="list-group-item text-muted">No tienes promociones asignadas aún. ¡Sigue visitándonos!</li>';
        } else {
            promos.forEach(p => {
                lista.innerHTML += `<li class="list-group-item d-flex justify-content-between align-items-center"><div><strong>${p.nombre}</strong><br><small class="text-muted">${p.descripcion}</small></div><span class="badge bg-success rounded-pill">Activa</span></li>`;
            });
        }
    } catch (e) { console.error(e); }
}

// ================= INICIALIZACIÓN =================
if (token) {
    iniciarDashboard();
}