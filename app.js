/* ================================================
   LESTER COLCHONES — Lead Capture System
   Application Logic con Firebase Firestore
   ================================================ */

// ----- State -----
let currentView = 'form';
let currentStep = 1;
let leads = [];
let selectedTemperature = 'Warm';
let db = null; // Firestore reference
let firebaseReady = false;

// ----- DOM Ready -----
document.addEventListener('DOMContentLoaded', () => {
  initFirebase();
  renderIcons();
  updateUI();
});

// ----- Firebase Init -----
function initFirebase() {
  try {
    // Verificar que la config tenga valores reales
    if (typeof firebaseConfig !== 'undefined' && 
        firebaseConfig.apiKey && 
        firebaseConfig.apiKey !== 'TU_API_KEY_AQUI') {
      
      firebase.initializeApp(firebaseConfig);
      db = firebase.firestore();
      firebaseReady = true;
      console.log('🔥 Firebase conectado exitosamente');
      
      // Cargar leads desde Firestore
      loadLeadsFromFirestore();
    } else {
      console.warn('⚠️ Firebase no configurado. Usando localStorage como respaldo.');
      firebaseReady = false;
      loadLeadsFromLocal();
    }
  } catch (error) {
    console.error('❌ Error inicializando Firebase:', error);
    firebaseReady = false;
    loadLeadsFromLocal();
  }
}

// ----- Lucide Icons -----
function renderIcons() {
  if (window.lucide) {
    lucide.createIcons();
  }
}

// ====================================================
//  DATA LAYER — Firebase Firestore + localStorage
// ====================================================

// --- Cargar desde Firestore ---
function loadLeadsFromFirestore() {
  db.collection('leads')
    .orderBy('timestamp', 'desc')
    .get()
    .then((querySnapshot) => {
      leads = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        leads.push({ ...data, firebaseId: doc.id });
      });
      // Sincronizar con localStorage como respaldo
      localStorage.setItem('lester_expo_leads', JSON.stringify(leads));
      updateLeadCounts();
      console.log(`✅ ${leads.length} leads cargados desde Firebase`);
      
      // Si estamos en el dashboard, re-renderizar
      if (currentView === 'dashboard') {
        renderDashboard();
      }
    })
    .catch((error) => {
      console.error('Error cargando desde Firebase:', error);
      // Fallback a localStorage
      loadLeadsFromLocal();
    });
}

// --- Cargar desde localStorage (fallback) ---
function loadLeadsFromLocal() {
  try {
    const saved = localStorage.getItem('lester_expo_leads');
    if (saved) {
      leads = JSON.parse(saved);
    }
  } catch (e) {
    console.warn('Error loading leads:', e);
    leads = [];
  }
  updateLeadCounts();
}

// --- Guardar lead ---
function saveLeadToFirestore(leadData) {
  if (!firebaseReady || !db) return;

  const firestoreData = {
    nombre: leadData.nombre,
    empresa: leadData.empresa,
    telefono: leadData.telefono,
    email: leadData.email,
    interes: leadData.interes,
    temperatura: leadData.temperatura,
    notas: leadData.notas,
    fecha: leadData.fecha,
    timestamp: firebase.firestore.FieldValue.serverTimestamp()
  };

  db.collection('leads')
    .add(firestoreData)
    .then((docRef) => {
      console.log('✅ Lead guardado en Firebase con ID:', docRef.id);
      // Actualizar el ID de Firebase en el array local
      const idx = leads.findIndex(l => l.id === leadData.id);
      if (idx >= 0) {
        leads[idx].firebaseId = docRef.id;
        localStorage.setItem('lester_expo_leads', JSON.stringify(leads));
      }
    })
    .catch((error) => {
      console.error('❌ Error guardando en Firebase:', error);
      showFirebaseError('Error al guardar en la nube. Los datos se guardaron localmente.');
    });
}

// --- Eliminar lead ---
function deleteLeadFromFirestore(firebaseId) {
  if (!firebaseReady || !db || !firebaseId) return;

  db.collection('leads')
    .doc(firebaseId)
    .delete()
    .then(() => {
      console.log('✅ Lead eliminado de Firebase');
    })
    .catch((error) => {
      console.error('❌ Error eliminando de Firebase:', error);
    });
}

// --- Guardar en localStorage ---
function saveLeadsLocal() {
  localStorage.setItem('lester_expo_leads', JSON.stringify(leads));
  updateLeadCounts();
}

// --- Mostrar error de Firebase ---
function showFirebaseError(msg) {
  const banner = document.getElementById('successBanner');
  if (banner) {
    banner.style.display = 'flex';
    banner.style.background = '#fef2f2';
    banner.style.borderColor = '#fecaca';
    banner.style.color = '#b91c1c';
    banner.querySelector('span').textContent = msg;
    setTimeout(() => {
      banner.style.display = 'none';
      // Resetear estilos
      banner.style.background = '';
      banner.style.borderColor = '';
      banner.style.color = '';
    }, 4000);
  }
}

