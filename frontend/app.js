const API = 'http://localhost:3000/api';

// Elementos del Login
const formLogin = document.getElementById('formLogin');
const seccionLogin = document.getElementById('seccionLogin');
const seccionDashboard = document.getElementById('seccionDashboard');
const mensajeLogin = document.getElementById('mensajeLogin');

// Sesión
let token = sessionStorage.getItem('token');
let rolUsuario = sessionStorage.getItem('rol');
let nombreCompleto = sessionStorage.getItem('nombre_completo');

// Elementos del Dashboard
const menuLateral = document.getElementById('menuLateral');
const tituloVista = document.getElementById('tituloVista');

// Fecha actual en el header
document.getElementById('fechaActual').textContent = new Date().toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

// ================= LOGIN =================
formLogin.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const nombre_usuario = document.getElementById('usuario').value;
    const contrasena = document.getElementById('contrasena').value;

    try {
        const respuesta = await fetch(`${API}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre_usuario, contrasena })
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) throw new Error(datos.mensaje || 'Error al iniciar sesión');

        // Guardar sesión
        token = datos.token;
        rolUsuario = datos.usuario.rol;
        nombreCompleto = datos.usuario.nombre_completo;
        
        sessionStorage.setItem('token', token);
        sessionStorage.setItem('rol', rolUsuario);
        sessionStorage.setItem('nombre_completo', nombreCompleto);

        iniciarDashboard();
    } catch (error) {
        mensajeLogin.textContent = error.message;
    }
});

// ================= DASHBOARD E INICIO =================
function iniciarDashboard() {
    seccionLogin.classList.add('d-none');
    seccionDashboard.classList.remove('d-none');
    
    document.getElementById('nombreUsuarioSidebar').textContent = nombreCompleto;
    document.getElementById('rolUsuarioSidebar').textContent = rolUsuario;

    configurarMenuPorRol();
}

function cerrarSesion() {
    sessionStorage.clear();
    location.reload();
}

document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesion);

// Configurar menú lateral según el rol
function configurarMenuPorRol() {
    menuLateral.innerHTML = ''; // Limpiar menú

    // Items base (Todos pueden ver su inicio)
    menuLateral.innerHTML += `
        <li class="nav-item mb-2">
            <a href="#" class="nav-link text-white active" onclick="cambiarVista('dashboard')">
                <i class="bi bi-speedometer2 me-2"></i> Dashboard
            </a>
        </li>
    `;

    if (rolUsuario === 'Administrador' || rolUsuario === 'Atencion al Cliente') {
        menuLateral.innerHTML += `
            <li class="nav-item mb-2">
                <a href="#" class="nav-link text-white" onclick="cambiarVista('clientes')">
                    <i class="bi bi-people me-2"></i> Gestión de Clientes
                </a>
            </li>
        `;
    }

    if (rolUsuario === 'Gerente de Marketing') {
        menuLateral.innerHTML += `
            <li class="nav-item mb-2">
                <a href="#" class="nav-link text-white" onclick="cambiarVista('analitica')">
                    <i class="bi bi-bar-chart me-2"></i> Analítica y Promociones
                </a>
            </li>
        `;
    }

    if (rolUsuario === 'Cliente') {
        menuLateral.innerHTML += `
            <li class="nav-item mb-2">
                <a href="#" class="nav-link text-white" onclick="cambiarVista('perfil')">
                    <i class="bi bi-person-circle me-2"></i> Mi Perfil
                </a>
            </li>
        `;
    }
    
    // Iniciar en la vista por defecto
    if (rolUsuario === 'Cliente') cambiarVista('perfil');
    else if (rolUsuario === 'Gerente de Marketing') cambiarVista('analitica');
    else cambiarVista('clientes');
}

// Cambiar entre las vistas del dashboard
function cambiarVista(vista) {
    // Ocultar todas las vistas
    document.querySelectorAll('main > div[id^="vista"]').forEach(el => el.classList.add('d-none'));
    
    // Resetear menú activo
    document.querySelectorAll('#menuLateral .nav-link').forEach(el => el.classList.remove('active'));

    if (vista === 'clientes') {
        document.getElementById('vistaClientes').classList.remove('d-none');
        tituloVista.textContent = "Gestión de Clientes";
        cargarClientes();
    } else if (vista === 'analitica') {
        document.getElementById('vistaAnalitica').classList.remove('d-none');
        tituloVista.textContent = "Analítica de Marketing";
    } else if (vista === 'perfil') {
        document.getElementById('vistaMiPerfil').classList.remove('d-none');
        tituloVista.textContent = "Mi Área Personal";
    } else {
        tituloVista.textContent = "Panel de Control";
    }
}

// ================= CLIENTES CRUD =================
const formCliente = document.getElementById('formCliente');
const tablaClientes = document.getElementById('tablaClientes');
const modalCliente = new bootstrap.Modal(document.getElementById('modalCliente'));

async function cargarClientes() {
    try {
        const respuesta = await fetch(`${API}/clientes`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (respuesta.status === 401) return cerrarSesion();
        
        const clientes = await respuesta.json();
        tablaClientes.innerHTML = '';

        if (clientes.length === 0) {
            tablaClientes.innerHTML = `<tr><td colspan="6" class="text-center">No hay clientes registrados.</td></tr>`;
            return;
        }

        clientes.forEach(cliente => {
            const fila = document.createElement('tr');
            fila.innerHTML = `
                <td>${cliente.documento_identidad}</td>
                <td>${cliente.nombres}</td>
                <td>${cliente.apellidos}</td>
                <td>${cliente.telefono || '-'}</td>
                <td>${cliente.correo || '-'}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="prepararEdicion(${cliente.id_cliente})"><i class="bi bi-pencil"></i></button>
                    <button class="btn btn-sm btn-outline-danger" onclick="eliminarCliente(${cliente.id_cliente})"><i class="bi bi-trash"></i></button>
                </td>
            `;
            tablaClientes.appendChild(fila);
        });
    } catch (error) {
        console.error(error);
    }
}

// Abrir modal para nuevo
document.getElementById('btnNuevoCliente').addEventListener('click', () => {
    formCliente.reset();
    document.getElementById('idCliente').value = '';
    document.getElementById('tituloModalCliente').textContent = 'Registrar Nuevo Cliente';
});

// Guardar (Crear o Editar)
document.getElementById('btnGuardar').addEventListener('click', async () => {
    const id = document.getElementById('idCliente').value;
    const cliente = {
        documento_identidad: document.getElementById('documento').value,
        nombres: document.getElementById('nombres').value,
        apellidos: document.getElementById('apellidos').value,
        telefono: document.getElementById('telefono').value,
        correo: document.getElementById('correo').value,
        direccion: document.getElementById('direccion').value
    };

    try {
        const respuesta = await fetch(id ? `${API}/clientes/${id}` : `${API}/clientes`, {
            method: id ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(cliente)
        });

        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.mensaje);

        alert(datos.mensaje);
        modalCliente.hide();
        cargarClientes();
    } catch (error) {
        alert('Error: ' + error.message);
    }
});

async function prepararEdicion(id) {
    // Como el backend devuelve la lista, buscamos al cliente localmente
    const respuesta = await fetch(`${API}/clientes`, { headers: { 'Authorization': `Bearer ${token}` } });
    const clientes = await respuesta.json();
    const cliente = clientes.find(c => c.id_cliente === id);
    
    if (cliente) {
        document.getElementById('idCliente').value = cliente.id_cliente;
        document.getElementById('documento').value = cliente.documento_identidad;
        document.getElementById('nombres').value = cliente.nombres;
        document.getElementById('apellidos').value = cliente.apellidos;
        document.getElementById('telefono').value = cliente.telefono || '';
        document.getElementById('correo').value = cliente.correo || '';
        document.getElementById('direccion').value = cliente.direccion || '';
        
        document.getElementById('tituloModalCliente').textContent = 'Editar Cliente';
        modalCliente.show();
    }
}

async function eliminarCliente(id) {
    if (!confirm('¿Seguro que deseas desactivar este cliente?')) return;
    try {
        const respuesta = await fetch(`${API}/clientes/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const datos = await respuesta.json();
        alert(datos.mensaje);
        cargarClientes();
    } catch (error) {
        alert('Error al eliminar');
    }
}

// Verificar sesión al cargar
if (token && rolUsuario) {
    iniciarDashboard();
}
    formCliente.reset();
    document.getElementById('idCliente').value = '';

    tituloFormulario.textContent = 'Registrar cliente';
    btnGuardar.textContent = 'Registrar cliente';
    btnCancelar.classList.add('d-none');
}

btnCancelar.addEventListener('click', limpiarFormulario);

// CERRAR SESIÓN
btnCerrarSesion.addEventListener('click', () => cerrarSesion());

// RECUPERAR SESIÓN
if (token && rolUsuario) {
    seccionLogin.classList.add('d-none');
    seccionClientes.classList.remove('d-none');
    aplicarPermisos();
    cargarClientes();
} else {
    cerrarSesion();
}
