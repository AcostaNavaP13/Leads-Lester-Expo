/* ================================================
   LESTER COLCHONES — Lead Capture System
   React Application con Firebase Firestore
   ================================================ */

const { useState, useEffect, useCallback, useRef } = React;

// ===== Firebase Helper =====
const FirebaseService = (() => {
  let db = null;
  let ready = false;

  function init() {
    try {
      if (typeof firebaseConfig !== 'undefined' &&
          firebaseConfig.apiKey &&
          firebaseConfig.apiKey !== 'TU_API_KEY_AQUI') {
        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        ready = true;
        console.log('🔥 Firebase conectado exitosamente');
      } else {
        console.warn('⚠️ Firebase no configurado. Usando localStorage.');
      }
    } catch (e) {
      console.error('❌ Error Firebase:', e);
    }
  }

  async function loadLeads() {
    if (!ready) return null;
    try {
      const snap = await db.collection('leads').orderBy('timestamp', 'desc').get();
      return snap.docs.map(doc => ({ ...doc.data(), firebaseId: doc.id }));
    } catch (e) {
      console.error('Error cargando leads:', e);
      return null;
    }
  }

  async function saveLead(data) {
    if (!ready) return null;
    try {
      const ref = await db.collection('leads').add({
        ...data,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      });
      console.log('✅ Lead guardado en Firebase:', ref.id);
      return ref.id;
    } catch (e) {
      console.error('❌ Error guardando:', e);
      return null;
    }
  }

  async function removeLead(firebaseId) {
    if (!ready || !firebaseId) return;
    try {
      await db.collection('leads').doc(firebaseId).delete();
      console.log('✅ Lead eliminado de Firebase');
    } catch (e) {
      console.error('❌ Error eliminando:', e);
    }
  }

  return { init, loadLeads, saveLead, removeLead, isReady: () => ready };
})();

// Initialize Firebase on load
FirebaseService.init();

// ===== SVG Icons (Inline for React) =====
const Icon = ({ name, size = 18, className = '' }) => {
  const icons = {
    'plus-circle': <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>,
    'list': <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>,
    'user': <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
    'briefcase': <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>,
    'phone': <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>,
    'mail': <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
    'trending-up': <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
    'arrow-right': <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>,
    'check-circle': <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
    'shield-alert': <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
    'save': <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1-2 2h11l5 5v1z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>,
    'send': <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>,
    'download': <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
    'trash-2': <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>,
  };
  return <span className={className} style={{display:'inline-flex',alignItems:'center'}}>{icons[name] || null}</span>;
};

// ===== Logo Component =====
const LesterLogo = () => (
  <div className="logo-area">
    <img
      src="image.png"
      alt="Lester Colchones"
      className="logo-img"
      onError={(e) => {
        e.target.style.display = 'none';
        document.getElementById('logoFallback').style.display = 'flex';
      }}
    />
    <div id="logoFallback" className="logo-fallback" style={{ display: 'none' }}>
      <span className="logo-text">Lester</span>
    </div>
  </div>
);

// ===== Inline Icon for table (small, no component overhead) =====
const UserIconSmall = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);

// ===== Step 1: Client Form =====
const ClientForm = ({ formData, onChange, onSubmit }) => (
  <div className="step-enter">
    <div className="card-header-client">
      <h2>Bienvenido a Lester</h2>
      <p>Por favor, compártenos tus datos para brindarte atención personalizada.</p>
    </div>
    <form className="card-body-form" onSubmit={onSubmit}>
      <div className="form-grid">
        <div className="form-group">
          <label><Icon name="user" size={15} /> Nombre Completo *</label>
          <input type="text" required name="nombre" value={formData.nombre} onChange={onChange} placeholder="Tu nombre" autoComplete="name" />
        </div>
        <div className="form-group">
          <label><Icon name="briefcase" size={15} /> Empresa / Tienda (Opcional)</label>
          <input type="text" name="empresa" value={formData.empresa} onChange={onChange} placeholder="Nombre de tu negocio" autoComplete="organization" />
        </div>
        <div className="form-group">
          <label><Icon name="phone" size={15} /> Teléfono / WhatsApp *</label>
          <input type="tel" required name="telefono" value={formData.telefono} onChange={onChange} placeholder="10 dígitos" autoComplete="tel" />
        </div>
        <div className="form-group">
          <label><Icon name="mail" size={15} /> Correo Electrónico</label>
          <input type="email" name="email" value={formData.email} onChange={onChange} placeholder="correo@ejemplo.com" autoComplete="email" />
        </div>
        <div className="form-group full-width">
          <label><Icon name="trending-up" size={15} /> ¿Qué línea de productos te interesa más?</label>
          <select name="interes" value={formData.interes} onChange={onChange}>
            <option value="Colchones">Línea de Colchones</option>
            <option value="Blancos/Almohadas">Blancos y Almohadas</option>
            <option value="Bases">Bases y Box Springs</option>
            <option value="Distribución B2B">Distribución / Mayoreo (B2B)</option>
            <option value="Otro">Otro</option>
          </select>
        </div>
      </div>
      <div className="form-actions-client">
        <button type="submit" className="btn-primary">
          <span>Terminar Registro</span>
          <Icon name="arrow-right" size={22} />
        </button>
      </div>
    </form>
  </div>
);