// ====================================================
//  UI LOGIC
// ====================================================

function updateLeadCounts() {
  const navCount = document.getElementById('leadCountNav');
  const dashCount = document.getElementById('leadCountDash');
  if (navCount) navCount.textContent = leads.length;
  if (dashCount) dashCount.textContent = leads.length;
}

// ----- View Switching -----
function switchView(view) {
  currentView = view;
  
  const viewForm = document.getElementById('viewForm');
  const viewDashboard = document.getElementById('viewDashboard');
  const navCaptura = document.getElementById('navCaptura');
  const navDashboard = document.getElementById('navDashboard');

  if (view === 'form') {
    viewForm.style.display = '';
    viewForm.classList.add('view-active');
    viewDashboard.style.display = 'none';
    navCaptura.classList.add('active');
    navDashboard.classList.remove('active');
    goToStep(1);
  } else {
    viewForm.style.display = 'none';
    viewDashboard.style.display = '';
    navCaptura.classList.remove('active');
    navDashboard.classList.add('active');
    
    // Recargar desde Firebase si está disponible
    if (firebaseReady) {
      loadLeadsFromFirestore();
    }
    renderDashboard();
  }
  renderIcons();
}

// ----- Step Navigation -----
function goToStep(step) {
  currentStep = step;
  
  document.getElementById('step1').style.display = step === 1 ? '' : 'none';
  document.getElementById('step2').style.display = step === 2 ? '' : 'none';
  document.getElementById('step3').style.display = step === 3 ? '' : 'none';

  if (step === 3) {
    populateQualifySummary();
    updateEmailButtonState();
  }

  renderIcons();
}

// ----- Form Handling (Step 1) -----
function handleClientSubmit(e) {
  e.preventDefault();
  goToStep(2);
}

// ----- Qualify Summary (Step 3) -----
function populateQualifySummary() {
  const nombre = document.getElementById('inputNombre').value;
  const empresa = document.getElementById('inputEmpresa').value;
  const telefono = document.getElementById('inputTelefono').value;
  const email = document.getElementById('inputEmail').value;
  const interes = document.getElementById('inputInteres').value;
  
  document.getElementById('summaryNombre').textContent = nombre;
  document.getElementById('summaryDetail').textContent = 
    (empresa || 'Sin empresa') + ' • ' + telefono;
  
  const emailEl = document.getElementById('summaryEmail');
  emailEl.textContent = email || '';
  emailEl.style.display = email ? '' : 'none';
  
  document.getElementById('summaryInteres').textContent = interes;
}

