import React, { useState, useEffect, useCallback } from 'react';

const API = 'http://localhost:3001/api';

const s = {
  app: { fontFamily: 'sans-serif', maxWidth: 900, margin: '0 auto', padding: '20px' },
  nav: { display: 'flex', gap: 8, marginBottom: 28, borderBottom: '2px solid #e0e0e0', paddingBottom: 12 },
  navBtn: (active) => ({
    padding: '8px 18px', border: 'none', borderRadius: 6, cursor: 'pointer',
    background: active ? '#1976d2' : '#f0f0f0',
    color: active ? '#fff' : '#333',
    fontWeight: active ? 700 : 400,
  }),
  card: { background: '#fff', border: '1px solid #ddd', borderRadius: 10, padding: 28 },
  title: { marginTop: 0, marginBottom: 20, fontSize: 20, color: '#1976d2' },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 13, fontWeight: 700, color: '#555', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 },
  field: { marginBottom: 14 },
  label: { display: 'block', marginBottom: 4, fontSize: 14, color: '#444' },
  input: { width: '100%', padding: '8px 10px', border: '1px solid #ccc', borderRadius: 6, fontSize: 14, boxSizing: 'border-box' },
  select: { width: '100%', padding: '8px 10px', border: '1px solid #ccc', borderRadius: 6, fontSize: 14, boxSizing: 'border-box', background: '#fff' },
  btn: { padding: '10px 24px', background: '#1976d2', color: '#fff', border: 'none', borderRadius: 6, fontSize: 15, cursor: 'pointer', marginTop: 8 },
  btnSm: { padding: '6px 14px', background: '#1976d2', color: '#fff', border: 'none', borderRadius: 6, fontSize: 13, cursor: 'pointer' },
  msg: (ok) => ({ marginTop: 16, padding: '10px 14px', borderRadius: 6, background: ok ? '#e8f5e9' : '#ffebee', color: ok ? '#2e7d32' : '#c62828' }),
  row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 14 },
  th: { background: '#1976d2', color: '#fff', padding: '10px 12px', textAlign: 'left', fontWeight: 600 },
  td: { padding: '9px 12px', borderBottom: '1px solid #e0e0e0', verticalAlign: 'middle' },
  trEven: { background: '#f5f9ff' },
  badge: (active) => ({
    display: 'inline-block', padding: '2px 8px', borderRadius: 12, fontSize: 12,
    background: active ? '#e8f5e9' : '#fce4ec',
    color: active ? '#2e7d32' : '#c62828',
    fontWeight: 600,
  }),
  empty: { textAlign: 'center', padding: 40, color: '#999' },
};

function Field({ label, children }) {
  return (
    <div style={s.field}>
      <label style={s.label}>{label}</label>
      {children}
    </div>
  );
}

function Msg({ result }) {
  if (!result) return null;
  return <div style={s.msg(result.ok)}>{result.text}</div>;
}

function useDropdown(url) {
  const [options, setOptions] = useState([]);
  useEffect(() => {
    fetch(url).then(r => r.json()).then(setOptions).catch(() => setOptions([]));
  }, [url]);
  return options;
}

function formatDate(val) {
  if (!val) return '—';
  return new Date(val).toLocaleDateString('es-CL');
}

