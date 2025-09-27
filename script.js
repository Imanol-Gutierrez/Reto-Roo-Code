// Configuración de la API
const API_BASE_URL = 'http://localhost:3000/api';

// Estado de la aplicación
let isSubmitting = false;

// Inicialización cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    // Configurar el formulario
    const appointmentForm = document.getElementById('appointmentForm');
    appointmentForm.addEventListener('submit', handleFormSubmit);

    // Configurar validación en tiempo real
    setupRealTimeValidation();

    // Configurar el botón de verificar disponibilidad
    const checkAvailabilityBtn = document.getElementById('checkAvailabilityBtn');
    checkAvailabilityBtn.addEventListener('click', checkAvailability);

    // Cargar citas existentes
    loadAppointments();

    // Configurar fecha mínima (no permitir fechas pasadas)
    setMinimumDate();
}

function setupRealTimeValidation() {
    const fields = ['client_name', 'date', 'time', 'service_type'];

    fields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        field.addEventListener('blur', () => validateField(fieldId));
        field.addEventListener('input', () => clearFieldError(fieldId));
    });
}

function setMinimumDate() {
    const dateField = document.getElementById('date');
    const today = new Date().toISOString().split('T')[0];
    dateField.min = today;
}

function validateField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorElement = document.getElementById(`${fieldId}_error`);

    let isValid = true;
    let errorMessage = '';

    switch(fieldId) {
        case 'client_name':
            if (!field.value.trim()) {
                isValid = false;
                errorMessage = 'El nombre del cliente es requerido';
            } else if (field.value.trim().length < 2) {
                isValid = false;
                errorMessage = 'El nombre debe tener al menos 2 caracteres';
            }
            break;

        case 'date':
            if (!field.value) {
                isValid = false;
                errorMessage = 'La fecha es requerida';
            } else {
                const selectedDate = new Date(field.value);
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                if (selectedDate < today) {
                    isValid = false;
                    errorMessage = 'No se pueden seleccionar fechas pasadas';
                }
            }
            break;

        case 'time':
            if (!field.value) {
                isValid = false;
                errorMessage = 'La hora es requerida';
            }
            break;

        case 'service_type':
            if (!field.value) {
                isValid = false;
                errorMessage = 'Debe seleccionar un tipo de servicio';
            }
            break;
    }

    if (!isValid) {
        showFieldError(fieldId, errorMessage);
        return false;
    } else {
        clearFieldError(fieldId);
        return true;
    }
}

function showFieldError(fieldId, message) {
    const errorElement = document.getElementById(`${fieldId}_error`);
    errorElement.textContent = message;
    document.getElementById(fieldId).classList.add('error');
}

function clearFieldError(fieldId) {
    const errorElement = document.getElementById(`${fieldId}_error`);
    errorElement.textContent = '';
    document.getElementById(fieldId).classList.remove('error');
}

function validateForm() {
    const fields = ['client_name', 'date', 'time', 'service_type'];
    let isValid = true;

    fields.forEach(fieldId => {
        if (!validateField(fieldId)) {
            isValid = false;
        }
    });

    return isValid;
}