// ----- Temperature Selection -----
function setTemperature(temp) {
  selectedTemperature = temp;
  
  document.querySelectorAll('.temp-btn').forEach(btn => {
    if (btn.dataset.temp === temp) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

// ----- Email Button State -----
function updateEmailButtonState() {
  const email = document.getElementById('inputEmail').value;
  const btn = document.getElementById('btnGuardarEmail');
  if (btn) {
    btn.disabled = !email;
    btn.title = !email ? 'El prospecto no proporcionó un correo' : 'Guarda el lead y abre el correo pre-llenado';
  }
}

// ----- Save Lead (Core) -----
function saveLeadData() {
  const newLead = {
    id: Date.now(),
    fecha: new Date().toLocaleString('es-MX'),
    nombre: document.getElementById('inputNombre').value,
    empresa: document.getElementById('inputEmpresa').value,
    telefono: document.getElementById('inputTelefono').value,
    email: document.getElementById('inputEmail').value,
    interes: document.getElementById('inputInteres').value,
    temperatura: selectedTemperature,
    notas: document.getElementById('inputNotas').value
  };

  // Agregar al array local
  leads.unshift(newLead);
  saveLeadsLocal();
  
  // 🔥 Guardar en Firebase
  saveLeadToFirestore(newLead);

  // Show success banner
  const banner = document.getElementById('successBanner');
  banner.style.display = 'flex';
  banner.style.background = '';
  banner.style.borderColor = '';
  banner.style.color = '';
  banner.querySelector('span').textContent = firebaseReady 
    ? 'Prospecto guardado en la nube ☁️ y en la base de datos local.'
    : 'Prospecto procesado e integrado a la base de datos.';
  
  // Reset form
  resetForm();
  goToStep(1);
  
  setTimeout(() => {
    banner.style.display = 'none';
  }, 3000);
}

function resetForm() {
  document.getElementById('clientForm').reset();
  document.getElementById('inputInteres').value = 'Colchones';
  document.getElementById('inputNotas').value = '';
  selectedTemperature = 'Warm';
  
  // Reset temperature buttons visually
  document.querySelectorAll('.temp-btn').forEach(btn => {
    if (btn.dataset.temp === 'Warm') {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

// ----- Qualify Submit (Solo Guardar) -----
function handleQualifySubmit(e) {
  e.preventDefault();
  saveLeadData();
}

// ----- Guardar y Enviar Email -----
function handleSaveAndEmail() {
  const email = document.getElementById('inputEmail').value;
  const nombre = document.getElementById('inputNombre').value;
  
  if (!email) {
    alert('El prospecto no proporcionó un correo electrónico.');
    return;
  }

  const subject = encodeURIComponent('Gracias por visitarnos en nuestro Stand - Lester Colchones');
  
  const bodyText = `Estimado/a ${nombre},

Es un placer saludarle de parte del equipo comercial de Lester Colchones.

Le agradecemos profundamente el tiempo que nos dedicó durante su visita a nuestro stand. Para nosotros es fundamental mantener un estándar de excelencia, tanto en la calidad de nuestra "Ingeniería del descanso" como en la atención que brindamos a nuestros clientes y socios comerciales.

Con el objetivo de seguir mejorando nuestros procesos de atención, le solicitamos amablemente un par de minutos de su valioso tiempo para calificar su experiencia con nosotros en el siguiente enlace:

https://maps.app.goo.gl/fNbw3myZwuGP9aMk7?g_st=ic

Sus comentarios son una pieza clave para nuestra mejora continua.

Quedamos a su entera disposición para dar seguimiento a los requerimientos conversados.

Atentamente,

El Equipo Comercial
Lester Colchones
Ingeniería del Descanso`;

  const body = encodeURIComponent(bodyText);
  
  window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  
  saveLeadData();
}

// ----- Delete Lead -----
function deleteLead(id) {
  if (window.confirm('¿Confirmas la eliminación de este registro?')) {
    // Encontrar el lead para obtener su firebaseId
    const lead = leads.find(l => l.id === id);
    
    // 🔥 Eliminar de Firebase
    if (lead && lead.firebaseId) {
      deleteLeadFromFirestore(lead.firebaseId);
    }
    
    // Eliminar localmente
    leads = leads.filter(l => l.id !== id);
    saveLeadsLocal();
    renderDashboard();
  }
}

// ----- Dashboard Rendering -----
function renderDashboard() {
  const emptyState = document.getElementById('emptyState');
  const tableWrap = document.getElementById('tableWrap');
  const tbody = document.getElementById('leadsTableBody');
  const btnExport = document.getElementById('btnExport');

  updateLeadCounts();

  if (leads.length === 0) {
    emptyState.style.display = '';
    tableWrap.style.display = 'none';
    btnExport.disabled = true;
  } else {
    emptyState.style.display = 'none';
    tableWrap.style.display = '';
    btnExport.disabled = false;

    tbody.innerHTML = leads.map(lead => {
      const fechaParts = (lead.fecha || '').split(', ');
      const fechaDate = fechaParts[0] || lead.fecha || '';
      const fechaTime = fechaParts[1] || '';

      const tempClass = lead.temperatura === 'Hot' ? 'temp-badge-hot'
        : lead.temperatura === 'Warm' ? 'temp-badge-warm'
        : 'temp-badge-cold';

      // Indicador de nube
      const cloudIcon = lead.firebaseId 
        ? '<span title="Sincronizado con Firebase" style="color:#91be2e;font-size:10px;">☁️</span>' 
        : '';

      return `
        <tr>
          <td class="td-date">
            ${fechaDate}<br/>
            <span class="td-date-time">${fechaTime}</span>
          </td>
          <td>
            <div class="td-empresa">${lead.empresa || 'B2C (Consumidor)'} ${cloudIcon}</div>
            <div class="td-contacto">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              ${lead.nombre}
            </div>
          </td>
          <td>
            <div class="td-telefono">${lead.telefono}</div>
            ${lead.email ? `<div class="td-email">${lead.email}</div>` : ''}
          </td>
          <td class="td-interes">${lead.interes}</td>
          <td class="text-center">
            <span class="temp-badge ${tempClass}">${lead.temperatura}</span>
          </td>
          <td class="text-right">
            <button class="btn-delete" onclick="deleteLead(${lead.id})" title="Eliminar">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  renderIcons();
}

// ----- Export CSV -----
function exportToCSV() {
  if (leads.length === 0) return;

  const headers = ['ID', 'Fecha', 'Nombre', 'Empresa', 'Teléfono', 'Email', 'Producto Interés', 'Temperatura', 'Notas'];
  const csvContent = [
    headers.join(','),
    ...leads.map(l =>
      `"${l.id}","${l.fecha}","${l.nombre}","${l.empresa}","${l.telefono}","${l.email}","${l.interes}","${l.temperatura}","${(l.notas || '').replace(/"/g, '""')}"`
    )
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `Leads_Lester_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ----- General UI Update -----
function updateUI() {
  updateLeadCounts();
  renderIcons();
}