function VerMatriculas() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const cargar = useCallback(() => {
    setLoading(true);
    setError(null);
    fetch(`${API}/matriculas`)
      .then(r => r.json())
      .then(rows => { setData(rows); setLoading(false); })
      .catch(() => { setError('No se pudo conectar con el servidor'); setLoading(false); });
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  return (
    <div style={s.card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ ...s.title, margin: 0 }}>Matrículas registradas</h2>
        <button style={s.btnSm} onClick={cargar}>Actualizar</button>
      </div>

      {loading && <p style={s.empty}>Cargando...</p>}
      {error && <p style={{ ...s.empty, color: '#c62828' }}>{error}</p>}

      {!loading && !error && data.length === 0 && (
        <p style={s.empty}>No hay matrículas registradas aún.</p>
      )}

      {!loading && !error && data.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>ID</th>
                <th style={s.th}>Nombre</th>
                <th style={s.th}>Apellido</th>
                <th style={s.th}>Identificador</th>
                <th style={s.th}>Nacimiento</th>
                <th style={s.th}>Escuela</th>
                <th style={s.th}>Rol</th>
                <th style={s.th}>Ingreso</th>
                <th style={s.th}>N° Lista</th>
                <th style={s.th}>Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <tr key={row.OrganizationPersonRoleId} style={i % 2 === 0 ? {} : s.trEven}>
                  <td style={s.td}>{row.PersonId}</td>
                  <td style={s.td}>{row.FirstName || '—'}</td>
                  <td style={s.td}>{row.LastName}</td>
                  <td style={s.td}>{row.Identifier || '—'}</td>
                  <td style={s.td}>{formatDate(row.Birthdate)}</td>
                  <td style={s.td}>{row.Organizacion}</td>
                  <td style={s.td}>{row.Rol}</td>
                  <td style={s.td}>{formatDate(row.EntryDate)}</td>
                  <td style={s.td}>{row.StudentListNumber ?? '—'}</td>
                  <td style={s.td}>
                    <span style={s.badge(row.active === 1)}>
                      {row.active === 1 ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ marginTop: 10, fontSize: 13, color: '#888' }}>{data.length} registro(s)</p>
        </div>
      )}
    </div>
  );
}