// ===== Step 2: Handover =====
const Handover = ({ onContinue }) => (
  <div className="handover-screen step-enter">
    <div className="handover-icon-wrap">
      <Icon name="check-circle" size={44} />
    </div>
    <h2>¡Datos Recibidos!</h2>
    <p>
      Muchas gracias por tu interés en Lester.<br /><br />
      <strong>Por favor, devuelve este dispositivo a nuestro asesor comercial.</strong>
    </p>
    <button className="btn-ghost" onClick={onContinue}>
      <Icon name="shield-alert" size={16} />
      <span>Acceso Operativo (Calificación)</span>
    </button>
  </div>
);

// ===== Step 3: Qualify =====
const QualifyForm = ({ formData, onChange, temperatura, setTemperatura, onSave, onSaveAndEmail, onCancel }) => {
  const temps = [
    { key: 'Hot', label: '🔥 Alto' },
    { key: 'Warm', label: '⚡ Medio' },
    { key: 'Cold', label: '❄️ Bajo' }
  ];

  return (
    <form className="step-enter" onSubmit={(e) => { e.preventDefault(); onSave(); }}>
      <div className="qualify-header">
        <h2><Icon name="shield-alert" size={20} /> Cualificación Comercial (Uso Interno)</h2>
      </div>
      <div className="qualify-body">
        <div className="prospect-summary">
          <div className="prospect-info">
            <p className="label-mini">Prospecto en curso</p>
            <p className="prospect-name">{formData.nombre}</p>
            <p className="prospect-detail">{formData.empresa || 'Sin empresa'} • {formData.telefono}</p>
            {formData.email && <p className="prospect-email">{formData.email}</p>}
          </div>
          <div className="prospect-interest">
            <p className="label-mini">Interés</p>
            <p className="interest-value">{formData.interes}</p>
          </div>
        </div>

        <div className="qualify-fields">
          <div className="field-block">
            <label className="label-bold">Temperatura del Lead</label>
            <div className="temp-buttons">
              {temps.map(t => (
                <button
                  key={t.key}
                  type="button"
                  data-temp={t.key}
                  className={`temp-btn${temperatura === t.key ? ' active' : ''}`}
                  onClick={() => setTemperatura(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="field-block">
            <label className="label-bold">Notas Comerciales / Acuerdos</label>
            <textarea
              name="notas"
              rows="4"
              value={formData.notas}
              onChange={onChange}
              placeholder="Ej. Requiere cotización B2B urgente, volumen estimado de 50 piezas..."
            />
          </div>
        </div>

        <div className="qualify-actions">
          <button type="button" className="btn-text" onClick={onCancel}>Cancelar</button>
          <div className="qualify-actions-right">
            <button type="submit" className="btn-dark">
              <Icon name="save" size={18} />
              <span>Solo Guardar</span>
            </button>
            <button
              type="button"
              className="btn-blue"
              onClick={onSaveAndEmail}
              disabled={!formData.email}
              title={!formData.email ? 'El prospecto no proporcionó un correo' : 'Guarda el lead y abre el correo'}
            >
              <Icon name="send" size={18} />
              <span>Guardar y Enviar Solicitud Reseña</span>
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};

// ===== Dashboard =====
const Dashboard = ({ leads, onDelete, onExport, onGoToCaptura }) => {
  const getTemperatureClass = (t) =>
    t === 'Hot' ? 'temp-badge-hot' : t === 'Warm' ? 'temp-badge-warm' : 'temp-badge-cold';

  return (
    <div className="card card-dashboard card-enter">
      <div className="dashboard-header">
        <div>
          <h2><Icon name="list" size={22} /> Base de Datos {FirebaseService.isReady() ? 'en la Nube' : 'Local'}</h2>
          <p>Total registrados: {leads.length}</p>
        </div>
        <button className="btn-green" onClick={onExport} disabled={!leads.length}>
          <Icon name="download" size={18} />
          <span>Exportar (Excel / SAP B1)</span>
        </button>
      </div>

      {leads.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon"><Icon name="briefcase" size={32} /></div>
          <p>Sin registros de prospectos.</p>
          <button className="link-green" onClick={onGoToCaptura}>Ir a captura</button>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Empresa / Contacto</th>
                <th>Datos</th>
                <th>Interés</th>
                <th className="text-center">Temp.</th>
                <th className="text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead, i) => {
                const parts = (lead.fecha || '').split(', ');
                return (
                  <tr key={lead.id} className="row-enter" style={{ animationDelay: `${i * 0.04}s` }}>
                    <td className="td-date">
                      {parts[0]}<br />
                      <span className="td-date-time">{parts[1] || ''}</span>
                    </td>
                    <td>
                      <div className="td-empresa">
                        {lead.empresa || 'B2C (Consumidor)'}
                        {lead.firebaseId && <span className="cloud-badge">☁️ Nube</span>}
                      </div>
                      <div className="td-contacto"><UserIconSmall /> {lead.nombre}</div>
                    </td>
                    <td>
                      <div className="td-telefono">{lead.telefono}</div>
                      {lead.email && <div className="td-email">{lead.email}</div>}
                    </td>
                    <td className="td-interes">{lead.interes}</td>
                    <td className="text-center">
                      <span className={`temp-badge ${getTemperatureClass(lead.temperatura)}`}>{lead.temperatura}</span>
                    </td>
                    <td className="text-right">
                      <button className="btn-delete" onClick={() => onDelete(lead)} title="Eliminar">
                        <Icon name="trash-2" size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// =============================================
//  MAIN APP
// =============================================
const App = () => {
  const [view, setView] = useState('form');
  const [step, setStep] = useState(1);
  const [leads, setLeads] = useState([]);
  const [temperatura, setTemperatura] = useState('Warm');
  const [banner, setBanner] = useState(null); // { type: 'success'|'error', msg: '' }
  const [formData, setFormData] = useState({
    nombre: '', empresa: '', telefono: '', email: '',
    interes: 'Colchones', notas: ''
  });

  // Load leads on mount
  useEffect(() => {
    (async () => {
      const cloudLeads = await FirebaseService.loadLeads();
      if (cloudLeads) {
        setLeads(cloudLeads);
        localStorage.setItem('lester_expo_leads', JSON.stringify(cloudLeads));
        console.log(`✅ ${cloudLeads.length} leads cargados desde Firebase`);
      } else {
        try {
          const saved = localStorage.getItem('lester_expo_leads');
          if (saved) setLeads(JSON.parse(saved));
        } catch (e) { /* ignore */ }
      }
    })();
  }, []);

  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }, []);

  const showBanner = useCallback((type, msg, duration = 3500) => {
    setBanner({ type, msg });
    setTimeout(() => setBanner(null), duration);
  }, []);

  const resetForm = useCallback(() => {
    setFormData({ nombre: '', empresa: '', telefono: '', email: '', interes: 'Colchones', notas: '' });
    setTemperatura('Warm');
  }, []);

  // Save Lead
  const saveLead = useCallback(async () => {
    const newLead = {
      id: Date.now(),
      fecha: new Date().toLocaleString('es-MX'),
      nombre: formData.nombre,
      empresa: formData.empresa,
      telefono: formData.telefono,
      email: formData.email,
      interes: formData.interes,
      temperatura,
      notas: formData.notas
    };

    // Save to Firebase
    const fbId = await FirebaseService.saveLead({
      nombre: newLead.nombre, empresa: newLead.empresa,
      telefono: newLead.telefono, email: newLead.email,
      interes: newLead.interes, temperatura: newLead.temperatura,
      notas: newLead.notas, fecha: newLead.fecha
    });
    if (fbId) newLead.firebaseId = fbId;

    const updated = [newLead, ...leads];
    setLeads(updated);
    localStorage.setItem('lester_expo_leads', JSON.stringify(updated));

    resetForm();
    setStep(1);
    showBanner('success',
      fbId ? 'Prospecto guardado en la nube ☁️ y en la base de datos local.'
           : 'Prospecto procesado e integrado a la base de datos.'
    );
  }, [formData, temperatura, leads, resetForm, showBanner]);

  // Save and Email
  const saveAndEmail = useCallback(async () => {
    if (!formData.email) {
      alert('El prospecto no proporcionó un correo electrónico.');
      return;
    }

    const subject = encodeURIComponent('Gracias por visitarnos en nuestro Stand - Lester Colchones');
    const bodyText = `Estimado/a ${formData.nombre},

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

    window.location.href = `mailto:${formData.email}?subject=${subject}&body=${encodeURIComponent(bodyText)}`;
    await saveLead();
  }, [formData, saveLead]);

  // Delete Lead
  const deleteLead = useCallback(async (lead) => {
    if (!window.confirm('¿Confirmas la eliminación de este registro?')) return;
    if (lead.firebaseId) await FirebaseService.removeLead(lead.firebaseId);
    const updated = leads.filter(l => l.id !== lead.id);
    setLeads(updated);
    localStorage.setItem('lester_expo_leads', JSON.stringify(updated));
  }, [leads]);

  // Export CSV
  const exportToCSV = useCallback(() => {
    if (!leads.length) return;
    const headers = ['ID','Fecha','Nombre','Empresa','Teléfono','Email','Producto Interés','Temperatura','Notas'];
    const csv = [
      headers.join(','),
      ...leads.map(l =>
        `"${l.id}","${l.fecha}","${l.nombre}","${l.empresa}","${l.telefono}","${l.email}","${l.interes}","${l.temperatura}","${(l.notas||'').replace(/"/g,'""')}"`
      )
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Leads_Lester_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [leads]);

  // Switch to dashboard with fresh data
  const switchToDashboard = useCallback(async () => {
    setView('dashboard');
    if (FirebaseService.isReady()) {
      const cloud = await FirebaseService.loadLeads();
      if (cloud) {
        setLeads(cloud);
        localStorage.setItem('lester_expo_leads', JSON.stringify(cloud));
      }
    }
  }, []);

  return (
    <div className="app-root">
      {/* HEADER */}
      <header className="app-header">
        <div className="header-inner">
          <LesterLogo />
          <nav className="header-nav">
            <button
              className={`nav-btn${view === 'form' ? ' active' : ''}`}
              onClick={() => { setView('form'); setStep(1); }}
            >
              <Icon name="plus-circle" />
              <span className="nav-label">Captura</span>
            </button>
            <button
              className={`nav-btn${view === 'dashboard' ? ' active' : ''}`}
              onClick={switchToDashboard}
            >
              <Icon name="list" />
              <span className="nav-label">Registros <span className="lead-badge">{leads.length}</span></span>
            </button>
          </nav>
        </div>
      </header>

      {/* MAIN */}
      <main className="main-content">

        {view === 'form' && (
          <div className="card card-form card-enter">
            {/* Banner */}
            {banner && (
              <div className={`success-banner${banner.type === 'error' ? ' error-banner' : ''}`}>
                <Icon name="check-circle" size={20} />
                <span>{banner.msg}</span>
              </div>
            )}

            {step === 1 && (
              <ClientForm
                formData={formData}
                onChange={handleInputChange}
                onSubmit={(e) => { e.preventDefault(); setStep(2); }}
              />
            )}

            {step === 2 && (
              <Handover onContinue={() => setStep(3)} />
            )}

            {step === 3 && (
              <QualifyForm
                formData={formData}
                onChange={handleInputChange}
                temperatura={temperatura}
                setTemperatura={setTemperatura}
                onSave={saveLead}
                onSaveAndEmail={saveAndEmail}
                onCancel={() => setStep(1)}
              />
            )}
          </div>
        )}

        {view === 'dashboard' && (
          <Dashboard
            leads={leads}
            onDelete={deleteLead}
            onExport={exportToCSV}
            onGoToCaptura={() => { setView('form'); setStep(1); }}
          />
        )}
      </main>
    </div>
  );
};

// ===== Mount React App =====
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