async function handleFormSubmit(e) {
    e.preventDefault();

    if (isSubmitting) return;

    // Validar formulario
    if (!validateForm()) {
        showMessage('Por favor, corrija los errores en el formulario', 'error');
        return;
    }

    isSubmitting = true;
    const submitBtn = document.getElementById('submitBtn');
    const originalText = submitBtn.textContent;

    // Mostrar loading
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="loading"></span> Creando Cita...';

    try {
        // Preparar datos
        const formData = {
            client_name: document.getElementById('client_name').value.trim(),
            date: document.getElementById('date').value,
            time: document.getElementById('time').value,
            service_type: document.getElementById('service_type').value
        };

        // Enviar a la API
        const response = await fetch(`${API_BASE_URL}/appointments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData)
        });

        const result = await response.json();

        if (response.ok) {
            showMessage('¡Cita creada exitosamente!', 'success');
            document.getElementById('appointmentForm').reset();
            clearAllFieldErrors();
            await loadAppointments(); // Recargar la lista
        } else {
            if (response.status === 409) {
                showMessage('Ya existe una cita para esta fecha y hora. Por favor, elija otro horario.', 'error');
            } else if (response.status === 400) {
                showMessage(`Error de validación: ${result.message}`, 'error');
            } else {
                showMessage('Error al crear la cita. Por favor, inténtelo de nuevo.', 'error');
            }
        }

    } catch (error) {
        console.error('Error:', error);
        showMessage('Error de conexión. Verifique que el servidor esté funcionando.', 'error');
    } finally {
        // Restaurar botón
        isSubmitting = false;
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

async function checkAvailability() {
    const date = document.getElementById('date').value;
    const time = document.getElementById('time').value;

    if (!date || !time) {
        showMessage('Por favor, seleccione fecha y hora para verificar disponibilidad', 'warning');
        return;
    }

    const checkBtn = document.getElementById('checkAvailabilityBtn');
    const originalText = checkBtn.textContent;

    checkBtn.disabled = true;
    checkBtn.innerHTML = '<span class="loading"></span> Verificando...';

    try {
        const response = await fetch(`${API_BASE_URL}/appointments/check-availability?date=${date}&time=${time}`);

        if (!response.ok) {
            throw new Error('Error al verificar disponibilidad');
        }

        const result = await response.json();

        if (result.available) {
            showMessage(`✅ ${result.message}`, 'success');
        } else {
            showMessage(`❌ ${result.message}`, 'error');
        }

    } catch (error) {
        console.error('Error:', error);
        showMessage('Error al verificar disponibilidad. Intente de nuevo.', 'error');
    } finally {
        checkBtn.disabled = false;
        checkBtn.textContent = originalText;
    }
}

function showMessage(message, type) {
    const container = document.getElementById('messageContainer');

    container.textContent = message;
    container.className = `message-container message-${type}`;

    // Auto-ocultar después de 5 segundos
    setTimeout(() => {
        container.textContent = '';
        container.className = 'message-container';
    }, 5000);
}

function clearAllFieldErrors() {
    const fields = ['client_name', 'date', 'time', 'service_type'];
    fields.forEach(fieldId => clearFieldError(fieldId));
}

async function loadAppointments() {
    try {
        const response = await fetch(`${API_BASE_URL}/appointments`);
        const result = await response.json();

        if (response.ok) {
            displayAppointments(result.data || []);
        } else {
            console.error('Error al cargar citas:', result);
        }
    } catch (error) {
        console.error('Error de conexión:', error);
    }
}

function displayAppointments(appointments) {
    const tbody = document.getElementById('appointmentsTableBody');

    if (!appointments || appointments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--gray-500);">No hay citas agendadas</td></tr>';
        return;
    }

    tbody.innerHTML = appointments.map(appointment => `
        <tr>
            <td>${escapeHtml(appointment.client_name)}</td>
            <td>${formatDate(appointment.date)}</td>
            <td>${appointment.time}</td>
            <td><span class="service-badge service-${appointment.service_type.toLowerCase().replace(' ', '-').replace('í', 'i')}">${appointment.service_type}</span></td>
            <td>
                <button class="btn-delete" onclick="deleteAppointment('${appointment.id}')">
                    Eliminar
                </button>
            </td>
        </tr>
    `).join('');
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

async function deleteAppointment(id) {
    if (!confirm('¿Está seguro de que desea eliminar esta cita?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/appointments/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            showMessage('Cita eliminada exitosamente', 'success');
            await loadAppointments(); // Recargar la lista
        } else {
            showMessage('Error al eliminar la cita', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showMessage('Error de conexión al eliminar la cita', 'error');
    }
}

// Funcionalidad adicional para mejorar UX
document.addEventListener('DOMContentLoaded', function() {
    // Auto-focus en el primer campo
    document.getElementById('client_name').focus();

    // Prevenir envío con Enter en campos de fecha y hora
    document.getElementById('date').addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            document.getElementById('time').focus();
        }
    });

    document.getElementById('time').addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            document.getElementById('service_type').focus();
        }
    });
});