function CrearEscuela() {
  const [form, setForm] = useState({ Name: '', ShortName: '' });
  const [result, setResult] = useState(null);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResult(null);
    try {
      const res = await fetch(`${API}/organizations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      setResult({ ok: res.ok, text: res.ok ? data.message : `Error: ${data.error}` });
      if (res.ok) setForm({ Name: '', ShortName: '' });
    } catch {
      setResult({ ok: false, text: 'No se pudo conectar con el servidor' });
    }
  };

  return (
    <div style={s.card}>
      <h2 style={s.title}>Crear Escuela / Organización</h2>
      <form onSubmit={handleSubmit}>
        <Field label="Nombre *">
          <input style={s.input} value={form.Name} onChange={set('Name')} required />
        </Field>
        <Field label="Nombre corto">
          <input style={s.input} value={form.ShortName} onChange={set('ShortName')} />
        </Field>
        <button style={s.btn} type="submit">Guardar Escuela</button>
      </form>
      <Msg result={result} />
    </div>
  );
}

const EMPTY = {
  FirstName: '', MiddleName: '', LastName: '', Birthdate: '',
  Identifier: '', RefPersonIdentificationSystemId: '',
  OrganizationId: '', RoleId: '', EntryDate: '',
  StudentListNumber: '', StatusStartDate: '',
};

function Matricula() {
  const [form, setForm] = useState(EMPTY);
  const [result, setResult] = useState(null);

  const organizations = useDropdown(`${API}/organizations`);
  const roles         = useDropdown(`${API}/roles`);
  const idSystems     = useDropdown(`${API}/ref/person-id-systems`);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResult(null);
    try {
      const res = await fetch(`${API}/matricula`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      setResult({ ok: res.ok, text: res.ok ? `${data.message} (PersonId: ${data.personId})` : `Error: ${data.error}` });
      if (res.ok) setForm(EMPTY);
    } catch {
      setResult({ ok: false, text: 'No se pudo conectar con el servidor' });
    }
  };

  return (
    <div style={s.card}>
      <h2 style={s.title}>Matricular Alumno</h2>
      <form onSubmit={handleSubmit}>

        <div style={s.section}>
          <div style={s.sectionTitle}>Datos Personales</div>
          <div style={s.row}>
            <Field label="Nombre *">
              <input style={s.input} value={form.FirstName} onChange={set('FirstName')} required />
            </Field>
            <Field label="Segundo nombre">
              <input style={s.input} value={form.MiddleName} onChange={set('MiddleName')} />
            </Field>
          </div>
          <div style={s.row}>
            <Field label="Apellido *">
              <input style={s.input} value={form.LastName} onChange={set('LastName')} required />
            </Field>
            <Field label="Fecha de nacimiento">
              <input style={s.input} type="date" value={form.Birthdate} onChange={set('Birthdate')} />
            </Field>
          </div>
        </div>

        <div style={s.section}>
          <div style={s.sectionTitle}>Identificación</div>
          <div style={s.row}>
            <Field label="Identificador (ej: RUT)">
              <input style={s.input} value={form.Identifier} onChange={set('Identifier')} placeholder="12345678-9" />
            </Field>
            <Field label="Sistema de identificación *">
              {/* si la tabla de referencia tiene datos muestra dropdown, si no un campo numérico */}
              {idSystems.length > 0 ? (
                <select style={s.select} value={form.RefPersonIdentificationSystemId} onChange={set('RefPersonIdentificationSystemId')} required>
                  <option value="">— Seleccionar —</option>
                  {idSystems.map(o => (
                    <option key={o.id} value={o.id}>{o.label}</option>
                  ))}
                </select>
              ) : (
                <input style={s.input} type="number" value={form.RefPersonIdentificationSystemId} onChange={set('RefPersonIdentificationSystemId')} required placeholder="ID numérico del sistema" />
              )}
            </Field>
          </div>
        </div>

        <div style={s.section}>
          <div style={s.sectionTitle}>Asignación</div>
          <div style={s.row}>
            <Field label="Escuela *">
              <select style={s.select} value={form.OrganizationId} onChange={set('OrganizationId')} required>
                <option value="">— Seleccionar escuela —</option>
                {organizations.map(o => (
                  <option key={o.OrganizationId} value={o.OrganizationId}>{o.Name}</option>
                ))}
              </select>
            </Field>
            <Field label="Rol *">
              <select style={s.select} value={form.RoleId} onChange={set('RoleId')} required>
                <option value="">— Seleccionar rol —</option>
                {roles.map(r => (
                  <option key={r.RoleId} value={r.RoleId}>{r.Name}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Fecha de ingreso">
            <input style={s.input} type="date" value={form.EntryDate} onChange={set('EntryDate')} />
          </Field>
        </div>

        <div style={s.section}>
          <div style={s.sectionTitle}>Matrícula</div>
          <div style={s.row}>
            <Field label="Número de lista">
              <input style={s.input} type="number" value={form.StudentListNumber} onChange={set('StudentListNumber')} />
            </Field>
            <Field label="Inicio del estado">
              <input style={s.input} type="date" value={form.StatusStartDate} onChange={set('StatusStartDate')} />
            </Field>
          </div>
        </div>

        <button style={s.btn} type="submit">Registrar Matrícula</button>
      </form>
      <Msg result={result} />
    </div>
  );
}

const PAGES = [
  { id: 'ver',       label: 'Ver Matrículas',   component: VerMatriculas },
  { id: 'matricula', label: 'Matricular Alumno', component: Matricula },
  { id: 'escuela',   label: 'Crear Escuela',     component: CrearEscuela },
];

export default function App() {
  const [page, setPage] = useState('ver');
  const Current = PAGES.find(p => p.id === page).component;

  return (
    <div style={s.app}>
      <h1 style={{ color: '#1976d2', marginBottom: 20 }}>Sistema de Matrículas</h1>
      <nav style={s.nav}>
        {PAGES.map(p => (
          <button key={p.id} style={s.navBtn(page === p.id)} onClick={() => setPage(p.id)}>
            {p.label}
          </button>
        ))}
      </nav>
      <Current />
    </div>
  );
}
